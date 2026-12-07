import { useState } from "react";
import { useLifeOs } from "../store";
import { daysUntil } from "../lib/dates";
import { bossHpPercent, damagePercent, evaluateItemRewards } from "../lib/rules";

export function LifeView() {
  const campaign = useLifeOs((s) => s.campaign);
  const strategyNotes = useLifeOs((s) => s.strategyNotes);
  const rewards = useLifeOs((s) => s.rewards);
  const purchasedItemIds = useLifeOs((s) => s.purchasedItemIds);
  const addFund = useLifeOs((s) => s.addFund);
  const buyItem = useLifeOs((s) => s.buyItem);
  const logTodayHit = useLifeOs((s) => s.logTodayHit);
  const todayPushups = useLifeOs((s) => {
    const keys = Object.keys(s.days).sort();
    return s.days[keys[keys.length - 1]]?.pushups ?? 0;
  });
  const todayPages = useLifeOs((s) => {
    const keys = Object.keys(s.days).sort();
    return s.days[keys[keys.length - 1]]?.pagesRead ?? 0;
  });

  const [amount, setAmount] = useState(1500);
  const [flash, setFlash] = useState<string | null>(null);

  const dmg = damagePercent(campaign.currentRub, campaign.targetRub);
  const hp = bossHpPercent(campaign.currentRub, campaign.targetRub);
  const left = daysUntil(campaign.deadline);
  const weeklyNeed = Math.ceil(
    Math.max(0, campaign.targetRub - campaign.currentRub) / Math.max(1, left / 7),
  );
  const itemUnlocked = evaluateItemRewards(campaign.currentRub, rewards);

  return (
    <div className="grid-main">
      <section className="panel">
        <div className="section-label">Блок 03 · жизнь</div>
        <h2>Босс: {campaign.title}</h2>
        <p className="sub">
          Стратегия до августа. Деньги в фонд = прямой урон. Осталось {left} дн.
        </p>

        <div className="hp">
          <div className="hp-top">
            <span>
              {campaign.currentRub.toLocaleString("ru-RU")} /{" "}
              {campaign.targetRub.toLocaleString("ru-RU")} ₽
            </span>
            <strong>
              {dmg}% · HP {hp}%
            </strong>
          </div>
          <div className="hp-track">
            <div className="hp-fill" style={{ width: `${hp}%` }} />
          </div>
        </div>

        <div className="stats" style={{ marginTop: 14 }}>
          <div className="stat">
            <div className="k">Дедлайн</div>
            <div className="v">август</div>
            <div className="h">{campaign.deadline}</div>
          </div>
          <div className="stat">
            <div className="k">Темп</div>
            <div className="v">~{weeklyNeed.toLocaleString("ru-RU")} ₽</div>
            <div className="h">в неделю</div>
          </div>
          <div className="stat">
            <div className="k">До цели</div>
            <div className="v">
              {Math.max(0, campaign.targetRub - campaign.currentRub).toLocaleString(
                "ru-RU",
              )}{" "}
              ₽
            </div>
            <div className="h">остаток</div>
          </div>
        </div>

        <div className="fields" style={{ marginTop: 16 }}>
          <div className="field">
            <label>Перевод в фонд, ₽</label>
            <input
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value) || 0)}
            />
          </div>
        </div>
        <div className="btn-row">
          <button
            className="btn primary"
            onClick={() => {
              addFund(amount);
              setFlash(`Урон боссу: −${amount.toLocaleString("ru-RU")} ₽ в фонд`);
            }}
          >
            Нанести урон фондом
          </button>
        </div>
        {flash && <div className="flash">{flash}</div>}
      </section>

      <div className="split">
        <section className="panel">
          <div className="section-label">Стратегия</div>
          <h2>Длинная форма</h2>
          <div className="note-list" style={{ marginTop: 12 }}>
            {strategyNotes.map((n) => (
              <div className="note" key={n}>
                {n}
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="section-label">Жизненные удары сегодня</div>
          <div className="fields">
            <div className="field">
              <label>Отжимания</label>
              <input
                type="number"
                min={0}
                value={todayPushups}
                onChange={(e) =>
                  logTodayHit("pushups", Number(e.target.value) || 0)
                }
              />
            </div>
            <div className="field">
              <label>Страницы</label>
              <input
                type="number"
                min={0}
                value={todayPages}
                onChange={(e) =>
                  logTodayHit("pagesRead", Number(e.target.value) || 0)
                }
              />
            </div>
          </div>

          <div className="section-label" style={{ marginTop: 18 }}>
            Item unlocks
          </div>
          <div className="reward-list">
            {rewards
              .filter((r) => r.kind === "item")
              .map((r) => {
                const open = itemUnlocked.includes(r.id);
                const bought = purchasedItemIds.includes(r.id);
                return (
                  <div
                    key={r.id}
                    className={`reward ${open || bought ? "unlocked" : "locked"}`}
                  >
                    <div className="title">{r.title}</div>
                    <div className="detail">{r.detail}</div>
                    <div className="btn-row">
                      <button
                        className="btn ghost"
                        disabled={!open || bought}
                        onClick={() => {
                          const res = buyItem(r.id);
                          setFlash(res.message);
                        }}
                      >
                        {bought ? "В инвентаре" : open ? "Unlock" : "Ещё рано"}
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      </div>
    </div>
  );
}
