import { useEffect, useRef, useState } from "react";
import { useLifeOs } from "../store";
import {
  DEFAULT_JARVIS_LLM,
  loadJarvisLlmConfig,
  saveJarvisLlmConfig,
  type JarvisLlmConfig,
} from "../lib/jarvisLlm";
import {
  DEFAULT_TELEGRAM,
  loadTelegramConfig,
  saveTelegramConfig,
  testTelegram,
  type TelegramConfig,
} from "../lib/telegram";
import { ensureNotifyPermission } from "../lib/notify";
import { formatWhenChita } from "../lib/jarvis";
import { APP_TZ } from "../lib/dates";

export function JarvisView() {
  const jarvisLog = useLifeOs((s) => s.jarvisLog);
  const askJarvis = useLifeOs((s) => s.askJarvis);
  const bootstrapJarvis = useLifeOs((s) => s.bootstrapJarvis);
  const thinking = useLifeOs((s) => s.jarvisThinking);
  const uiMode = useLifeOs((s) => s.uiMode);
  const memory = useLifeOs((s) => s.memory ?? []);
  const reminders = useLifeOs((s) => s.reminders ?? []);
  const forgetMemory = useLifeOs((s) => s.forgetMemory);
  const cancelReminder = useLifeOs((s) => s.cancelReminder);

  const [text, setText] = useState("");
  const [panel, setPanel] = useState<"none" | "llm" | "tg" | "mem">("none");
  const [llm, setLlm] = useState<JarvisLlmConfig>(DEFAULT_JARVIS_LLM);
  const [tg, setTg] = useState<TelegramConfig>(DEFAULT_TELEGRAM);
  const [tgMsg, setTgMsg] = useState("");
  const [llmSaved, setLlmSaved] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bootstrapJarvis();
    setLlm(loadJarvisLlmConfig());
    setTg(loadTelegramConfig());
  }, [bootstrapJarvis]);

  useEffect(() => {
    const el = logRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [jarvisLog, thinking]);

  const send = async (value: string) => {
    const v = value.trim();
    if (!v || thinking) return;
    setText("");
    await askJarvis(v);
  };

  const activeReminders = reminders.filter((r) => !r.done);

  return (
    <div className="split">
      <section className="panel">
        <div className="section-label">Jarvis · агент в приложении</div>
        <h2>Живёт в Life OS</h2>
        <p className="sub">
          Режим UI: <strong>{uiMode}</strong>
          {llm.enabled && llm.apiKey ? " · LLM on" : " · локальный мозг"}
          {tg.enabled ? " · Telegram on" : ""}
          . Память, напоминания, смена экранов.
        </p>

        <div className="jarvis-log" ref={logRef}>
          {jarvisLog.map((m, i) => (
            <div key={`${m.at}-${i}`} className={`bubble ${m.role}`}>
              <div className="who">{m.role === "jarvis" ? "Jarvis" : "You"}</div>
              <div style={{ whiteSpace: "pre-wrap" }}>{m.text}</div>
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
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="запомни… / напомни через 10 мин… / бриф"
            disabled={thinking}
            enterKeyHint="send"
            autoComplete="off"
            autoCorrect="on"
            onFocus={() => {
              window.setTimeout(() => {
                inputRef.current?.scrollIntoView({
                  block: "nearest",
                  behavior: "smooth",
                });
              }, 250);
            }}
          />
          <button className="btn primary" type="submit" disabled={thinking}>
            Send
          </button>
        </form>

        <div className="btn-row">
          {[
            "Бриф",
            "Память",
            "Напоминания",
            "Сон",
            "Работа",
            "Жизнь",
            "Награда",
            "Финансы",
            "Синк",
            "Расход",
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
            onClick={() => setPanel((p) => (p === "llm" ? "none" : "llm"))}
          >
            {panel === "llm" ? "Скрыть LLM" : "LLM настройка"}
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => setPanel((p) => (p === "tg" ? "none" : "tg"))}
          >
            {panel === "tg" ? "Скрыть TG" : "Telegram"}
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => setPanel((p) => (p === "mem" ? "none" : "mem"))}
          >
            {panel === "mem" ? "Скрыть списки" : "Память / напоминания"}
          </button>
        </div>
      </section>

      {panel === "llm" && (
        <section className="panel">
          <div className="section-label">LLM · пошагово</div>
          <h2>Свободный диалог</h2>
          <ol className="setup-steps">
            <li>
              Открой{" "}
              <a
                href="https://openrouter.ai/keys"
                target="_blank"
                rel="noreferrer"
              >
                openrouter.ai/keys
              </a>{" "}
              → Create API Key.
            </li>
            <li>Скопируй ключ (начинается с sk-or-…).</li>
            <li>Вставь ниже, включи LLM, нажми «Сохранить и проверить».</li>
            <li>
              Модель по умолчанию: <code>openai/gpt-4o-mini</code> (дешёвая).
              Можно сменить на любую OpenRouter.
            </li>
            <li>
              Ключ хранится только в этом браузере (localStorage), на GitHub не
              уходит.
            </li>
          </ol>
          <p className="sub" style={{ marginTop: 8 }}>
            Groq: Base URL <code>https://api.groq.com/openai/v1</code>, модель{" "}
            <code>openai/gpt-oss-20b</code>. OpenAI: Base URL{" "}
            <code>https://api.openai.com/v1</code>, модель{" "}
            <code>gpt-4o-mini</code>.
          </p>
          <label
            style={{
              display: "flex",
              gap: 8,
              alignItems: "center",
              margin: "12px 0",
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
                placeholder="sk-or-…"
                autoComplete="off"
              />
            </div>
            <div className="field" style={{ gridColumn: "1 / -1" }}>
              <label>Model</label>
              <input
                value={llm.model}
                onChange={(e) => setLlm({ ...llm, model: e.target.value })}
                placeholder="openai/gpt-oss-20b"
              />
            </div>
          </div>
          <div className="btn-row">
            <button
              className="btn primary"
              type="button"
              onClick={() => {
                saveJarvisLlmConfig(llm);
                setLlmSaved(true);
                void send("Привет, Jarvis");
              }}
            >
              Сохранить и проверить
            </button>
          </div>
          {llmSaved && (
            <p className="sub" style={{ marginTop: 8 }}>
              Сохранено. Если LLM on — ответ придёт от модели; иначе локальный
              мозг.
            </p>
          )}
        </section>
      )}

      {panel === "tg" && (
        <section className="panel">
          <div className="section-label">Telegram · критичные алерты</div>
          <h2>Уведомления в бот</h2>
          <ol className="setup-steps">
            <li>
              В Telegram найди <code>@BotFather</code> → /newbot → получи{" "}
              <strong>token</strong>.
            </li>
            <li>
              Напиши своему боту любое сообщение (иначе chat id не появится).
            </li>
            <li>
              Chat id: через <code>@userinfobot</code> или открой в браузере{" "}
              <code>
                https://api.telegram.org/bot&lt;TOKEN&gt;/getUpdates
              </code>{" "}
              → поле <code>chat.id</code>.
            </li>
            <li>Вставь token + chat id ниже → Тест.</li>
            <li>
              Разреши уведомления браузера — они срабатывают, пока вкладка Life
              OS открыта ({APP_TZ}).
            </li>
          </ol>
          <label
            style={{
              display: "flex",
              gap: 8,
              alignItems: "center",
              margin: "12px 0",
              color: "var(--muted)",
            }}
          >
            <input
              type="checkbox"
              checked={tg.enabled}
              onChange={(e) => setTg({ ...tg, enabled: e.target.checked })}
            />
            Включить Telegram
          </label>
          <div className="fields">
            <div className="field" style={{ gridColumn: "1 / -1" }}>
              <label>Bot token</label>
              <input
                type="password"
                value={tg.botToken}
                onChange={(e) => setTg({ ...tg, botToken: e.target.value })}
                placeholder="123456:ABC…"
                autoComplete="off"
              />
            </div>
            <div className="field" style={{ gridColumn: "1 / -1" }}>
              <label>Chat id</label>
              <input
                value={tg.chatId}
                onChange={(e) => setTg({ ...tg, chatId: e.target.value })}
                placeholder="123456789"
              />
            </div>
          </div>
          <div className="btn-row">
            <button
              className="btn primary"
              type="button"
              onClick={async () => {
                saveTelegramConfig(tg);
                await ensureNotifyPermission();
                setTgMsg(await testTelegram(tg));
              }}
            >
              Сохранить и тест
            </button>
            <button
              className="btn secondary"
              type="button"
              onClick={() => void ensureNotifyPermission()}
            >
              Разрешить уведомления браузера
            </button>
          </div>
          {tgMsg && (
            <p className="sub" style={{ marginTop: 8 }}>
              {tgMsg}
            </p>
          )}
        </section>
      )}

      {panel === "mem" && (
        <section className="panel">
          <div className="section-label">Память и напоминания</div>
          <h2>Что Jarvis держит</h2>
          <p className="sub">
            Примеры: «запомни: зарплата 15-го», «напомни через 10 минут
            проверить сборку», «напомни завтра в 9:00 зарядка», «напомни каждый
            день в 22:00 лечь спать».
          </p>

          <h3 className="mem-h">Память ({memory.length})</h3>
          {memory.length === 0 ? (
            <p className="sub">Пусто</p>
          ) : (
            <ul className="mem-list">
              {memory.map((f) => (
                <li key={f.id}>
                  <span>{f.text}</span>
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => forgetMemory(f.id)}
                  >
                    Забыть
                  </button>
                </li>
              ))}
            </ul>
          )}

          <h3 className="mem-h">Напоминания ({activeReminders.length})</h3>
          {activeReminders.length === 0 ? (
            <p className="sub">Нет активных</p>
          ) : (
            <ul className="mem-list">
              {activeReminders.map((r) => (
                <li key={r.id}>
                  <span>
                    <strong>{formatWhenChita(r.at)}</strong>
                    {r.recurringDaily ? " · ежедневно" : ""} — {r.text}
                  </span>
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => cancelReminder(r.id)}
                  >
                    Отмена
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
