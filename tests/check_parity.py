"""Execute from the project root after npm ci; requires Python dependencies."""

import json
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "backend"))
from app.services.engine import initial, tick, command
from app.schemas import Command

browser = json.loads(
    subprocess.check_output(
        ["node", "--import", "tsx", "tests/parity.ts"], cwd=root / "frontend"
    )
)
plant = command(initial(), Command(type="scenario"))
for _ in range(14):
    tick(plant)
command(plant, Command(type="start"))
for _ in range(90):
    tick(plant)
assert plant == browser
print("Paridade exata entre os modos após 104 passos.")
