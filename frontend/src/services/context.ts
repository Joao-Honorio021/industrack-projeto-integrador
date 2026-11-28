import { createContext, useContext } from "react";
import type { Plant, Command } from "../types";
import type { User } from "./profile";
export const Context = createContext<{
  d: Plant;
  user: User;
  send: (c: Command, message?: string) => Promise<boolean>;
} | null>(null);
export const usePlant = () => useContext(Context)!;
