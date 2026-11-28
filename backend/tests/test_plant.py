import os
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import patch

temp = tempfile.TemporaryDirectory()
os.environ["INDUSTRACK_DB"] = str(Path(temp.name) / "plant.sqlite3")
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.main import app
from app.database import engine
from app.models import Machine
from app.services.engine import initial, tick, command
from app.services.storage import initialize, transact
from app.schemas import Command


def act(**kwargs):
    return transact(Command(**kwargs))


class PlantTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        initialize()

    def setUp(self):
        act(type="reset")

    def test_idempotent(self):
        before = transact()
        initialize()
        self.assertEqual(before, transact())
        self.assertEqual(
            (len(before["sectors"]), len(before["lines"]), len(before["machines"])),
            (3, 3, 12),
        )

    def test_sqlite_restart(self):
        fields = dict(
            name="Posto extra", code="EX-13", description="", sector=3, line=3
        )
        act(type="save", machine=fields)
        engine.dispose()
        initialize()
        with Session(engine) as db:
            self.assertEqual(
                db.scalar(select(Machine).where(Machine.code == "EX-13")).name,
                "Posto extra",
            )

    def test_atomic_failure(self):
        before = transact()
        with self.assertRaisesRegex(ValueError, "Código"):
            act(type="save", machine=dict(code="us-001", name="X", sector=1, line=1))
        self.assertEqual(before, transact())

    def test_scenario(self):
        d = command(initial(), Command(type="scenario"))
        for _ in range(7):
            tick(d)
        self.assertEqual(
            [
                (e["machine"], e["state"], e["start"])
                for e in d["events"]
                if e["origin"] == "Cenário"
            ],
            [(1, "stop", 482), (2, "setup", 484)],
        )
        self.assertTrue(
            any(
                a["kind"] == "stop" and a["machine"] == 1 and a["at"] == 487
                for a in d["alerts"]
            )
        )
        for _ in range(7):
            tick(d)
        self.assertFalse(d["sim"]["running"])

    def test_sim_clock_pause_resume(self):
        with patch("app.services.storage.time.time", return_value=100):
            act(type="start")
        with patch("app.services.storage.time.time", return_value=103):
            self.assertEqual(act(type="pause")["sim"]["now"], 483)
        with patch("app.services.storage.time.time", return_value=109):
            self.assertEqual(transact()["sim"]["now"], 483)
            act(type="speed", speed=4)
            act(type="start")
        with patch("app.services.storage.time.time", return_value=111):
            self.assertEqual(transact()["sim"]["now"], 491)

    def test_concurrent_duplicate(self):
        base = len(transact()["events"])
        with ThreadPoolExecutor(max_workers=4) as pool:
            list(
                pool.map(lambda _: act(type="transition", id=1, state="stop"), range(6))
            )
        d = transact()
        self.assertEqual(len(d["events"]), base + 1)
        self.assertEqual(sum(e["end"] is None for e in d["events"]), 12)
        self.assertTrue(
            all(e["end"] is None or e["end"] >= e["start"] for e in d["events"])
        )

    def test_transfer_preserves_sector_history(self):
        d = transact()
        act(
            type="save",
            id=1,
            machine=dict(code="US-001", name="Torno", description="", sector=2, line=2),
        )
        e = [e for e in transact()["events"] if e["machine"] == 1]
        self.assertEqual(
            (e[-2]["sector"], e[-2]["end"], e[-1]["sector"]), (1, d["sim"]["now"], 2)
        )
        closed = act(type="deactivate", id=1)
        self.assertFalse(
            any(e["machine"] == 1 and e["end"] is None for e in closed["events"])
        )

    def test_api(self):
        with TestClient(app) as client:
            self.assertEqual(client.get("/api/plant").status_code, 200)
            self.assertEqual(
                client.post(
                    "/api/commands", json={"type": "speed", "speed": 42}
                ).status_code,
                422,
            )
            self.assertEqual(
                client.post(
                    "/api/commands",
                    json={"type": "transition", "id": 999, "state": "stop"},
                ).status_code,
                422,
            )
            self.assertEqual(
                client.post(
                    "/api/commands", json={"type": "communication", "id": 1}
                ).status_code,
                200,
            )
            alarm = next(a for a in transact()["alerts"] if a["kind"] == "offline")
            self.assertTrue(
                next(
                    a
                    for a in act(type="ack", id=alarm["id"])["alerts"]
                    if a["id"] == alarm["id"]
                )["ack"]
            )
            self.assertIsNotNone(
                next(
                    a
                    for a in act(type="communication", id=1)["alerts"]
                    if a["id"] == alarm["id"]
                )["resolved"]
            )


if __name__ == "__main__":
    unittest.main()
