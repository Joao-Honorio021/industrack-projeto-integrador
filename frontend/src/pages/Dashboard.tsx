import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowUpRight,
  Boxes,
  Timer,
  TriangleAlert,
  RadioTower,
} from "lucide-react";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import { usePlant } from "../services/context";
import {
  current,
  filtered,
  totals,
  percent,
  duration,
  clock,
  states,
  labels,
  colors,
} from "../services/metrics";
import { Badge, Filters } from "../components/shared";
import { PlantDrawing } from "../components/PlantDrawing";
import type { State } from "../types";
export function Dashboard() {
  const { d } = usePlant();
  const [sector, setSector] = useState(0),
    [period, setPeriod] = useState(480);
  const events = filtered(d, sector, period),
    now = d.sim.now,
    from = Math.max(0, now - period);
  const machines = d.machines.filter(
      (m) => m.active && (!sector || m.sector === sector),
    ),
    active = machines.map((m) => current(d, m.id)!.state);
  const sum = totals(events, now, from),
    alerts = d.alerts.filter(
      (a) => a.resolved === null && machines.some((m) => m.id === a.machine),
    );
  const bins = Array.from({ length: 12 }, (_, i) => {
    const t = from + Math.floor(((now - from) * i) / 12);
    return {
      time: clock(t),
      value: +totals(
        events,
        now,
        t,
        from + Math.floor(((now - from) * (i + 1)) / 12),
      ).use.toFixed(1),
    };
  });
  const stats = [
    {
      name: "Taxa de utilização",
      number: percent(sum.use),
      detail: "Do tempo monitorado",
      Icon: Activity,
    },
    {
      name: "Máquinas produzindo",
      number:
        active.filter((s) => s === "production").length +
        " / " +
        machines.length,
      detail: "Equipamentos ativos",
      Icon: Boxes,
    },
    {
      name: "Tempo produtivo",
      number: duration(sum.production),
      detail: "Acumulado no período",
      Icon: Timer,
    },
    {
      name: "Alertas ativos",
      number: alerts.length,
      detail:
        alerts.filter((a) => !a.ack).length + " aguardando reconhecimento",
      Icon: TriangleAlert,
    },
  ];
  const stops = d.machines
    .map((m) => ({
      name: m.code,
      value: totals(
        events.filter((e) => e.machine === m.id),
        now,
        from,
      ).stop,
    }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow blue">Centro de operações</div>
          <h1>Visão geral da produção</h1>
        </div>
        <div className="filters">
          <Filters {...{ d, period, setPeriod, sector, setSector }} />
        </div>
      </div>
      <div className="overview-banner">
        <div>
          <span className="eyebrow">
            <RadioTower size={14} /> Planta simulada
          </span>
          <h2>Operação industrial</h2>
          <p>
            {d.sectors.length} setores <b>·</b> {d.lines.length} linhas de
            produção <b>·</b> {d.machines.filter((m) => m.active).length}{" "}
            máquinas ativas
          </p>
          <Link to="/monitoramento">
            Abrir monitoramento <ArrowUpRight size={15} />
          </Link>
        </div>
        <PlantDrawing
          states={d.machines
            .slice(0, 12)
            .map((m) => current(d, m.id)?.state ?? "idle")}
        />
      </div>
      <div className="kpis">
        {stats.map(({ name, number, detail, Icon }) => (
          <article key={name}>
            <div>
              <span>{name}</span>
              <Icon size={18} />
            </div>
            <strong>{number}</strong>
            <small>{detail}</small>
          </article>
        ))}
      </div>
      <div className="chart-grid">
        <section className="panel">
          <div className="section-head">
            <div>
              <h2>Evolução da utilização</h2>
              <p>Tempo em produção por intervalo</p>
            </div>
            <span className="legend-dot">Utilização</span>
          </div>
          <ResponsiveContainer width="100%" height={205}>
            <AreaChart data={bins} margin={{ left: -24, right: 10, top: 10 }}>
              <defs>
                <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3980ef" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#3980ef" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke="#e9eef4"
                vertical={false}
                strokeDasharray="3 4"
              />
              <XAxis
                dataKey="time"
                tickLine={false}
                axisLine={false}
                minTickGap={24}
              />
              <YAxis
                domain={[0, 100]}
                unit="%"
                axisLine={false}
                tickLine={false}
              />
              <Tooltip formatter={(v) => [v + "%", "Utilização"]} />
              <Area
                type="linear"
                dataKey="value"
                stroke="#2563eb"
                strokeWidth={2.5}
                fill="url(#area)"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </section>
        <section className="panel">
          <h2>Distribuição operacional</h2>
          <p>Participação no tempo monitorado</p>
          <div className="donut-wrap">
            <div className="donut">
              <ResponsiveContainer width="100%" height={154}>
                <PieChart>
                  <Pie
                    data={states.map((k) => ({
                      name: labels[k],
                      value: sum[k],
                    }))}
                    dataKey="value"
                    innerRadius={49}
                    outerRadius={67}
                    paddingAngle={2}
                    isAnimationActive={false}
                  >
                    {states.map((k) => (
                      <Cell key={k} fill={colors[k]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => duration(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
              <div>
                <strong>{machines.length}</strong>
                <small>máquinas</small>
              </div>
            </div>
            <ul>
              {states.map((k) => (
                <li key={k}>
                  <i style={{ background: colors[k] }} />
                  {labels[k]}
                  <b>
                    {percent(
                      sum.monitored ? (100 * sum[k]) / sum.monitored : 0,
                    )}
                  </b>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
      <section className="panel">
        <div className="section-head">
          <div>
            <h2>Estado atual das máquinas</h2>
            <p>Quantidade por estado neste instante</p>
          </div>
          <Link to="/monitoramento">
            Monitoramento <ArrowUpRight size={15} />
          </Link>
        </div>
        <div className="state-strip">
          {states.map((k) => (
            <div key={k}>
              <Badge state={k} />
              <strong>{active.filter((v) => v === k).length}</strong>
            </div>
          ))}
        </div>
      </section>
      <div className="chart-grid">
        <section className="panel">
          <h2>Tempo de parada por máquina</h2>
          <p>Cinco maiores tempos no período, em minutos</p>
          {stops.length ? (
            <ResponsiveContainer width="100%" height={155}>
              <BarChart data={stops} margin={{ left: -20 }}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis />
                <Tooltip formatter={(v) => [duration(Number(v)), "Parada"]} />
                <Bar dataKey="value" fill="#d7777e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p>Sem paradas no período.</p>
          )}
        </section>
        <section className="panel">
          <h2>Utilização por setor</h2>
          <p>Percentual de tempo produtivo</p>
          {d.sectors
            .filter((s) => !sector || sector === s.id)
            .map((s) => {
              const n = totals(
                events.filter((e) => e.sector === s.id),
                now,
                from,
              ).use;
              return (
                <div className="meter" key={s.id}>
                  <span>
                    {s.name}
                    <b>{percent(n)}</b>
                  </span>
                  <progress value={n} max="100" />
                </div>
              );
            })}
        </section>
      </div>
      <section className="panel">
        <div className="section-head">
          <h2>Eventos recentes</h2>
          <Link to="/eventos">
            Ver histórico <ArrowUpRight size={15} />
          </Link>
        </div>
        {[...events]
          .sort((a, b) => b.start - a.start || b.id - a.id)
          .slice(0, 5)
          .map((e) => (
            <div key={e.id} className="event-line">
              <time>{clock(e.start)}</time>
              <strong>
                {d.machines.find((m) => m.id === e.machine)?.name}
              </strong>
              <Badge state={e.state as State} />
            </div>
          ))}
      </section>
    </>
  );
}
