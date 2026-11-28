import { useEffect, useRef, type ReactNode } from "react";
import { Factory, X, Inbox } from "lucide-react";
import { labels } from "../services/metrics";
import type { State, Plant } from "../types";
export function Brand() {
  return (
    <div className="brand">
      <span className="brand-icon">
        <Factory size={25} />
      </span>
      <strong>
        IndusTrack<small>PRODUCTION</small>
      </strong>
    </div>
  );
}
export function Badge({ state }: { state?: State }) {
  return (
    <span className={"badge " + (state ?? "idle")}>
      <i />
      {state ? labels[state] : "Inativa"}
    </span>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Inbox size={24} />
      {children}
    </div>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialog-body">
        <header>
          <h2>{title}</h2>
          <button aria-label="Fechar" onClick={close}>
            <X size={19} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
export function Filters({
  d,
  sector,
  period,
  setSector,
  setPeriod,
}: {
  d: Plant;
  sector: number;
  period: number;
  setSector: (v: number) => void;
  setPeriod: (v: number) => void;
}) {
  return (
    <>
      <select
        aria-label="Setor"
        value={sector}
        onChange={(e) => setSector(+e.target.value)}
      >
        <option value={0}>Todos os setores</option>
        {d.sectors.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
      <select
        aria-label="Período"
        value={period}
        onChange={(e) => setPeriod(+e.target.value)}
      >
        {[
          [60, "Última hora"],
          [240, "Últimas 4 horas"],
          [480, "Últimas 8 horas"],
          [1440, "Últimas 24 horas"],
        ].map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </>
  );
}
