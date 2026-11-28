import { test } from "node:test";
import assert from "node:assert/strict";
import { command, initial, tick } from "../src/services/engine";
import { current, filtered, minutes, totals } from "../src/services/metrics";
import { identify, routes } from "../src/services/profile";
import type { EventRow } from "../src/types";
test("Login aceita e-mail válido, descarta a senha e determina o menu", () => {
  for (const role of ["admin", "gestor", "operador"] as const)
    assert.deepEqual(identify(role + "@industrack.demo", "abc"), {
      email: role + "@industrack.demo",
      role,
    });
  assert.equal(identify("j@example.com", "abc").role, "visitante");
  assert.throws(() => identify("x", "abc"));
  assert.throws(() => identify("j@example.com", " "));
  assert.ok(!routes.operador.includes("relatorios"));
  assert.ok(!routes.gestor.includes("maquinas"));
});
test("Durações recortadas e utilização ponderada", () => {
  const base: EventRow = {
    id: 1,
    machine: 1,
    sector: 1,
    state: "production",
    start: 0,
    end: 40,
    origin: "Sensor",
    reason: "",
  };
  const rows = [
    base,
    { ...base, id: 2, state: "stop" as const, start: 40, end: null },
  ];
  assert.equal(minutes(base, 60, 20), 20);
  assert.deepEqual(totals(rows, 60, 20), {
    production: 20,
    stop: 20,
    setup: 0,
    idle: 0,
    monitored: 40,
    use: 50,
  });
  assert.equal(totals([], 60).use, 0);
});
test("Cenário e pausa são determinísticos e o alerta é reconhecível", () => {
  const d = command(initial(), { type: "scenario" });
  for (let i = 0; i < 7; i++) tick(d);
  assert.equal(current(d, 1)?.state, "stop");
  assert.equal(current(d, 2)?.state, "setup");
  const alarm = d.alerts.find(
    (a) => a.machine === 1 && a.kind === "stop" && a.at === 487,
  )!;
  assert.ok(alarm);
  command(d, { type: "ack", id: alarm.id });
  assert.ok(alarm.ack);
  const n = d.events.length;
  command(d, { type: "transition", id: 1, state: "stop" });
  assert.equal(d.events.length, n);
  for (let i = 0; i < 20; i++) tick(d);
  assert.equal(d.sim.now, 494);
  assert.equal(d.sim.running, false);
});
test("Filtros por setor, equipamento, estado e janela", () => {
  const d = initial(),
    events = filtered(d, 1, 60, 1, "production");
  assert.ok(events.length);
  assert.ok(
    events.every(
      (e) =>
        e.machine === 1 &&
        e.sector === 1 &&
        e.state === "production" &&
        (e.end === null || e.end > 420),
    ),
  );
  assert.equal(filtered(d, 2, 60, 1).length, 0);
});
test("Cinco tipos de alerta, deduplicação e resolução", () => {
  const d = initial();
  command(d, { type: "start" });
  for (const [id, state] of [
    [1, "idle"],
    [2, "setup"],
    [3, "stop"],
  ] as const)
    command(d, { type: "transition", id, state });
  for (const id of [1, 2, 3]) command(d, { type: "communication", id });
  for (let i = 0; i < 80; i++) tick(d);
  assert.deepEqual([...new Set(d.alerts.map((a) => a.kind))].sort(), [
    "idle",
    "low",
    "offline",
    "setup",
    "stop",
  ]);
  const active = d.alerts.filter((a) => a.resolved === null);
  assert.equal(
    active.length,
    new Set(active.map((a) => a.machine + ":" + a.kind)).size,
  );
  command(d, { type: "communication", id: 1 });
  assert.ok(
    d.alerts.some(
      (a) =>
        a.machine === 1 && a.kind === "offline" && a.resolved === d.sim.now,
    ),
  );
});
test("Cadastro, edição e desativação mantêm histórico", () => {
  const d = initial(),
    machine = {
      name: "Extra",
      description: "",
      code: "new",
      sector: 2,
      line: 2,
    };
  command(d, { type: "save", machine });
  assert.equal(current(d, 13)?.state, "idle");
  assert.throws(() => command(d, { type: "save", machine }));
  command(d, {
    type: "save",
    id: 13,
    machine: { ...machine, name: "Posto novo", sector: 3, line: 3 },
  });
  command(d, { type: "deactivate", id: 13 });
  assert.equal(current(d, 13), undefined);
  assert.equal(d.events.filter((e) => e.machine === 13).length, 2);
  assert.equal(d.machines[12].name, "Posto novo");
});
