import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import type { Draft, DraftStatus } from "../types";
import { CitedText, ErrorBox, Icon, Sources, StatusIcon, statusLabel, timeAgo, useToast } from "../components/ui";

const tabs: { id: DraftStatus | "all"; label: string }[] = [
  { id: "pending", label: "Ждут" },
  { id: "sent", label: "Отправлены" },
  { id: "rejected", label: "Отклонены" },
  { id: "all", label: "Все" },
];

function title(d: Draft) {
  return d.kind === "standup" ? "Апдейт для дейлика" : d.question || "Ответ коллеге";
}

export default function Inbox({ onChange }: { onChange: () => void }) {
  const [all, setAll] = useState<Draft[]>([]);
  const [tab, setTab] = useState<DraftStatus | "all">("pending");
  const [sel, setSel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [incoming, setIncoming] = useState("");
  const [posting, setPosting] = useState(false);
  const toast = useToast();

  const load = useCallback(async () => {
    try {
      setAll(await api.drafts());
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  const shown = all.filter((d) => tab === "all" || d.status === tab || (tab === "pending" && d.status === "sending"));
  const cur = all.find((d) => d.id === sel) ?? shown[0] ?? null;
  const count = (id: DraftStatus | "all") => (id === "all" ? all.length : all.filter((d) => d.status === id).length);

  const update = (d: Draft) => {
    setAll((xs) => xs.map((x) => (x.id === d.id ? d : x)));
    onChange();
  };

  const simulate = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = incoming.trim();
    if (!text) return;
    setPosting(true);
    try {
      const { reply, draft } = await api.message(text);
      setIncoming("");
      if (draft) {
        await load();
        setTab("pending");
        setSel(draft.id);
        onChange();
        toast(reply.kind === "answer" ? "Двойник подготовил ответ — проверьте" : "Ответа в контексте нет: черновик с отсрочкой", reply.kind === "answer" ? "ok" : "warn");
      } else if (reply.kind === "not_me") {
        const p = typeof reply.prob === "number" ? ` (вероятность, что вам: ${reply.prob < 0.01 ? "<1" : Math.round(reply.prob * 100)}%)` : "";
        toast(`Похоже, сообщение не вам${p}. Черновик не создан.`, "info");
      } else {
        toast(reply.text, "warn");
      }
    } catch (err) {
      toast((err as Error).message, "err");
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="inbox">
      <div className="inbox-list">
        <div className="compose">
          <form onSubmit={simulate}>
            <input
              className="input"
              value={incoming}
              onChange={(e) => setIncoming(e.target.value)}
              placeholder="Сообщение коллеги…"
              disabled={posting}
            />
            <button className="btn primary" disabled={posting || !incoming.trim()} title="Передать двойнику">
              {posting ? <span className="spinner" /> : <Icon.send />}
            </button>
          </form>
          <div className="hint">Пришло сообщение в чат? Вставьте — двойник решит, вам ли оно, и подготовит черновик.</div>
        </div>
        <div className="tabs">
          {tabs.map((t) => (
            <button key={t.id} className={`tab ${tab === t.id ? "active" : ""}`} onClick={() => { setTab(t.id); setSel(null); }}>
              {t.label}
              <span className="n">{count(t.id)}</span>
            </button>
          ))}
        </div>
        <div className="list">
          {error && <div style={{ padding: 6 }}><ErrorBox error={error} /></div>}
          {!error && shown.length === 0 && (
            <div className="empty">
              <Icon.inbox />
              <div className="empty-title">{tab === "pending" ? "Всё разобрано" : "Пусто"}</div>
              <div className="small">Новые черновики появятся здесь.</div>
            </div>
          )}
          {shown.map((d) => (
            <button key={d.id} className={`item ${cur?.id === d.id ? "active" : ""}`} onClick={() => setSel(d.id)}>
              <div className="item-top">
                <StatusIcon status={d.status} />
                <span className="item-title">{title(d)}</span>
                <span className="item-time">{timeAgo(d.created_at)}</span>
              </div>
              <div className="item-preview">{d.text}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="detail">{cur ? <Detail key={cur.id + cur.status} d={cur} onUpdate={update} /> : null}</div>
    </div>
  );
}

function Detail({ d, onUpdate }: { d: Draft; onUpdate: (d: Draft) => void }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(d.text);
  const [busy, setBusy] = useState<"" | "send" | "reject">("");
  const toast = useToast();

  const approve = async () => {
    setBusy("send");
    try {
      const out = await api.approve(d.id, editing && text.trim() !== d.text.trim() ? text : undefined);
      toast(editing ? "Исправленный ответ отправлен" : "Отправлено", "ok");
      onUpdate(out);
    } catch (e) {
      toast((e as Error).message, "err");
      setBusy("");
    }
  };
  const reject = async () => {
    setBusy("reject");
    try {
      onUpdate(await api.reject(d.id));
      toast("Черновик отклонён", "info");
    } catch (e) {
      toast((e as Error).message, "err");
      setBusy("");
    }
  };

  const pending = d.status === "pending";

  return (
    <div className="detail-inner">
      <div className="detail-head">
        <StatusIcon status={d.status} />
        <span className="small muted">{statusLabel[d.status]}</span>
        <span className="small muted">·</span>
        <span className="small muted">{d.kind === "standup" ? "апдейт для дейлика" : "ответ коллеге"}</span>
        <span className="grow" />
        <span className="small muted">#{d.id} · {timeAgo(d.sent_at || d.created_at)}</span>
      </div>

      {d.question && (
        <div className="incoming">
          <div className="who">
            <span className="avatar colleague">К</span>Коллега написал
          </div>
          <div>{d.question}</div>
        </div>
      )}

      <div className="draft-box">
        <div className="label">
          <span className="avatar twin">Д</span>
          {d.status === "sent" ? "Отправлено" : "Черновик двойника"}
        </div>
        {editing ? (
          <textarea
            className="textarea"
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) approve();
              if (e.key === "Escape") { setEditing(false); setText(d.text); }
            }}
          />
        ) : (
          <div className="draft-text">
            <CitedText text={d.text} />
          </div>
        )}
      </div>

      {pending && (
        <div className="detail-actions">
          <button className="btn primary" onClick={approve} disabled={busy !== ""}>
            {busy === "send" ? <span className="spinner" /> : <Icon.send />}
            {editing ? "Отправить исправленный" : "Отправить"}
            {editing && <span className="kbd">⌘↵</span>}
          </button>
          {editing ? (
            <button className="btn" onClick={() => { setEditing(false); setText(d.text); }}>
              Отмена
            </button>
          ) : (
            <button className="btn" onClick={() => setEditing(true)} disabled={busy !== ""}>
              <Icon.edit />
              Править
            </button>
          )}
          <span className="grow" />
          <button className="btn ghost danger" onClick={reject} disabled={busy !== ""}>
            {busy === "reject" ? <span className="spinner" /> : <Icon.x />}
            Отклонить
          </button>
        </div>
      )}

      {d.sources && d.sources.length > 0 && (
        <>
          <div className="sources-title">Откуда двойник это взял</div>
          <Sources sources={d.sources} />
        </>
      )}
    </div>
  );
}
