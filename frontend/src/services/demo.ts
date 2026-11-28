import type { Repository, Plant } from "../types";
import { initial, tick, command } from "./engine";
export const demoKey = "industrack.plant.v1";
function read() {
  const raw = sessionStorage.getItem(demoKey);
  const saved = raw
    ? (JSON.parse(raw) as { data: Plant; anchor: number })
    : { data: initial(), anchor: Date.now() };
  const elapsed = Math.max(0, Math.floor((Date.now() - saved.anchor) / 1000));
  if (saved.data.sim.running && elapsed) {
    for (
      let i = 0;
      i < Math.min(30, elapsed) * saved.data.sim.speed &&
      saved.data.sim.running;
      i++
    )
      tick(saved.data);
    saved.anchor += elapsed * 1000;
  }
  return saved;
}
function persist(value: ReturnType<typeof read>) {
  sessionStorage.setItem(demoKey, JSON.stringify(value));
  return value.data;
}
export const demo: Repository = {
  async read() {
    return persist(read());
  },
  async send(c) {
    const saved = read();
    saved.data = command(saved.data, c);
    if (["start", "pause", "reset", "scenario", "speed"].includes(c.type))
      saved.anchor = Date.now();
    return persist(saved);
  },
};
