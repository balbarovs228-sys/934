import { useEffect, useState } from "react";
import { useLifeOs } from "../store";
import {
  DEFAULT_JARVIS_LLM,
  loadJarvisLlmConfig,
  saveJarvisLlmConfig,
  type JarvisLlmConfig,
} from "../lib/jarvisLlm";

export function JarvisView() {
  const jarvisLog = useLifeOs((s) => s.jarvisLog);
  const askJarvis = useLifeOs((s) => s.askJarvis);
  const bootstrapJarvis = useLifeOs((s) => s.bootstrapJarvis);
  const thinking = useLifeOs((s) => s.jarvisThinking);
  const uiMode = useLifeOs((s) => s.uiMode);
  const [text, setText] = useState("");
  const [showLlm, setShowLlm] = useState(false);
  const [llm, setLlm] = useState<JarvisLlmConfig>(DEFAULT_JARVIS_LLM);

  useEffect(() => {
    bootstrapJarvis();
    setLlm(loadJarvisLlmConfig());
  }, [bootstrapJarvis]);

  const send = async (value: string) => {
    const v = value.trim();
    if (!v || thinking) return;
    setText("");
    await askJarvis(v);
  };

  return (
    <div className="split">
      <section className="panel">
        <div className="section-label">Jarvis · агент в приложении</div>
        <h2>Живёт в Life OS</h2>
        <p className="sub">
          Режим UI: <strong>{uiMode}</strong>
          {llm.enabled && llm.apiKey ? " · LLM on" : " · локальный мозг"}
          . Меняет экраны, может открыть расход и запустить синк смены.
        </p>

        <div className="jarvis-log">
          {jarvisLog.map((m, i) => (
            <div key={`${m.at}-${i}`} className={`bubble ${m.role}`}>
              <div className="who">{m.role === "jarvis" ? "Jarvis" : "You"}</div>
              <div>{m.text}</div>
            </div>
          ))}
          {thinking && (
            <div className="bubble jarvis">
              <div className="who">Jarvis</div>
              <div>Думаю…</div>
            </div>
          )}
        </div>

        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault();
            void send(text);
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Скажи Jarvis…"
            disabled={thinking}
          />
          <button className="btn primary" type="submit" disabled={thinking}>
            Send
          </button>
        </form>

        <div className="btn-row">
          {[
            "Бриф",
            "Сон",
            "Работа",
            "Жизнь",
            "Награда",
            "Финансы",
            "Синк",
            "Расход",
            "Сброс",
          ].map((q) => (
            <button
              key={q}
              type="button"
              className="btn secondary"
              disabled={thinking}
              onClick={() => void send(q)}
            >
              {q}
            </button>
          ))}
          <button
            type="button"
            className="btn ghost"
            onClick={() => setShowLlm((v) => !v)}
          >
            {showLlm ? "Скрыть LLM" : "LLM настройки"}
          </button>
        </div>
      </section>

      {showLlm && (
        <section className="panel">
          <div className="section-label">LLM · опционально</div>
          <h2>Свободный диалог</h2>
          <p className="sub">
            OpenAI-compatible API (OpenRouter / OpenAI). Ключ только в этом
            браузере, на GitHub не уходит.
          </p>
          <label
            style={{
              display: "flex",
              gap: 8,
              alignItems: "center",
              marginBottom: 12,
              color: "var(--muted)",
            }}
          >
            <input
              type="checkbox"
              checked={llm.enabled}
              onChange={(e) => setLlm({ ...llm, enabled: e.target.checked })}
            />
            Включить LLM
          </label>
          <div className="fields">
            <div className="field" style={{ gridColumn: "1 / -1" }}>
              <label>Base URL</label>
              <input
                value={llm.baseUrl}
                onChange={(e) => setLlm({ ...llm, baseUrl: e.target.value })}
                placeholder="https://openrouter.ai/api/v1"
              />
            </div>
            <div className="field" style={{ gridColumn: "1 / -1" }}>
              <label>API key</label>
              <input
                type="password"
                value={llm.apiKey}
                onChange={(e) => setLlm({ ...llm, apiKey: e.target.value })}
                placeholder="sk-…"
                autoComplete="off"
              />
            </div>
            <div className="field" style={{ gridColumn: "1 / -1" }}>
              <label>Model</label>
              <input
                value={llm.model}
                onChange={(e) => setLlm({ ...llm, model: e.target.value })}
                placeholder="openai/gpt-4o-mini"
              />
            </div>
          </div>
          <div className="btn-row">
            <button
              className="btn primary"
              type="button"
              onClick={() => {
                saveJarvisLlmConfig(llm);
                void send("Привет, Jarvis");
              }}
            >
              Сохранить и проверить
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
