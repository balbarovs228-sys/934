import { useState } from "react";
import { useLifeOs } from "../store";

export function HomeView() {
  const organism = useLifeOs((s) => s.organism);
  const claimXp = useLifeOs((s) => s.claimXp);
  const sampleData = useLifeOs((s) => s.sampleData);
  const uiMode = useLifeOs((s) => s.uiMode);
  const [flash, setFlash] = useState<string | null>(null);

  const sleepPct = Math.min(
    100,
    Math.round((organism.sleepHours / organism.sleepTarget) * 100),
  );

  return (
    <div className="split">
      {sampleData && (
        <div className="banner">
          Блок 1: сжатая информация. Сон — с часов, работа — с сайта смены.
          Сейчас sample data. Без HP и боссов — только claim XP.
        </div>
      )}

      <section className={`panel ${uiMode === "focus-sleep" ? "play" : ""}`}>
        <div className="section-label">01 · аналитика организма</div>
        <h2>Лёгкие цифры</h2>
        <p className="sub">
          Минимум нагрузки для мозга. Интеграции: часы + сайт.
        </p>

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
    </div>
  );
}
