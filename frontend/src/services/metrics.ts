import type { Plant, EventRow, State } from "../types";
export const labels: Record<State, string> = {
  production: "Produção",
  stop: "Parada",
  setup: "Setup",
  idle: "Ociosidade",
};
export const colors: Record<State, string> = {
  production: "#16a47a",
  stop: "#e26366",
  setup: "#efa930",
  idle: "#94a3b8",
};
export const states = Object.keys(labels) as State[];
export const current = (d: Plant, id: number) =>
  d.events.find((e) => e.machine === id && e.end === null);
export const minutes = (e: EventRow, now: number, from = 0, to = now) =>
  Math.max(0, Math.min(e.end ?? now, to) - Math.max(e.start, from));
export function totals(events: EventRow[], now: number, from = 0, to = now) {
  const by = { production: 0, stop: 0, setup: 0, idle: 0 };
  for (const e of events) by[e.state] += minutes(e, now, from, to);
  const monitored = Object.values(by).reduce((a, b) => a + b, 0);
  return {
    ...by,
    monitored,
    use: monitored ? (100 * by.production) / monitored : 0,
  };
}
export function filtered(
  d: Plant,
  sector: number,
  period: number,
  machine = 0,
  state = "",
) {
  const from = Math.max(0, d.sim.now - period);
  return d.events.filter(
    (e) =>
      (!sector || e.sector === sector) &&
      (!machine || e.machine === machine) &&
      (!state || e.state === state) &&
      (e.end === null || e.end > from) &&
      e.start <= d.sim.now,
  );
}
export const percent = (v: number) =>
  v.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%";
export const duration = (n: number) =>
  n < 60
    ? n + " min"
    : Math.floor(n / 60) + "h " + String(n % 60).padStart(2, "0") + "min";
export function clock(n: number) {
  const total = 360 + n;
  return (
    String(Math.floor(total / 60) % 24).padStart(2, "0") +
    ":" +
    String(total % 60).padStart(2, "0")
  );
}
export const dateTime = (n: number) =>
  new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2026, 10, 28, 6, n)));
export const alertInfo = {
  stop: ["Parada prolongada", "Alta"],
  setup: ["Setup excessivo", "Média"],
  idle: ["Ociosidade prolongada", "Média"],
  offline: ["Falha de comunicação", "Alta"],
  low: ["Utilização abaixo de 65%", "Média"],
} as const;
