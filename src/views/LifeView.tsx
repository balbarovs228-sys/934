import { useState } from "react";
import { useLifeOs } from "../store";
import { nextLockedLevelRewards } from "../lib/rewards";

export function LifeView() {
  const expenses = useLifeOs((s) => s.expenses);
  const incomes = useLifeOs((s) => s.incomes ?? []);
  const planned = useLifeOs((s) => s.plannedExpenses);
  const balance = useLifeOs((s) => s.organism.balanceRub);
  const quests = useLifeOs((s) => s.quests);
  const exercises = useLifeOs((s) => s.exercises);
  const recipes = useLifeOs((s) => s.recipes);
  const claimed = useLifeOs((s) => s.claimedRewardIds);
  const offers = useLifeOs((s) => s.rewardOffers);
  const bumpCigarettes = useLifeOs((s) => s.bumpCigarettes);
  const setExercise = useLifeOs((s) => s.setExercise);
  const openExpenseSheet = useLifeOs((s) => s.openExpenseSheet);
  const openIncomeSheet = useLifeOs((s) => s.openIncomeSheet);
  const incomeSum = incomes.reduce((s, i) => s + i.amount, 0);
  const expenseSum = expenses.reduce((s, e) => s + e.amount, 0);
  const claimReward = useLifeOs((s) => s.claimReward);
  const uiMode = useLifeOs((s) => s.uiMode);
  const level = useLifeOs((s) => s.level);

  const [flash, setFlash] = useState<string | null>(null);

  const smoke = quests.find((q) => q.kind === "cigarettes");
  const showFinance =
    uiMode === "default" || uiMode === "focus-finance" || uiMode === "focus-life";
  const showReward =
    uiMode === "default" || uiMode === "focus-reward" || uiMode === "focus-life";
  const levelOffers = offers.filter((o) => o.source === "level");
  const dayOffers = offers.filter((o) => o.source !== "level");
  const pendingLevel = levelOffers.filter((o) => !claimed.includes(o.id));
  const takenLevel = levelOffers.length - pendingLevel.length;
  const lockedLevel = nextLockedLevelRewards(level);

  return (
    <div className="split">
      <div className="banner">
        Игровой блок: HP квестов, награды, кошелёк. Быстрый расход — как
        уведомление на телефоне.
      </div>

      {smoke && (
        <section className="panel play">
          <div className="section-label">Квест · зависимость</div>
          <h2>{smoke.title}</h2>
          <p className="sub">{smoke.goal}</p>
          <div className="hp-wrap">
            <div className="hp-top">
              <span>HP квеста</span>
              <strong>
                {smoke.hp} / {smoke.hpMax}
              </strong>
            </div>
            <div className="hp-track">
              <div
                className="hp-fill"
                style={{ width: `${(smoke.hp / smoke.hpMax) * 100}%` }}
              />
            </div>
          </div>
          <div className="counter">
            <button
              className="btn secondary"
              onClick={() => bumpCigarettes(-1)}
            >
              −
            </button>
            <div className="n">{smoke.value}</div>
            <button
              className="btn danger-soft"
              onClick={() => bumpCigarettes(1)}
            >
              +
            </button>
            <span className="sub" style={{ margin: 0 }}>
              сигарет сегодня · лимит {smoke.targetMax}
            </span>
          </div>
        </section>
      )}

      {showReward && (
        <>
          <section className="panel play">
            <div className="section-label">Награды · уровень {level}</div>
            <h2>Лут за уровень</h2>
            <p className="sub">
              За каждый уровень, за каждые 5 и за каждые 10. Уже открытые можно
              забрать сейчас.
            </p>
            <div className="list">
              {pendingLevel.length === 0 && (
                <p className="sub">
                  {level < 1
                    ? "Первая награда откроется на 1 уровне."
                    : "Все открытые награды за уровень уже забраны."}
                </p>
              )}
              {pendingLevel.map((o) => (
                <div className="reward-card" key={o.id}>
                  <div style={{ fontWeight: 700 }}>{o.title}</div>
                  <div className="sub" style={{ marginBottom: 0 }}>
                    {o.detail}
                  </div>
                  <div className="reason">{o.reason}</div>
                  <div className="btn-row">
                    <button
                      className="btn play"
                      onClick={() => setFlash(claimReward(o.id).message)}
                    >
                      Забрать
                    </button>
                  </div>
                </div>
              ))}
              {lockedLevel.map((o) => (
                <div className="reward-card locked" key={`lock-${o.tier}-${o.atLevel}`}>
                  <div style={{ fontWeight: 700 }}>{o.title}</div>
                  <div className="reason">{o.reason}</div>
                  <div className="btn-row">
                    <button className="btn secondary" disabled>
                      Закрыто · ур. {o.atLevel}
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {takenLevel > 0 && (
              <p className="sub" style={{ marginTop: 10 }}>
                Уже забрано наград за уровень: {takenLevel}
              </p>
            )}
            {flash && <div className="flash">{flash}</div>}
          </section>

          <section className="panel play">
            <div className="section-label">Награды · формирует система</div>
            <h2>Выбери лут</h2>
            <p className="sub">
              Варианты из прогресса, цели и состояния. Пятница — отдельный бюджет
              5 000 ₽.
            </p>
            <div className="list">
              {dayOffers.map((o) => {
                const taken = claimed.includes(o.id);
                return (
                  <div className="reward-card" key={o.id}>
                    <div style={{ fontWeight: 700 }}>{o.title}</div>
                    <div className="sub" style={{ marginBottom: 0 }}>
                      {o.detail}
                    </div>
                    <div className="reason">{o.reason}</div>
                    <div className="btn-row">
                      <button
                        className="btn play"
                        disabled={taken}
                        onClick={() => setFlash(claimReward(o.id).message)}
                      >
                        {taken ? "Забрано" : "Забрать"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {showFinance && (
        <div className="grid-2">
          <section className="panel play">
            <div className="section-label">Финансы</div>
            <h2>Кошелёк</h2>
            <p className="sub">
              Баланс {balance.toLocaleString("ru-RU")} ₽ · приход{" "}
              {incomeSum.toLocaleString("ru-RU")} · расход{" "}
              {expenseSum.toLocaleString("ru-RU")}
            </p>
            <div className="btn-row">
              <button className="btn play" onClick={openIncomeSheet}>
                + приход (ЗП)
              </button>
              <button className="btn secondary" onClick={openExpenseSheet}>
                + расход
              </button>
            </div>
            <div className="section-label" style={{ marginTop: 16 }}>
              Приходы
            </div>
            <div className="list">
              {incomes.length === 0 && (
                <p className="sub">Пока пусто — добавь ЗП или подработку.</p>
              )}
              {incomes.slice(0, 6).map((e) => (
                <div className="row-card" key={e.id}>
                  <div>
                    <div>{e.title}</div>
                    <div className="sub" style={{ margin: 0 }}>
                      {e.category}
                    </div>
                  </div>
                  <strong style={{ color: "var(--accent)" }}>
                    +{e.amount.toLocaleString("ru-RU")} ₽
                  </strong>
                </div>
              ))}
            </div>
            <div className="section-label" style={{ marginTop: 16 }}>
              Траты
            </div>
            <div className="list">
              {expenses.slice(0, 6).map((e) => (
                <div className="row-card" key={e.id}>
                  <div>
                    <div>{e.title}</div>
                    <div className="sub" style={{ margin: 0 }}>
                      {e.category}
                    </div>
                  </div>
                  <strong>−{e.amount.toLocaleString("ru-RU")} ₽</strong>
                </div>
              ))}
            </div>
            <div className="section-label" style={{ marginTop: 16 }}>
              Планируемые расходы
            </div>
            <div className="list">
              {planned.map((e) => (
                <div className="row-card" key={e.id}>
                  <div>{e.title}</div>
                  <strong>{e.amount.toLocaleString("ru-RU")} ₽</strong>
                </div>
              ))}
            </div>
          </section>

          <div className="split">
            <section className="panel play">
              <div className="section-label">Спорт</div>
              <h2>Прогресс тела</h2>
              <div className="fields" style={{ marginTop: 8 }}>
                <div className="field">
                  <label>Отжимания</label>
                  <input
                    type="number"
                    value={exercises.pushups}
                    onChange={(e) =>
                      setExercise("pushups", Number(e.target.value) || 0)
                    }
                  />
                </div>
                <div className="field">
                  <label>Шаги</label>
                  <input
                    type="number"
                    value={exercises.steps}
                    onChange={(e) =>
                      setExercise("steps", Number(e.target.value) || 0)
                    }
                  />
                </div>
                <div className="field">
                  <label>Тренировки / нед</label>
                  <input
                    type="number"
                    value={exercises.workoutsThisWeek}
                    onChange={(e) =>
                      setExercise(
                        "workoutsThisWeek",
                        Number(e.target.value) || 0,
                      )
                    }
                  />
                </div>
              </div>
            </section>

            <section className="panel play">
              <div className="section-label">Рецепты</div>
              <h2>Блюда</h2>
              <div className="list" style={{ marginTop: 8 }}>
                {recipes.map((r) => (
                  <div className="row-card" key={r.id} style={{ display: "block" }}>
                    <div style={{ fontWeight: 700 }}>
                      {r.title} · {r.minutes} мин
                    </div>
                    <div className="sub" style={{ marginBottom: 0 }}>
                      {r.ingredients.join(", ")}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
