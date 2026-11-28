import time
from sqlalchemy import delete, select, text
from sqlalchemy.orm import Session
from ..database import Base, engine
from ..models import (
    Sector,
    ProductionLine,
    Machine,
    OperationalEvent,
    Alert,
    SimulationSession,
)
from .engine import initial, tick, command

TABLES = (
    ("sectors", Sector),
    ("lines", ProductionLine),
    ("machines", Machine),
    ("events", OperationalEvent),
    ("alerts", Alert),
)


def initialize():
    Base.metadata.create_all(engine)
    transact()


def transact(action=None):
    with Session(engine) as db:
        # Serialize poll and mutation requests before reading the clock or open events.
        db.execute(text("BEGIN IMMEDIATE"))
        session = db.get(SimulationSession, 1)
        stamp = time.time()
        existing = {}
        for key, model in TABLES:
            existing[key] = {
                r.id: r for r in db.scalars(select(model).order_by(model.id))
            }
        if session is None:
            d = initial()
            session = SimulationSession(**d["sim"], anchor=stamp)
            db.add(session)
        else:
            d = {
                key: [
                    {c.name: getattr(r, c.name) for c in model.__table__.columns}
                    for r in existing[key].values()
                ]
                for key, model in TABLES
            }
            d["sim"] = {
                k: getattr(session, k)
                for k in ("id", "now", "step", "running", "speed", "scenario")
            }
            elapsed = max(0, int(stamp - session.anchor))
            if d["sim"]["running"] and elapsed:
                for _ in range(min(30, elapsed) * d["sim"]["speed"]):
                    if not d["sim"]["running"]:
                        break
                    tick(d)
                session.anchor += elapsed
        if action:
            d = command(d, action)
            if action.type in ("start", "pause", "reset", "scenario", "speed"):
                session.anchor = stamp
        if action and action.type in ("reset", "scenario"):
            for key, model in reversed(TABLES):
                db.execute(delete(model))
                existing[key].clear()
        for key, model in TABLES:
            new = []
            for row in d[key]:
                record = existing[key].get(row["id"])
                if record is None:
                    new.append(model(**row))
                else:
                    for field, value in row.items():
                        if getattr(record, field) != value:
                            setattr(record, field, value)
            db.flush()
            db.add_all(new)
            db.flush()
        for field, value in d["sim"].items():
            setattr(session, field, value)
        db.commit()
        return d
