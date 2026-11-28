import json
from copy import deepcopy
from pathlib import Path

SHARED = Path(__file__).resolve().parents[3] / "shared"
SEED = json.loads((SHARED / "seed.json").read_text())
RULES = json.loads((SHARED / "rules.json").read_text())


def next_id(rows):
    return max((row["id"] for row in rows), default=0) + 1


def initial():
    data = deepcopy(SEED)
    evaluate(data)
    return data


def transition(d, m, state, origin, reason="", force=False):
    old = next(
        (
            e
            for e in reversed(d["events"])
            if e["machine"] == m["id"] and e["end"] is None
        ),
        None,
    )
    now = d["sim"]["now"]
    if old:
        if old["state"] == state and not force:
            return
        old["end"] = now
    d["events"].append(
        dict(
            id=next_id(d["events"]),
            machine=m["id"],
            sector=m["sector"],
            state=state,
            start=now,
            end=None,
            origin=origin,
            reason=reason,
        )
    )
    m["updated"] = now


def evaluate(d):
    now = d["sim"]["now"]
    conditions = set()
    for m in d["machines"]:
        if not m["active"]:
            continue
        mid = m["id"]
        events = [e for e in d["events"] if e["machine"] == mid]
        current = next(e for e in reversed(events) if e["end"] is None)
        threshold = RULES["limits"].get(current["state"])
        if threshold and now - current["start"] >= threshold:
            conditions.add((mid, current["state"]))
        if not m["online"]:
            conditions.add((mid, "offline"))
        total = productive = 0
        for e in events:
            minutes = max(
                0,
                (now if e["end"] is None else e["end"])
                - max(e["start"], now - RULES["window"]),
            )
            total += minutes
            if e["state"] == "production":
                productive += minutes
        if total >= RULES["window"] and 100 * productive < RULES["target"] * total:
            conditions.add((mid, "low"))
    for a in d["alerts"]:
        if a["resolved"] is None:
            key = (a["machine"], a["kind"])
            if key in conditions:
                conditions.remove(key)
            else:
                a["resolved"] = now
    for mid, kind in sorted(conditions):
        d["alerts"].append(
            dict(
                id=next_id(d["alerts"]),
                machine=mid,
                kind=kind,
                at=now,
                resolved=None,
                ack=False,
            )
        )


def tick(d):
    sim = d["sim"]
    if not sim["running"]:
        return
    sim["now"] += 1
    sim["step"] += 1
    step = sim["step"]
    machines = [m for m in d["machines"] if m["active"]]
    if sim["scenario"]:
        for item in RULES["scenario"]:
            if item["step"] == step:
                machine = next(
                    (m for m in machines if m["id"] == item["machine"]), None
                )
                if machine:
                    transition(d, machine, item["state"], "Cenário", item["reason"])
        if step >= RULES["scenarioEnd"]:
            sim.update(running=False, scenario=False)
    elif machines and step % 3 == 0:
        n = step // 3 - 1
        machine = machines[n % len(machines)]
        if machine["online"]:
            cycle = RULES["cycle"]
            transition(
                d,
                machine,
                cycle[(n + n // len(machines)) % len(cycle)],
                "Sensor simulado",
            )
    evaluate(d)


def command(d, cmd):
    c, sim = cmd.type, d["sim"]
    if c in ("reset", "scenario"):
        new = initial()
        if c == "scenario":
            new["sim"].update(running=True, scenario=True)
        return new
    if c in ("start", "pause"):
        sim["running"] = c == "start"
    elif c == "speed":
        if not cmd.speed:
            raise ValueError("Selecione uma velocidade.")
        sim["speed"] = cmd.speed
    elif c == "ack":
        a = next((a for a in d["alerts"] if a["id"] == cmd.id), None)
        if not a:
            raise ValueError("Alerta inexistente.")
        a["ack"] = True
    else:
        m = next((m for m in d["machines"] if m["id"] == cmd.id), None)
        now = sim["now"]
        if c == "save":
            if cmd.machine is None or (
                cmd.id is not None and (not m or not m["active"])
            ):
                raise ValueError("Máquina inválida.")
            fields = cmd.machine.model_dump()
            fields["code"] = fields["code"].upper()
            if not any(
                l["id"] == fields["line"] and l["sector"] == fields["sector"]
                for l in d["lines"]
            ):
                raise ValueError("Linha incompatível com o setor.")
            if any(
                x["id"] != cmd.id and x["code"] == fields["code"] for x in d["machines"]
            ):
                raise ValueError("Código já cadastrado.")
            if m:
                moved = fields["sector"] != m["sector"]
                m.update(fields, updated=now)
                if moved:
                    old = next(
                        e
                        for e in d["events"]
                        if e["machine"] == m["id"] and e["end"] is None
                    )
                    transition(
                        d, m, old["state"], "Cadastro", "Transferência de setor", True
                    )
            else:
                m = dict(
                    **fields,
                    id=next_id(d["machines"]),
                    active=True,
                    online=True,
                    created=now,
                    updated=now,
                )
                d["machines"].append(m)
                transition(d, m, "idle", "Cadastro")
        elif not m or not m["active"]:
            raise ValueError("Máquina indisponível.")
        elif c == "transition":
            if not cmd.state:
                raise ValueError("Estado inválido.")
            transition(d, m, cmd.state, "Comando manual", cmd.reason)
        elif c == "deactivate":
            m.update(active=False, updated=now)
            next(
                e for e in d["events"] if e["machine"] == m["id"] and e["end"] is None
            )["end"] = now
        elif c == "communication":
            m.update(online=not m["online"], updated=now)
    evaluate(d)
    return d
