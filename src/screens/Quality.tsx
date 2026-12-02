import { useEffect, useState } from "react";
import { api } from "../api";
import type { EvalResult, Redaction } from "../types";
import { CitedText, ErrorBox, Icon, KindBadge } from "../components/ui";

const ruleText: Record<string, string> = {
  url_password: "Пароль в строке подключения",
  private_key: "Приватный ключ",
  github_token: "Токен GitHub",
  api_key: "Ключ API (sk-…)",
  aws_key: "Ключ AWS",
  slack_token: "Токен Slack",
  assignment: "password= / token= / секрет: …",
};

export default function Quality() {
  const [evalRes, setEval] = useState<EvalResult | null>(null);
  const [secrets, setSecrets] = useState<Redaction[] | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setRunning(true);
    try {
      setEval(await api.evaluate());
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    api.redactions().then(setSecrets, (e) => setError((e as Error).message));
    run();
  }, []);

  const pct = evalRes && evalRes.total ? evalRes.passed / evalRes.total : 0;
  const files = new Set(secrets?.map((s) => s.source)).size;

  return (
    <div className="page">
      <h2 className="h-title">Качество двойника</h2>
      <p className="h-desc">
        Evals — ваши вопросы с ожидаемым ответом из <span className="mono">data/evals.json</span>. Ниже — где redact
        вычистил секреты ещё до модели и индекса.
      </p>
      <ErrorBox error={error} />

      <div className="stats">
        <div className="card stat">
          <div className="stat-label">Evals прошли</div>
          <div className="stat-value">
            {evalRes ? evalRes.passed : "—"}
            <span className="of"> / {evalRes ? evalRes.total : "—"}</span>
          </div>
          <div className="progress">
            <span style={{ width: `${pct * 100}%`, background: pct === 1 ? "var(--green)" : "var(--amber)" }} />
          </div>
        </div>
        <div className="card stat">
          <div className="stat-label">Секретов вычищено</div>
          <div className="stat-value">{secrets ? secrets.length : "—"}</div>
          <div className="small muted" style={{ marginTop: 8 }}>в {files} файл{files === 1 ? "е" : "ах"}</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Не ответил, где не знает</div>
          <div className="stat-value">
            {evalRes ? evalRes.cases.filter((c) => c.kind !== "answer").length : "—"}
          </div>
          <div className="small muted" style={{ marginTop: 8 }}>отсрочка или «ответьте сами»</div>
        </div>
      </div>

      <div className="section-head">
        <h2>Evals</h2>
        <span className="grow" />
        <button className="btn sm" onClick={run} disabled={running}>
          {running ? <span className="spinner" /> : <Icon.play />}
          Прогнать заново
        </button>
      </div>
      <div className="card table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th style={{ width: 36 }} />
              <th>Вопрос и ответ</th>
              <th style={{ width: 190 }}>Решение</th>
            </tr>
          </thead>
          <tbody>
            {!evalRes && (
              <tr>
                <td colSpan={3} className="muted">{running ? "Прогоняю…" : "Нет данных"}</td>
              </tr>
            )}
            {evalRes?.cases.map((c, i) => (
              <tr key={i}>
                <td>
                  <span className={`check ${c.ok ? "ok" : "fail"}`}>{c.ok ? <Icon.check /> : <Icon.x />}</span>
                </td>
                <td>
                  <div>{c.question}</div>
                  <div className="answer"><CitedText text={c.answer} /></div>
                  {c.problems.map((p) => (
                    <div key={p} className="problem">{p}</div>
                  ))}
                </td>
                <td><KindBadge kind={c.kind} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="section-head">
        <h2>Вычищенные секреты</h2>
      </div>
      <div className="card table-wrap" style={{ marginBottom: 28 }}>
        <table className="table">
          <thead>
            <tr>
              <th style={{ width: 36 }} />
              <th>Файл</th>
              <th>Что нашли</th>
            </tr>
          </thead>
          <tbody>
            {secrets?.length === 0 && (
              <tr><td colSpan={3} className="muted">Секретов в контексте не нашлось.</td></tr>
            )}
            {secrets?.map((s, i) => (
              <tr key={i}>
                <td><span className="check ok"><Icon.shield /></span></td>
                <td className="mono">{s.source}</td>
                <td>
                  {ruleText[s.rule] ?? s.rule} <span className="muted mono small">· {s.rule}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="note">
        <Icon.shield /> Сами секреты бэкенд не отдаёт никогда — только файл и правило, которое сработало.
      </div>
    </div>
  );
}
