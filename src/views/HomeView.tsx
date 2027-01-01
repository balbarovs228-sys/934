import { useState } from "react";
import { useLifeOs } from "../store";
import { HEALTH_SHORTCUT_URL } from "../lib/healthImport";
import { APP_TZ } from "../lib/dates";

export function HomeView() {
  const organism = useLifeOs((s) => s.organism);
  const steps = useLifeOs((s) => s.exercises.steps);
  const claimXp = useLifeOs((s) => s.claimXp);
  const sampleData = useLifeOs((s) => s.sampleData);
  const uiMode = useLifeOs((s) => s.uiMode);
  const applyHealthImport = useLifeOs((s) => s.applyHealthImport);
  const [flash, setFlash] = useState<string | null>(null);
  const [sleepDraft, setSleepDraft] = useState("");
  const [stepsDraft, setStepsDraft] = useState("");

  const sleepPct = Math.min(
    100,
    Math.round((organism.sleepHours / organism.sleepTarget) * 100),
  );
  const healthAt = organism.healthSyncedAt
    ? new Date(organism.healthSyncedAt).toLocaleString("ru-RU", {
        timeZone: APP_TZ,
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div className="split">
      {sampleData && !organism.healthSyncedAt && (
        <div className="banner">
          Сон и шаги ждут ярлык из Apple Здоровья. Баланс и уровень — твои.
          Время: Asia/Chita.
        </div>
      )}

      <section className={`panel ${uiMode === "focus-sleep" ? "play" : ""}`}>
        <div className="section-label">01 · аналитика организма</div>
        <h2>Лёгкие цифры</h2>
        <p className="sub">
          Часы → Mi Fitness → Apple Здоровье → ярлык Команд → Life OS.
          {healthAt ? ` Последний импорт: ${healthAt}.` : ""}
        </p>
        {organism.healthImportNote && (
          <div className="banner">{organism.healthImportNote}</div>
        )}

        <div className="compact-stats">
          <div className="compact">
            <div className="k">Сон</div>
            <div className="v">
              {organism.sleepHours}
              <span style={{ fontSize: "0.9rem", color: "var(--muted)" }}>
                {" "}
                / {organism.sleepTarget}ч
              </span>
            </div>
            <div className="bar">
              <i style={{ width: `${sleepPct}%` }} />
            </div>
            <div className="h">{sleepPct}% до цели 8 часов</div>
          </div>

          <div className="compact">
            <div className="k">Шаги</div>
            <div className="v">{steps.toLocaleString("ru-RU")}</div>
            <div className="h">из Apple Здоровья</div>
          </div>

          <div className="compact">
            <div className="k">Баланс</div>
            <div className="v">
              {organism.balanceRub.toLocaleString("ru-RU")}
              <span style={{ fontSize: "0.85rem" }}> ₽</span>
            </div>
            <div className="h">финансы · кратко</div>
          </div>

          <div className="compact">
            <div className="k">Работа</div>
            <div className="v">{organism.workSummary.assembled}</div>
            <div className="h">
              из {organism.workSummary.orders} заказов ·{" "}
              {(organism.workSummary.revenue / 1000).toFixed(0)}к ₽
            </div>
          </div>
        </div>

        <div className="btn-row">
          <button
            className="btn primary"
            disabled={organism.xpClaimed}
            onClick={() => {
              const res = claimXp();
              setFlash(res.message);
            }}
          >
            {organism.xpClaimed ? "XP уже забран" : "Claim XP"}
          </button>
        </div>
        {flash && <div className="flash">{flash}</div>}
      </section>

      <section className="panel">
        <div className="section-label">Часы · Apple Здоровье</div>
        <h2>Импорт сна и шагов</h2>
        <p className="sub">
          Сайт сам Здоровье не читает. Ярлык на iPhone открывает Life OS уже с
          цифрами.
        </p>
        <ol className="setup-steps">
          <li>
            Mi Fitness → профиль → Apple Здоровье → включи сон и шаги. Потом
            открой Mi Fitness и дождись синхронизации.
          </li>
          <li>
            Здоровье → фото профиля → Конфиденциальность → Приложения → Команды.
            Разреши чтение шагов и сна.
          </li>
          <li>
            Шаги: «Найти данные Здоровья», тип Шаги, дата начала — сегодня.
            Добавь фильтр «Источник» = Mi Fitness. Без этого ярлык сложит шаги
            телефона и часов, и число станет больше, чем на часах.
          </li>
          <li>
            После шагов: «Вычислить статистику» → Сумма. Это число STEPS.
          </li>
          <li>
            Сон: «Найти данные Здоровья», тип Анализ сна, дата начала — за
            последние 2 дня. Потом «Получить сведения» → Длительность, затем
            «Вычислить статистику» → Сумма, затем разделить на 3600. Это число
            SLEEP_HOURS, например 7.5.
          </li>
          <li>
            Собери адрес в действии «Текст», затем «Открыть URL»:
            <br />
            <code>{HEALTH_SHORTCUT_URL}</code>
            <br />
            SLEEP_HOURS и STEPS — синие переменные с результатами выше. Если сон
            пустой, Life OS запишет только шаги.
          </li>
          <li>
            Сверь шаги с приложением Здоровье за сегодня, не только с циферблатом
            часов. Запускай ярлык после синхронизации Mi Fitness.
          </li>
        </ol>

        <div className="fields" style={{ marginTop: 12 }}>
          <div className="field">
            <label>Сон, часы</label>
            <input
              inputMode="decimal"
              value={sleepDraft}
              onChange={(e) => setSleepDraft(e.target.value)}
              placeholder="7.5"
            />
          </div>
          <div className="field">
            <label>Шаги</label>
            <input
              inputMode="numeric"
              value={stepsDraft}
              onChange={(e) => setStepsDraft(e.target.value)}
              placeholder="8000"
            />
          </div>
        </div>
        <div className="btn-row">
          <button
            className="btn secondary"
            type="button"
            onClick={() => {
              const sleepHours = sleepDraft.trim()
                ? Number(sleepDraft.replace(",", "."))
                : undefined;
              const stepCount = stepsDraft.trim()
                ? Number(stepsDraft.replace(/\s/g, ""))
                : undefined;
              setFlash(
                applyHealthImport({
                  sleepHours:
                    sleepHours != null && Number.isFinite(sleepHours)
                      ? sleepHours
                      : undefined,
                  steps:
                    stepCount != null && Number.isFinite(stepCount)
                      ? stepCount
                      : undefined,
                }),
              );
            }}
          >
            Записать сон и шаги
          </button>
        </div>
      </section>
    </div>
  );
}
