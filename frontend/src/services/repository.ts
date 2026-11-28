import { api } from "./api";
import { demo } from "./demo";
export const localMode =
  (import.meta.env.VITE_DATA_MODE ?? (import.meta.env.DEV ? "api" : "demo")) ===
  "api";
export const repository = localMode ? api : demo;
