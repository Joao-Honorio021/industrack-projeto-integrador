import seed from "../../../shared/seed.json";
import rules from "../../../shared/rules.json";
import type { Plant, Machine, Command, State, Kind } from "../types";
import { current, totals } from "./metrics";
const nextId = (rows: { id: number }[]) =>
  rows.reduce((n, r) => Math.max(n, r.id), 0) + 1;
export function initial(): Plant {
  const d = structuredClone(seed) as Plant;
  evaluate(d);
  return d;
}
function change(
  d: Plant,
  m: Machine,
  state: State,
  origin: string,
  reason = "",
  force = false,
) {
  const old = current(d, m.id);
  if (old?.state === state && !force) return;
  if (old) old.end = d.sim.now;
  d.events.push({
    id: nextId(d.events),
    machine: m.id,
    sector: m.sector,
    state,
    start: d.sim.now,
    end: null,
    origin,
    reason,
  });
  m.updated = d.sim.now;
}
function evaluate(d: Plant) {
  for (const m of d.machines) {
    const kinds: Kind[] = [];
    if (m.active) {
      const e = current(d, m.id)!;
      if (
        e.state !== "production" &&
        d.sim.now - e.start >= rules.limits[e.state]
      )
        kinds.push(e.state);
      if (!m.online) kinds.push("offline");
      const last = totals(
        d.events.filter((e) => e.machine === m.id),
        d.sim.now,
        d.sim.now - rules.window,
      );
      if (last.monitored >= rules.window && last.use < rules.target)
        kinds.push("low");
    }
    const open = d.alerts.filter(
      (a) => a.machine === m.id && a.resolved === null,
    );
    for (const a of open) if (!kinds.includes(a.kind)) a.resolved = d.sim.now;
    for (const kind of kinds.sort())
      if (!open.some((a) => a.kind === kind))
        d.alerts.push({
          id: nextId(d.alerts),
          machine: m.id,
          kind,
          at: d.sim.now,
          resolved: null,
          ack: false,
        });
  }
}
export function tick(d: Plant) {
  const s = d.sim;
  if (!s.running) return;
  s.now++;
  s.step++;
  const machines = d.machines.filter((m) => m.active);
  if (s.scenario) {
    for (const item of rules.scenario.filter((x) => x.step === s.step)) {
      const m = machines.find((m) => m.id === item.machine);
      if (m) change(d, m, item.state as State, "Cenário", item.reason);
    }
    if (s.step >= rules.scenarioEnd) {
      s.running = false;
      s.scenario = false;
    }
  } else if (machines.length && s.step % 3 === 0) {
    const n = s.step / 3 - 1;
    const m = machines[n % machines.length];
    if (m.online)
      change(
        d,
        m,
        rules.cycle[
          (n + Math.floor(n / machines.length)) % rules.cycle.length
        ] as State,
        "Sensor simulado",
      );
  }
  evaluate(d);
}
export function command(d: Plant, c: Command): Plant {
  const s = d.sim;
  switch (c.type) {
    case "reset":
    case "scenario": {
      const fresh = initial();
      fresh.sim.running = fresh.sim.scenario = c.type === "scenario";
      return fresh;
    }
    case "start":
    case "pause":
      s.running = c.type === "start";
      break;
    case "speed":
      if (!rules.speeds.includes(c.speed)) throw Error("Velocidade inválida.");
      s.speed = c.speed;
      break;
    case "ack": {
      const a = d.alerts.find((a) => a.id === c.id);
      if (!a) throw Error("Alerta inexistente.");
      a.ack = true;
      break;
    }
    case "save": {
      const fields = {
        ...c.machine,
        code: c.machine.code.trim().toUpperCase(),
        name: c.machine.name.trim(),
        description: c.machine.description.trim(),
      };
      if (
        !fields.code ||
        !fields.name ||
        fields.code.length > 24 ||
        fields.name.length > 80 ||
        fields.description.length > 400
      )
        throw Error("Revise o código, o nome e a descrição.");
      if (
        !d.lines.some((l) => l.id === fields.line && l.sector === fields.sector)
      )
        throw Error("Linha incompatível com o setor.");
      if (d.machines.some((m) => m.id !== c.id && m.code === fields.code))
        throw Error("Código já cadastrado.");
      if (c.id !== undefined) {
        const m = d.machines.find((m) => m.id === c.id && m.active);
        if (!m) throw Error("Máquina indisponível.");
        const moved = fields.sector !== m.sector;
        Object.assign(m, fields, { updated: s.now });
        if (moved)
          change(
            d,
            m,
            current(d, m.id)!.state,
            "Cadastro",
            "Transferência de setor",
            true,
          );
      } else {
        const m = {
          ...fields,
          id: nextId(d.machines),
          active: true,
          online: true,
          created: s.now,
          updated: s.now,
        };
        d.machines.push(m);
        change(d, m, "idle", "Cadastro");
      }
      break;
    }
    case "transition":
    case "communication":
    case "deactivate": {
      const m = d.machines.find((m) => m.id === c.id && m.active);
      if (!m) throw Error("Máquina indisponível.");
      if (c.type === "transition")
        change(d, m, c.state, "Comando manual", c.reason);
      else if (c.type === "communication") {
        m.online = !m.online;
        m.updated = s.now;
      } else {
        current(d, m.id)!.end = s.now;
        m.active = false;
        m.updated = s.now;
      }
    }
  }
  evaluate(d);
  return d;
}
