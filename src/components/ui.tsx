import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { Draft, ReplyKind, Source } from "../types";

/* ---------- иконки (inline SVG, без зависимостей) ---------- */
const s = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
export const Icon = {
  sun: () => (
    <svg viewBox="0 0 16 16" {...s}><circle cx="8" cy="8" r="3" /><path d="M8 1.5v1.2M8 13.3v1.2M1.5 8h1.2M13.3 8h1.2M3.4 3.4l.85.85M11.75 11.75l.85.85M3.4 12.6l.85-.85M11.75 4.25l.85-.85" /></svg>
  ),
  inbox: () => (
    <svg viewBox="0 0 16 16" {...s}><path d="M2 9.5V12a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 14 12V9.5M2 9.5 3.7 3.4A1.5 1.5 0 0 1 5.15 2.5h5.7a1.5 1.5 0 0 1 1.45.9L14 9.5M2 9.5h3.5l1 1.5h3l1-1.5H14" /></svg>
  ),
  chat: () => (
    <svg viewBox="0 0 16 16" {...s}><path d="M2.5 4A1.5 1.5 0 0 1 4 2.5h8A1.5 1.5 0 0 1 13.5 4v6A1.5 1.5 0 0 1 12 11.5H7l-3 2.5v-2.5A1.5 1.5 0 0 1 2.5 10z" /></svg>
  ),
  gauge: () => (
    <svg viewBox="0 0 16 16" {...s}><path d="M2.5 11.5a5.5 5.5 0 1 1 11 0" /><path d="M8 11.5 10.5 7" /><circle cx="8" cy="11.5" r=".6" fill="currentColor" /></svg>
  ),
  copy: () => (
    <svg viewBox="0 0 16 16" {...s}><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 5.5V4A1.5 1.5 0 0 0 9 2.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" /></svg>
  ),
  check: () => (
    <svg viewBox="0 0 16 16" {...s} strokeWidth={2.2}><path d="m3.5 8.5 3 3 6-7" /></svg>
  ),
  x: () => (
    <svg viewBox="0 0 16 16" {...s} strokeWidth={2.2}><path d="m4 4 8 8M12 4l-8 8" /></svg>
  ),
  send: () => (
    <svg viewBox="0 0 16 16" {...s}><path d="M2.5 8 13.5 2.5 10.5 13.5 8 9z" /><path d="M8 9l5.5-6.5" /></svg>
  ),
  edit: () => (
    <svg viewBox="0 0 16 16" {...s}><path d="M10.5 2.5l3 3L6 13H3v-3z" /></svg>
  ),
  sparkle: () => (
    <svg viewBox="0 0 16 16" {...s}><path d="M8 2v3M8 11v3M2 8h3M11 8h3M4 4l1.8 1.8M10.2 10.2 12 12M4 12l1.8-1.8M10.2 5.8 12 4" /></svg>
  ),
  play: () => (
    <svg viewBox="0 0 16 16" {...s}><path d="M5 3.5v9l7-4.5z" /></svg>
  ),
  shield: () => (
    <svg viewBox="0 0 16 16" {...s}><path d="M8 1.8 13 3.6v4.1c0 3-2.1 5.4-5 6.5-2.9-1.1-5-3.5-5-6.5V3.6z" /><path d="m5.8 8 1.6 1.6L10.4 6.5" /></svg>
  ),
  refresh: () => (
    <svg viewBox="0 0 16 16" {...s}><path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v3h-3" /></svg>
  ),
};

/* статус черновика: кружок как в Linear */
export function StatusIcon({ status }: { status: Draft["status"] }) {
  const color = { pending: "#f2a93b", sending: "#5e6ad2", sent: "#4cb782", rejected: "#62666d" }[status];
  return (
    <svg className="status-ico" viewBox="0 0 14 14">
      {status === "pending" && (
        <>
          <circle cx="7" cy="7" r="5.5" fill="none" stroke={color} strokeWidth="1.5" />
          <path d="M7 7V3.5A3.5 3.5 0 0 1 10.5 7z" fill={color} />
        </>
      )}
      {status === "sending" && <circle cx="7" cy="7" r="5.5" fill="none" stroke={color} strokeWidth="1.5" strokeDasharray="3 2" />}
      {status === "sent" && (
        <>
          <circle cx="7" cy="7" r="6.25" fill={color} />
          <path d="m4.3 7.2 1.9 1.9 3.6-4" fill="none" stroke="#08090a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {status === "rejected" && (
        <>
          <circle cx="7" cy="7" r="6.25" fill={color} />
          <path d="m4.8 4.8 4.4 4.4M9.2 4.8 4.8 9.2" stroke="#08090a" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export const statusLabel: Record<Draft["status"], string> = {
  pending: "Ждёт решения",
  sending: "Отправляется",
  sent: "Отправлен",
  rejected: "Отклонён",
};

export function KindBadge({ kind }: { kind: ReplyKind | string }) {
  const map: Record<string, [string, string]> = {
    answer: ["green", "Ответ по контексту"],
    later: ["amber", "Нет ответа — отсрочка"],
    yourself: ["red", "Ответьте сами"],
    not_me: ["", "Не мне"],
  };
  const [cls, label] = map[kind] ?? ["", kind];
  return (
    <span className={`badge ${cls}`}>
      <span className="dot" />
      {label}
    </span>
  );
}

/* текст с [1] → аккуратные плашки-ссылки на источники */
export function CitedText({ text }: { text: string }) {
  const parts = text.split(/(\[\d+\])/g);
  return (
    <>
      {parts.map((p, i) => {
        const m = p.match(/^\[(\d+)\]$/);
        return m ? (
          <span key={i} className="cite" title={`Источник ${m[1]}`}>
            {m[1]}
          </span>
        ) : (
          <span key={i}>{p}</span>
        );
      })}
    </>
  );
}

export function Sources({ sources }: { sources?: Source[] }) {
  if (!sources?.length) return null;
  return (
    <div className="sources">
      {sources.map((src) => (
        <div className="source" key={`${src.n}-${src.doc}`}>
          <div className="source-head">
            <span className="cite">{src.n}</span>
            <span className="source-doc">{src.doc}</span>
            {src.section && <span className="source-sec">· {src.section}</span>}
            {typeof src.score === "number" && (
              <span className="source-score row" title="Сходство с вопросом">
                <span className="score-bar">
                  <span style={{ width: `${Math.max(0, Math.min(1, src.score)) * 100}%` }} />
                </span>
                {src.score.toFixed(2)}
              </span>
            )}
          </div>
          {src.snippet && <div className="source-snippet">{src.snippet}</div>}
        </div>
      ))}
    </div>
  );
}

export function ErrorBox({ error }: { error?: string | null }) {
  if (!error) return null;
  return <div className="error-box">{error}</div>;
}

export function timeAgo(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 45) return "только что";
  if (diff < 3600) return `${Math.round(diff / 60)} мин назад`;
  if (diff < 86400 && d.getDate() === new Date().getDate()) return d.toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleString("ru", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

/* ---------- тосты ---------- */
type Toast = { id: number; text: string; tone: "ok" | "warn" | "err" | "info" };
const ToastCtx = createContext<(text: string, tone?: Toast["tone"]) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Toast["tone"] = "info") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.tone}`}>
            <span className="dot" />
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
