export const profiles = {
  admin: "Administrador",
  gestor: "Gestor",
  operador: "Operador",
  visitante: "Visitante Demo",
} as const;
export type Role = keyof typeof profiles;
export interface User {
  email: string;
  role: Role;
}
export const profileKey = "industrack.profile.v1";
export function identify(email: string, password: string): User {
  email = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password.trim())
    throw Error("Informe um e-mail válido e uma senha não vazia.");
  const role =
    (["admin", "gestor", "operador"] as const).find(
      (r) => email === r + "@industrack.demo",
    ) ?? "visitante";
  return { email, role };
}
export const routes: Record<Role, string[]> = {
  admin: [
    "dashboard",
    "monitoramento",
    "maquinas",
    "eventos",
    "alertas",
    "relatorios",
    "simulador",
  ],
  gestor: ["dashboard", "monitoramento", "eventos", "alertas", "relatorios"],
  operador: ["monitoramento", "maquinas", "eventos", "simulador"],
  visitante: [
    "dashboard",
    "monitoramento",
    "eventos",
    "alertas",
    "relatorios",
    "simulador",
  ],
};
