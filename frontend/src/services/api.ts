import type { Repository } from "../types";
async function request(url: string, init?: RequestInit) {
  const response = await fetch("/api/" + url, init);
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw Error(
      typeof data.detail === "string"
        ? data.detail
        : "Não foi possível concluir a operação na API.",
    );
  }
  return response.json();
}
export const api: Repository = {
  read: () => request("plant"),
  send: (c) =>
    request("commands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(c),
    }),
};
