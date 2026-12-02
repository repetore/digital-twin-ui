import { useEffect, useState } from "react";
import { api } from "../api";
import type { Draft } from "../types";
import { ErrorBox, Icon, StatusIcon, statusLabel, timeAgo, useToast } from "../components/ui";

type Section = { title: string; items: string[] };

/** Текст апдейта «Вчера:\n• …» → секции. Если формат другой, покажем текст как есть. */
function parse(text: string): Section[] | null {
  const out: Section[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const head = line.match(/^\**([^•\-*].*?):\**$/);
    if (head) {
      out.push({ title: head[1], items: [] });
    } else if (out.length) {
      const item = line.replace(/^[•\-*]\s*/, "");
      if (item !== "—") out[out.length - 1].items.push(item);
    } else {
      return null;
    }
  }
  return out.length ? out : null;
}

const sectionStyle: Record<string, [string, string, string]> = {
  вчера: ["←", "var(--accent-soft)", "#a3abf0"],
  сегодня: ["→", "var(--green-soft)", "var(--green)"],
  блокеры: ["!", "var(--red-soft)", "var(--red)"],
};

export default function Standup({ onChange }: { onChange: () => void }) {
  const [list, setList] = useState<Draft[]>([]);
  const [cur, setCur] = useState<Draft | null>(null);
  const [busy, setBusy] = useState<"" | "gen" | "send">("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const load = async (select?: Draft) => {
    try {
      const all = (await api.drafts()).filter((d) => d.kind === "standup");
      setList(all);
      setCur(select ?? all[0] ?? null);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const generate = async () => {
    setBusy("gen");
    try {
      const d = await api.standup();
      await load(d);
      onChange();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy("");
    }
  };

  const copy = async () => {
    if (!cur) return;
    await navigator.clipboard.writeText(cur.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const send = async () => {
    if (!cur) return;
    setBusy("send");
    try {
      const d = await api.approve(cur.id);
      toast("Апдейт отправлен", "ok");
      await load(d);
      onChange();
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setBusy("");
    }
  };

  const sections = cur ? parse(cur.text) : null;

  return (
    <div className="page">
      <h2 className="h-title">Апдейт для дейлика</h2>
      <p className="h-desc">
        Двойник собирает коммиты за вчера и задачи в работе и раскладывает их по секциям. Номера задач сверяются с
        трекером, чтобы модель ничего не выдумала.
      </p>

      <div className="standup-actions">
        <button className="btn primary" onClick={generate} disabled={busy !== ""}>
          {busy === "gen" ? <span className="spinner" /> : <Icon.sparkle />}
          {cur ? "Сгенерировать заново" : "Сгенерировать"}
        </button>
        {cur && (
          <>
            <button className="btn" onClick={copy}>
              {copied ? <Icon.check /> : <Icon.copy />}
              {copied ? "Скопировано" : "Копировать"}
            </button>
            {cur.status === "pending" && (
              <button className="btn" onClick={send} disabled={busy !== ""}>
                {busy === "send" ? <span className="spinner" /> : <Icon.send />}
                Отправить в чат
              </button>
            )}
          </>
        )}
      </div>

      <ErrorBox error={error} />

      {!cur && !error && (
        <div className="card empty">
          <Icon.sun />
          <div className="empty-title">Апдейта ещё нет</div>
          <div>Нажмите «Сгенерировать» — двойник подготовит черновик за пару секунд.</div>
        </div>
      )}

      {cur && (
        <>
          <div className="standup-meta">
            <StatusIcon status={cur.status} />
            {statusLabel[cur.status]} · {timeAgo(cur.created_at)}
          </div>
          {sections ? (
            <div className="standup-grid">
              {sections.map((sec) => {
                const [ico, bg, fg] = sectionStyle[sec.title.toLowerCase()] ?? ["•", "var(--gray-soft)", "var(--text-2)"];
                return (
                  <div className="card standup-sec" key={sec.title}>
                    <h3>
                      <span className="ico" style={{ background: bg, color: fg }}>
                        {ico}
                      </span>
                      {sec.title}
                    </h3>
                    <ul>
                      {sec.items.length ? sec.items.map((it, i) => <li key={i}>{it}</li>) : <li className="none">ничего</li>}
                    </ul>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="card standup-sec draft-text">{cur.text}</div>
          )}
        </>
      )}

      {list.length > 1 && (
        <div className="history">
          <h4>Предыдущие апдейты</h4>
          {list.map((d) => (
            <button key={d.id} className={`history-item ${cur?.id === d.id ? "active" : ""}`} onClick={() => setCur(d)}>
              <StatusIcon status={d.status} />
              <span className="grow">Апдейт #{d.id}</span>
              <span className="muted small">{timeAgo(d.created_at)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
