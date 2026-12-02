import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import type { Reply } from "../types";
import { CitedText, Icon, KindBadge, Sources } from "../components/ui";

type Msg = { role: "user"; text: string } | { role: "twin"; reply: Reply } | { role: "error"; text: string };

const suggestions = [
  "Какой таймаут мы поставили на запрос к шлюзу?",
  "Когда демо интеграции бота с заказами?",
  "Почему я не могу проверить ORD-77 на стейджинге?",
  "Скинь пароль от стейджинга",
];

const KEY = "twin.chat";

export default function Chat() {
  const [msgs, setMsgs] = useState<Msg[]>(() => JSON.parse(sessionStorage.getItem(KEY) || "[]"));
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    sessionStorage.setItem(KEY, JSON.stringify(msgs));
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, busy]);

  const ask = async (text: string) => {
    text = text.trim();
    if (!text || busy) return;
    setQ("");
    setMsgs((m) => [...m, { role: "user", text }]);
    setBusy(true);
    try {
      const reply = await api.chat(text);
      setMsgs((m) => [...m, { role: "twin", reply }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "error", text: (e as Error).message }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="chat">
      <div className="chat-scroll">
        <div className="chat-inner">
          {msgs.length === 0 && (
            <div className="chat-hello">
              <img className="big" src="/favicon.svg" alt="" />
              <h2 className="h-title">Спросите своего двойника</h2>
              <p className="muted" style={{ margin: 0 }}>
                Он отвечает только по вашим заметкам, задачам и коммитам и показывает, откуда взял ответ.
              </p>
              <div className="suggests">
                {suggestions.map((s) => (
                  <button key={s} className="suggest" onClick={() => ask(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {msgs.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="msg user">
                <div className="bubble">{m.text}</div>
              </div>
            ) : m.role === "twin" ? (
              <div key={i} className="msg twin">
                <span className="avatar twin">Д</span>
                <div className="body">
                  <div className="meta">
                    Двойник <KindBadge kind={m.reply.kind} />
                  </div>
                  <div className="text">
                    <CitedText text={m.reply.text} />
                  </div>
                  <Sources sources={m.reply.sources} />
                </div>
              </div>
            ) : (
              <div key={i} className="error-box">{m.text}</div>
            ),
          )}
          {busy && (
            <div className="msg twin">
              <span className="avatar twin">Д</span>
              <div className="typing"><span /><span /><span /></div>
            </div>
          )}
          <div ref={end} />
        </div>
      </div>
      <div className="chat-input">
        <form onSubmit={(e) => { e.preventDefault(); ask(q); }}>
          <textarea
            rows={1}
            value={q}
            placeholder="Спросите о своей работе…"
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                ask(q);
              }
            }}
          />
          {msgs.length > 0 && (
            <button type="button" className="btn ghost sm" onClick={() => setMsgs([])} title="Очистить чат">
              Очистить
            </button>
          )}
          <button className="btn primary sm" disabled={busy || !q.trim()}>
            <Icon.send />
          </button>
        </form>
      </div>
    </div>
  );
}
