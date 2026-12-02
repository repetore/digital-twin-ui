import type { Draft, DraftStatus, EvalResult, Health, Redaction, Reply } from "./types";

declare global {
  interface Window {
    TWIN_CONFIG?: { apiUrl?: string };
  }
}

const STORAGE_KEY = "twin.apiUrl";

/** Адрес бэкенда: из настроек в интерфейсе, иначе из config.js, иначе localhost:8090. */
export function getApiUrl(): string {
  return (
    localStorage.getItem(STORAGE_KEY) ||
    window.TWIN_CONFIG?.apiUrl ||
    "http://localhost:8090"
  ).replace(/\/+$/, "");
}

export function setApiUrl(url: string) {
  const clean = url.trim().replace(/\/+$/, "");
  if (!clean || clean === (window.TWIN_CONFIG?.apiUrl || "").replace(/\/+$/, "")) {
    localStorage.removeItem(STORAGE_KEY);
  } else {
    localStorage.setItem(STORAGE_KEY, clean);
  }
}

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function request<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  let resp: Response;
  try {
    resp = await fetch(getApiUrl() + path, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      `Нет связи с бэкендом ${getApiUrl()}. Он запущен? Разрешён ли CORS для ${location.origin}?`,
      0,
    );
  }
  const text = await resp.text();
  let data: unknown = undefined;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    /* не JSON */
  }
  if (!resp.ok) {
    const msg = (data as { error?: string } | undefined)?.error || text || resp.statusText;
    throw new ApiError(msg, resp.status);
  }
  return data as T;
}

export const api = {
  health: () => request<Health>("GET", "/v1/health"),
  standup: () => request<Draft>("POST", "/v1/standup"),
  message: (text: string) => request<{ reply: Reply; draft?: Draft }>("POST", "/v1/messages", { text }),
  drafts: async (status?: DraftStatus) =>
    (await request<{ drafts: Draft[] | null }>("GET", "/v1/drafts" + (status ? `?status=${status}` : "")))
      .drafts ?? [],
  approve: (id: string, text?: string) =>
    request<Draft>("POST", `/v1/drafts/${encodeURIComponent(id)}/approve`, text ? { text } : {}),
  reject: (id: string) => request<Draft>("POST", `/v1/drafts/${encodeURIComponent(id)}/reject`),
  chat: (question: string) => request<Reply>("POST", "/v1/chat", { question }),
  evaluate: () => request<EvalResult>("POST", "/v1/eval"),
  redactions: async () => (await request<{ items: Redaction[] | null }>("GET", "/v1/redactions")).items ?? [],
};
