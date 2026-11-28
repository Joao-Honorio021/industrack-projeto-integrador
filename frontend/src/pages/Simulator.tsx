import { useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Clapperboard,
  Radio,
  StepForward,
} from "lucide-react";
import { usePlant } from "../services/context";
import { Badge, Modal } from "../components/shared";
import { Button } from "../components/ui/button";
import { PlantDrawing } from "../components/PlantDrawing";
import { clock, current, labels } from "../services/metrics";
import type { State } from "../types";
export function Simulator() {
  const { d, send } = usePlant(),
    [id, select] = useState(1),
    [reason, setReason] = useState(""),
    [confirm, ask] = useState<"scenario" | "reset" | null>(null);
  const machines = d.machines.filter((m) => m.active),
    m = machines.find((m) => m.id === id) ?? machines[0],
    s = d.sim;
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow blue">Ambiente de testes</div>
          <h1>Simulador industrial</h1>
        </div>
        <span className={"live " + (s.running ? "on" : "")}>
          <i />
          {s.running ? "Em execução" : "Pausado"}
        </span>
      </div>
      <div className="overview-banner sim-banner">
        <div>
          <div className="eyebrow">
            <Radio size={15} /> Relógio da planta
          </div>
          <h2>{clock(s.now)}</h2>
          <p>1 segundo real equivale a {s.speed} min de operação.</p>
        </div>
        <PlantDrawing
          states={d.machines
            .slice(0, 12)
            .map((m) => current(d, m.id)?.state ?? "idle")}
        />
      </div>
      <div className="chart-grid">
        <section className="panel">
          <h2>Controle da simulação</h2>
          <p>O relógio coordena as transições e os indicadores.</p>
          <label>
            Velocidade
            <select
              value={s.speed}
              onChange={(e) => send({ type: "speed", speed: +e.target.value })}
            >
              {[1, 4, 12].map((k) => (
                <option key={k} value={k}>
                  {k}×
                </option>
              ))}
            </select>
          </label>
          <div className="actions">
            <Button
              variant="default"
              onClick={() => send({ type: s.running ? "pause" : "start" })}
            >
              {s.running ? <Pause size={16} /> : <Play size={16} />}{" "}
              {s.running ? "Pausar" : "Iniciar"}
            </Button>
            <Button onClick={() => ask("reset")}>
              <RotateCcw size={15} />
              Reiniciar
            </Button>
          </div>
        </section>
        <section className="panel">
          <div className="section-head">
            <h2>Cenário de demonstração</h2>
            <Clapperboard size={22} />
          </div>
          <p>
            O torno para no minuto 2, o centro de usinagem entra em setup no
            minuto 4 e o alerta de parada aparece no minuto 7.
          </p>
          <Button onClick={() => ask("scenario")} disabled={s.scenario}>
            <StepForward size={16} />
            {s.scenario
              ? "Executando · minuto " + s.step + " de 14"
              : "Executar cenário"}
          </Button>
        </section>
      </div>
      <section className="panel">
        <h2>Comando de máquina</h2>
        <p>Altere um posto para acompanhar o efeito nos indicadores.</p>
        {m ? (
          <>
            <div className="form-grid">
              <label>
                Equipamento
                <select value={m.id} onChange={(e) => select(+e.target.value)}>
                  {machines.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.code} · {x.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Motivo (opcional)
                <input
                  maxLength={160}
                  placeholder="Ex.: troca de ferramenta"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
            </div>
            <div className="tags">
              <Badge state={current(d, m.id)?.state} />
              <span>{m.online ? "Comunicando" : "Sem comunicação"}</span>
            </div>
            <div className="actions">
              {(["stop", "setup", "production", "idle"] as State[]).map((k) => (
                <Button
                  key={k}
                  disabled={current(d, m.id)?.state === k}
                  onClick={() =>
                    send(
                      { type: "transition", id: m.id, state: k, reason },
                      "Evento registrado.",
                    )
                  }
                >
                  {k === "production"
                    ? "Retornar à produção"
                    : "Simular " + labels[k].toLowerCase()}
                </Button>
              ))}
              <Button
                onClick={() =>
                  send(
                    { type: "communication", id: m.id },
                    "Comunicação atualizada.",
                  )
                }
              >
                {m.online
                  ? "Interromper comunicação"
                  : "Restabelecer comunicação"}
              </Button>
            </div>
          </>
        ) : (
          <p>Nenhuma máquina ativa.</p>
        )}
      </section>
      {confirm && (
        <Modal
          title={
            confirm === "scenario"
              ? "Iniciar cenário de demonstração?"
              : "Reiniciar a planta?"
          }
          close={() => ask(null)}
        >
          <p>
            Esta ação restaura as 12 máquinas e o histórico inicial. Cadastros e
            eventos criados nesta planta serão substituídos.
          </p>
          <div className="actions">
            <Button onClick={() => ask(null)}>Cancelar</Button>
            <Button
              variant="default"
              onClick={async () => {
                if (
                  await send(
                    { type: confirm },
                    confirm === "scenario"
                      ? "Cenário iniciado."
                      : "Planta reiniciada.",
                  )
                )
                  ask(null);
              }}
            >
              {confirm === "scenario" ? "Iniciar cenário" : "Reiniciar planta"}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
