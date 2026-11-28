import { useState, type FormEvent } from "react";
import {
  Activity,
  ArrowUpRight,
  Plus,
  Search,
  Wifi,
  WifiOff,
  Pencil,
  Power,
  Factory,
} from "lucide-react";
import { usePlant } from "../services/context";
import {
  current,
  dateTime,
  duration,
  labels,
  states,
} from "../services/metrics";
import { Badge, Empty, Modal } from "../components/shared";
import { Button } from "../components/ui/button";
import type { Machine, MachineInput } from "../types";
import { EventTable } from "./Records";

function Editor({ machine, close }: { machine?: Machine; close: () => void }) {
  const { d, send } = usePlant();
  const [v, set] = useState<MachineInput>(
    machine
      ? {
          code: machine.code,
          name: machine.name,
          description: machine.description,
          sector: machine.sector,
          line: machine.line,
        }
      : { code: "", name: "", description: "", sector: 1, line: 1 },
  );
  const [pending, busy] = useState(false),
    [error, fail] = useState("");
  async function save(e: FormEvent) {
    e.preventDefault();
    busy(true);
    const ok = await send(
      { type: "save", id: machine?.id, machine: v },
      "Cadastro salvo.",
    );
    busy(false);
    if (ok) close();
    else fail("Confira os campos e se o código já está em uso.");
  }
  return (
    <Modal
      title={machine ? "Editar máquina" : "Cadastrar máquina"}
      close={close}
    >
      <form className="form-grid" onSubmit={save}>
        <label>
          Código
          <input
            required
            maxLength={24}
            value={v.code}
            onChange={(e) => set({ ...v, code: e.target.value })}
          />
        </label>
        <label>
          Nome
          <input
            required
            maxLength={80}
            value={v.name}
            onChange={(e) => set({ ...v, name: e.target.value })}
          />
        </label>
        <label>
          Setor
          <select
            value={v.sector}
            onChange={(e) =>
              set({
                ...v,
                sector: +e.target.value,
                line: d.lines.find((l) => l.sector === +e.target.value)!.id,
              })
            }
          >
            {d.sectors.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Linha
          <select
            value={v.line}
            onChange={(e) => set({ ...v, line: +e.target.value })}
          >
            {d.lines
              .filter((l) => l.sector === v.sector)
              .map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
          </select>
        </label>
        <label className="wide">
          Descrição
          <textarea
            value={v.description}
            maxLength={400}
            onChange={(e) => set({ ...v, description: e.target.value })}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="actions wide">
          <Button type="button" onClick={close}>
            Cancelar
          </Button>
          <Button variant="default" disabled={pending}>
            Salvar máquina
          </Button>
        </div>
      </form>
    </Modal>
  );
}
export function Machines({ monitor = false }: { monitor?: boolean }) {
  const { d, user, send } = usePlant();
  const [query, search] = useState(""),
    [sector, selectSector] = useState(0),
    [state, selectState] = useState(""),
    [details, show] = useState<number | null>(null),
    [editing, edit] = useState<Machine | "new" | null>(null),
    [confirm, ask] = useState<Machine | null>(null);
  const list = d.machines.filter(
    (m) =>
      (!monitor || m.active) &&
      (!sector || m.sector === sector) &&
      (!state || (m.active ? current(d, m.id)?.state : "inactive") === state) &&
      (m.name + " " + m.code)
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase()),
  );
  const machine = d.machines.find((m) => m.id === details),
    canEdit = user.role === "admin" && !monitor;
  const sectorName = (id: number) => d.sectors.find((s) => s.id === id)?.name;
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow blue">Planta industrial</div>
          <h1>{monitor ? "Monitoramento" : "Gestão de máquinas"}</h1>
        </div>
        {canEdit && (
          <Button variant="default" onClick={() => edit("new")}>
            <Plus size={16} />
            Cadastrar máquina
          </Button>
        )}
      </div>
      <div className="toolbar">
        <div className="search">
          <Search size={16} />
          <input
            aria-label="Pesquisar máquina"
            placeholder="Buscar nome ou código"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </div>
        <select
          aria-label="Setor"
          value={sector}
          onChange={(e) => selectSector(+e.target.value)}
        >
          <option value={0}>Todos os setores</option>
          {d.sectors.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Estado"
          value={state}
          onChange={(e) => selectState(e.target.value)}
        >
          <option value="">Todos os estados</option>
          {states.map((k) => (
            <option key={k} value={k}>
              {labels[k]}
            </option>
          ))}
          {!monitor && <option value="inactive">Inativas</option>}
        </select>
        <small>{list.length} máquinas</small>
      </div>
      {list.length === 0 ? (
        <Empty>Nenhuma máquina corresponde aos filtros.</Empty>
      ) : monitor ? (
        <div className="machine-grid">
          {list.map((m) => {
            const e = current(d, m.id)!;
            return (
              <section className="panel machine" key={m.id}>
                <div className="section-head">
                  <span className="machine-symbol">
                    <Factory size={22} />
                  </span>
                  <Badge state={e.state} />
                </div>
                <small className="mono">{m.code}</small>
                <h2>{m.name}</h2>
                <p>
                  {sectorName(m.sector)} ·{" "}
                  {d.lines.find((l) => l.id === m.line)?.name}
                </p>
                <dl>
                  <div>
                    <dt>Tempo no estado</dt>
                    <dd>{duration(d.sim.now - e.start)}</dd>
                  </div>
                  <div>
                    <dt>Última atualização</dt>
                    <dd>{dateTime(m.updated)}</dd>
                  </div>
                </dl>
                <footer>
                  <span className={m.online ? "online" : "offline"}>
                    {m.online ? <Wifi size={13} /> : <WifiOff size={13} />}{" "}
                    {m.online ? "Comunicando" : "Sem comunicação"}
                  </span>
                  <button onClick={() => show(m.id)}>
                    Detalhes <ArrowUpRight size={14} />
                  </button>
                </footer>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="table-panel">
          <table>
            <thead>
              <tr>
                {[
                  "Máquina",
                  "Setor / linha",
                  "Estado",
                  "Atualização",
                  "Ações",
                ].map((t) => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((m) => (
                <tr key={m.id}>
                  <td>
                    <button className="name-link" onClick={() => show(m.id)}>
                      {m.name}
                    </button>
                    <small>{m.code}</small>
                  </td>
                  <td>
                    {sectorName(m.sector)}
                    <small>{d.lines.find((l) => l.id === m.line)?.name}</small>
                  </td>
                  <td>
                    <Badge state={current(d, m.id)?.state} />
                  </td>
                  <td>{dateTime(m.updated)}</td>
                  <td>
                    <div className="actions">
                      <button
                        title="Detalhes"
                        aria-label={"Detalhes " + m.code}
                        onClick={() => show(m.id)}
                      >
                        <Activity size={16} />
                      </button>
                      {canEdit && m.active && (
                        <>
                          <button
                            title="Editar"
                            aria-label={"Editar " + m.code}
                            onClick={() => edit(m)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            title="Desativar"
                            aria-label={"Desativar " + m.code}
                            onClick={() => ask(m)}
                          >
                            <Power size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <Editor
          machine={editing === "new" ? undefined : editing}
          close={() => edit(null)}
        />
      )}
      {confirm && (
        <Modal title="Desativar máquina?" close={() => ask(null)}>
          <p>
            O evento atual de {confirm.name} será encerrado. O histórico
            continuará disponível.
          </p>
          <div className="actions">
            <Button onClick={() => ask(null)}>Cancelar</Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (
                  await send(
                    { type: "deactivate", id: confirm.id },
                    "Máquina desativada.",
                  )
                )
                  ask(null);
              }}
            >
              Desativar
            </Button>
          </div>
        </Modal>
      )}
      {machine && (
        <Modal title={machine.name} close={() => show(null)}>
          <div className="tags">
            <span className="mono">
              {machine.code} · ID {machine.id}
            </span>
            <Badge state={current(d, machine.id)?.state} />
          </div>
          <p>{machine.description || "Sem descrição."}</p>
          <dl>
            <div>
              <dt>Setor / linha</dt>
              <dd>
                {sectorName(machine.sector)} /{" "}
                {d.lines.find((l) => l.id === machine.line)?.name}
              </dd>
            </div>
            <div>
              <dt>Cadastro</dt>
              <dd>{dateTime(machine.created)}</dd>
            </div>
            <div>
              <dt>Atualização</dt>
              <dd>{dateTime(machine.updated)}</dd>
            </div>
          </dl>
          <h3>Histórico individual</h3>
          <EventTable
            rows={d.events.filter((e) => e.machine === machine.id)}
            compact
          />
        </Modal>
      )}
    </>
  );
}
