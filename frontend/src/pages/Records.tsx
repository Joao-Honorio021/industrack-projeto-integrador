import { useState } from "react";
import { Bell, Check, Download } from "lucide-react";
import { usePlant } from "../services/context";
import {
  alertInfo,
  dateTime,
  duration,
  filtered,
  labels,
  minutes,
  percent,
  states,
  totals,
} from "../services/metrics";
import { Badge, Empty, Filters } from "../components/shared";
import { Button } from "../components/ui/button";
import type { EventRow } from "../types";

export function EventTable({
  rows,
  compact = false,
}: {
  rows: EventRow[];
  compact?: boolean;
}) {
  const { d } = usePlant(),
    [page, setPage] = useState(0);
  const sorted = [...rows].sort((a, b) => b.start - a.start || b.id - a.id),
    last = Math.max(0, Math.ceil(rows.length / 15) - 1),
    p = Math.min(page, last);
  if (!rows.length) return <Empty>Nenhum evento no recorte selecionado.</Empty>;
  return (
    <div className="table-panel">
      <table>
        <thead>
          <tr>
            {[
              ...(compact ? [] : ["Máquina"]),
              "Estado",
              "Início",
              "Término",
              "Duração",
              "Origem",
              "Motivo",
            ].map((s) => (
              <th key={s}>{s}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.slice(p * 15, p * 15 + 15).map((e) => (
            <tr key={e.id}>
              {!compact && (
                <td>{d.machines.find((m) => m.id === e.machine)?.name}</td>
              )}
              <td>
                <Badge state={e.state} />
              </td>
              <td>{dateTime(e.start)}</td>
              <td>{e.end === null ? "Em andamento" : dateTime(e.end)}</td>
              <td>{duration(minutes(e, d.sim.now))}</td>
              <td>{e.origin}</td>
              <td>{e.reason || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <footer className="pagination">
        <small>
          {rows.length} eventos · Página {p + 1} de {last + 1}
        </small>
        <Button disabled={!p} onClick={() => setPage(p - 1)}>
          Anterior
        </Button>
        <Button disabled={p >= last} onClick={() => setPage(p + 1)}>
          Próxima
        </Button>
      </footer>
    </div>
  );
}
export function History() {
  const { d } = usePlant(),
    [period, setPeriod] = useState(480),
    [sector, setSector] = useState(0),
    [machine, setMachine] = useState(0),
    [state, setState] = useState("");
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow blue">Rastreabilidade</div>
          <h1>Histórico de eventos</h1>
        </div>
      </div>
      <div className="toolbar">
        <Filters {...{ d, period, setPeriod, sector, setSector }} />
        <select
          aria-label="Máquina"
          value={machine}
          onChange={(e) => setMachine(+e.target.value)}
        >
          <option value={0}>Todas as máquinas</option>
          {d.machines.map((m) => (
            <option key={m.id} value={m.id}>
              {m.code} · {m.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Estado"
          value={state}
          onChange={(e) => setState(e.target.value)}
        >
          <option value="">Todos os estados</option>
          {states.map((s) => (
            <option key={s} value={s}>
              {labels[s]}
            </option>
          ))}
        </select>
      </div>
      <EventTable
        key={[sector, period, machine, state].join("-")}
        rows={filtered(d, sector, period, machine, state)}
      />
    </>
  );
}
export function Alerts() {
  const { d, send } = usePlant(),
    [filter, set] = useState("active");
  const rows = d.alerts
    .filter(
      (a) =>
        filter === "all" ||
        (filter === "active" ? a.resolved === null : a.resolved !== null),
    )
    .sort((a, b) => b.at - a.at || b.id - a.id);
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow blue">Ocorrências da planta</div>
          <h1>Central de alertas</h1>
        </div>
        <select
          aria-label="Situação dos alertas"
          value={filter}
          onChange={(e) => set(e.target.value)}
        >
          <option value="active">Ativos</option>
          <option value="resolved">Resolvidos</option>
          <option value="all">Todos os alertas</option>
        </select>
      </div>
      <div className="alert-list">
        {rows.map((a) => {
          const m = d.machines.find((m) => m.id === a.machine)!;
          return (
            <article key={a.id} className="panel alert-row">
              <div
                className={
                  "alert-icon " +
                  (alertInfo[a.kind][1] === "Alta" ? "red" : "amber")
                }
              >
                <Bell size={19} />
              </div>
              <div>
                <small>
                  {m.code} · {dateTime(a.at)} · Gravidade{" "}
                  {alertInfo[a.kind][1].toLowerCase()}
                </small>
                <h2>{alertInfo[a.kind][0]}</h2>
                <p>
                  {m.name} ·{" "}
                  {a.resolved === null
                    ? "Ativo"
                    : "Resolvido em " + dateTime(a.resolved)}
                </p>
              </div>
              <Button
                disabled={a.ack}
                onClick={() =>
                  send({ type: "ack", id: a.id }, "Alerta reconhecido.")
                }
              >
                <Check size={15} />
                {a.ack ? "Reconhecido" : "Reconhecer"}
              </Button>
            </article>
          );
        })}
        {!rows.length && <Empty>Nenhum alerta nesta situação.</Empty>}
      </div>
    </>
  );
}
function csv(rows: (string | number)[][]) {
  const quote = (v: string | number) => {
    let s = String(v);
    if (/^[=+@\-\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const blob = new Blob(
    ["\ufeff" + rows.map((r) => r.map(quote).join(";")).join("\r\n")],
    { type: "text/csv;charset=utf-8;" },
  );
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = "industrack-relatorio.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function Reports() {
  const { d } = usePlant(),
    [sector, setSector] = useState(0),
    [period, setPeriod] = useState(480);
  const events = filtered(d, sector, period),
    now = d.sim.now,
    from = Math.max(0, now - period);
  const rows = d.machines
    .filter((m) => events.some((e) => e.machine === m.id))
    .map((m) => ({
      name: m.code + " · " + m.name,
      ...totals(
        events.filter((e) => e.machine === m.id),
        now,
        from,
      ),
    }))
    .sort((a, b) => b.stop - a.stop);
  const sectors = d.sectors
    .filter((s) => !sector || sector === s.id)
    .map((s) => ({
      name: s.name,
      ...totals(
        events.filter((e) => e.sector === s.id),
        now,
        from,
      ),
    }));
  const header = [
    "Equipamento / setor",
    "Produção (min)",
    "Parada (min)",
    "Setup (min)",
    "Ociosidade (min)",
    "Monitorado (min)",
    "Utilização",
  ];
  const make = (r: (typeof rows)[number]) => [
    r.name,
    r.production,
    r.stop,
    r.setup,
    r.idle,
    r.monitored,
    percent(r.use),
  ];
  const stops = events.filter((e) => e.state === "stop");
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow blue">Análise de desempenho</div>
          <h1>Relatórios de produção</h1>
        </div>
        <Button
          variant="default"
          onClick={() =>
            csv([
              ["Período", dateTime(from), dateTime(now)],
              header,
              ...rows.map(make),
              [],
              header,
              ...sectors.map(make),
              [],
              [
                "Máquina",
                "Início da parada",
                "Fim",
                "Minutos no período",
                "Motivo",
              ],
              ...stops.map((e) => [
                d.machines.find((m) => m.id === e.machine)!.code,
                dateTime(e.start),
                e.end === null ? "Em andamento" : dateTime(e.end),
                minutes(e, now, from),
                e.reason,
              ]),
            ])
          }
        >
          <Download size={16} />
          Exportar CSV
        </Button>
      </div>
      <div className="toolbar">
        <Filters {...{ d, period, setPeriod, sector, setSector }} />
      </div>
      {[
        ["Indicadores por máquina", rows],
        ["Comparação entre setores", sectors],
      ].map(([title, data]) => (
        <section className="panel" key={String(title)}>
          <h2>{String(title)}</h2>
          <div className="table-panel flat">
            <table>
              <thead>
                <tr>
                  {header.map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(data as typeof rows).map((r) => (
                  <tr key={r.name}>
                    {make(r).map((v, i) => (
                      <td key={i}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      <section className="panel">
        <h2>Histórico de paradas</h2>
        <EventTable rows={stops} />
      </section>
    </>
  );
}
