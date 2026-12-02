import { useCallback, useEffect, useState, type ReactElement } from "react";
import { api, getApiUrl, setApiUrl } from "./api";
import { Icon } from "./components/ui";
import Standup from "./screens/Standup";
import Inbox from "./screens/Inbox";
import Chat from "./screens/Chat";
import Quality from "./screens/Quality";

type Screen = "standup" | "inbox" | "chat" | "quality";

const screens: { id: Screen; label: string; icon: () => ReactElement; title: string; sub: string }[] = [
  { id: "standup", label: "Дейлик", icon: Icon.sun, title: "Дейлик", sub: "Апдейт «вчера / сегодня / блокеры» по коммитам и задачам" },
  { id: "inbox", label: "Входящие", icon: Icon.inbox, title: "Входящие", sub: "Черновики уходят только после вашего «ок»" },
  { id: "chat", label: "Чат с двойником", icon: Icon.chat, title: "Чат с двойником", sub: "Ответы по вашим заметкам, задачам и коммитам" },
  { id: "quality", label: "Качество", icon: Icon.gauge, title: "Качество", sub: "Evals и секреты, которые не попали в модель" },
];

function screenFromHash(): Screen {
  const h = location.hash.replace("#/", "") as Screen;
  return screens.some((s) => s.id === h) ? h : "standup";
}

export default function App() {
  const [screen, setScreen] = useState<Screen>(screenFromHash);
  const [health, setHealth] = useState<{ ok: boolean; model?: string } | null>(null);
  const [pending, setPending] = useState(0);
  const [settings, setSettings] = useState(false);
  const [apiUrl, setUrl] = useState(getApiUrl());

  useEffect(() => {
    const on = () => setScreen(screenFromHash());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const h = await api.health();
      setHealth({ ok: true, model: h.model });
      setPending((await api.drafts("pending")).length);
    } catch {
      setHealth({ ok: false });
    }
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 5000);
    return () => clearInterval(t);
  }, [refresh, apiUrl]);

  const go = (s: Screen) => {
    location.hash = "/" + s;
    setScreen(s);
  };
  const cur = screens.find((s) => s.id === screen)!;

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <img className="brand-logo" src="/favicon.svg" alt="" />
          <div>
            <div className="brand-name">Цифровой двойник</div>
            <div className="brand-sub">черновики, а не отправка</div>
          </div>
        </div>
        {screens.map((s) => (
          <button key={s.id} className={`nav-item ${screen === s.id ? "active" : ""}`} onClick={() => go(s.id)}>
            <s.icon />
            <span>{s.label}</span>
            {s.id === "inbox" && pending > 0 && <span className="count">{pending}</span>}
          </button>
        ))}
        <div className="sidebar-footer">
          <button className="conn" onClick={() => setSettings(true)} title="Адрес бэкенда">
            <span className={`conn-dot ${health === null ? "" : health.ok ? "ok" : "err"}`} />
            <span className="conn-text">
              <div className="conn-title">
                {health === null ? "Подключаюсь…" : health.ok ? `Бэкенд на связи · ${health.model || "?"}` : "Бэкенд недоступен"}
              </div>
              <div className="conn-url">{apiUrl}</div>
            </span>
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <h1>{cur.title}</h1>
          <span className="sub">{cur.sub}</span>
        </header>
        <div className="content">
          {screen === "standup" && <Standup onChange={refresh} />}
          {screen === "inbox" && <Inbox onChange={refresh} />}
          {screen === "chat" && <Chat />}
          {screen === "quality" && <Quality />}
        </div>
      </main>

      {settings && (
        <Settings
          onClose={() => setSettings(false)}
          onSave={(u) => {
            setApiUrl(u);
            setUrl(getApiUrl());
            setHealth(null);
            setSettings(false);
          }}
        />
      )}
    </div>
  );
}

function Settings({ onClose, onSave }: { onClose: () => void; onSave: (url: string) => void }) {
  const [v, setV] = useState(getApiUrl());
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className="modal"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(v);
        }}
      >
        <h2>Адрес бэкенда</h2>
        <p>
          Куда интерфейс ходит за API. По умолчанию — из переменной <span className="mono">TWIN_API_URL</span>. Бэкенд
          должен разрешать CORS для <span className="mono">{location.origin}</span>.
        </p>
        <input className="input mono" autoFocus value={v} onChange={(e) => setV(e.target.value)} placeholder="http://localhost:8090" />
        <div className="actions">
          <button type="button" className="btn ghost" onClick={() => onSave("")}>
            Сбросить
          </button>
          <button type="button" className="btn" onClick={onClose}>
            Отмена
          </button>
          <button className="btn primary">Сохранить</button>
        </div>
      </form>
    </div>
  );
}
