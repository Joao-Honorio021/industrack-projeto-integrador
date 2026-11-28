export type State = "production" | "stop" | "setup" | "idle";
export type Kind = Exclude<State, "production"> | "offline" | "low";
export interface Sector {
  id: number;
  name: string;
}
export interface Line extends Sector {
  sector: number;
}
export interface MachineInput {
  code: string;
  name: string;
  description: string;
  sector: number;
  line: number;
}
export interface Machine extends MachineInput {
  id: number;
  active: boolean;
  online: boolean;
  created: number;
  updated: number;
}
export interface EventRow {
  id: number;
  machine: number;
  sector: number;
  state: State;
  start: number;
  end: number | null;
  origin: string;
  reason: string;
}
export interface AlertRow {
  id: number;
  machine: number;
  kind: Kind;
  at: number;
  resolved: number | null;
  ack: boolean;
}
export interface Sim {
  id: number;
  now: number;
  step: number;
  running: boolean;
  speed: number;
  scenario: boolean;
}
export interface Plant {
  sectors: Sector[];
  lines: Line[];
  machines: Machine[];
  events: EventRow[];
  alerts: AlertRow[];
  sim: Sim;
}
export type Command =
  | { type: "start" | "pause" | "reset" | "scenario" }
  | { type: "speed"; speed: number }
  | { type: "transition"; id: number; state: State; reason?: string }
  | { type: "communication" | "deactivate" | "ack"; id: number }
  | { type: "save"; id?: number; machine: MachineInput };
export interface Repository {
  read(): Promise<Plant>;
  send(c: Command): Promise<Plant>;
}
