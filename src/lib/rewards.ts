import type { AppState, RewardOffer } from "../types";

function isFriday(d = new Date()): boolean {
  return d.getDay() === 5;
}

/** System forms reward choices from progress / mood proxies / goals */
export function buildSystemOffers(state: AppState): RewardOffer[] {
  const smoke = state.quests.find((q) => q.kind === "cigarettes");
  const sleepRatio = state.organism.sleepHours / state.organism.sleepTarget;
  const offers: RewardOffer[] = [];

  if (smoke && smoke.value <= smoke.targetMax) {
    offers.push({
      id: "sys-smoke-ok",
      title: sleepRatio < 0.85 ? "Ранний сон · без экрана" : "Дота · 60 минут",
      detail:
        sleepRatio < 0.85
          ? "Сон просел — система предлагает восстановление вместо жёсткого дофамина."
          : "Квест сигарет в лимите. Можно забрать игровой слот.",
      source: "quest",
      reason: `Сигареты ${smoke.value}/${smoke.targetMax} · сон ${state.organism.sleepHours}ч`,
    });
  } else if (smoke) {
    offers.push({
      id: "sys-smoke-fail",
      title: "Короткий reset · 15 минут тишины",
      detail: "Лимит сигарет пробит. Система даёт мягкий recovery, не наказание-стыд.",
      source: "quest",
      reason: `Сигареты ${smoke.value}/${smoke.targetMax} — выше цели`,
    });
  }

  if (state.exercises.pushups >= 30 || state.exercises.workoutsThisWeek >= 3) {
    offers.push({
      id: "sys-body",
      title: "Любимый напиток · без отчёта",
      detail: "Тело в плюсе — мелкий лут на настроение.",
      source: "system",
      costRub: 250,
      reason: "Прогресс упражнений",
    });
  }

  if (isFriday() && !state.fridayClaimedThisWeek) {
    offers.push({
      id: "sys-friday",
      title: "Пятничный бюджет · 5 000 ₽",
      detail: "Рабочая неделя закончилась. Потрать на себя и не жалей.",
      source: "friday",
      costRub: state.fridayBudgetRub,
      reason: "Ритуал пятницы",
    });
  }

  // Always keep at least one calm option
  if (offers.length === 0) {
    offers.push({
      id: "sys-default",
      title: "Музыка / подкаст · 30 минут",
      detail: "Базовый выбор системы, пока крупных триггеров нет.",
      source: "system",
      reason: "Нейтральный день",
    });
  }

  return offers;
}

export function xpFromDay(state: AppState): number {
  let xp = 10;
  if (state.organism.sleepHours >= 7) xp += 15;
  else if (state.organism.sleepHours >= 6) xp += 8;
  if (state.shift.today.assembled > 0) xp += 10;
  const smoke = state.quests.find((q) => q.kind === "cigarettes");
  if (smoke && smoke.value <= smoke.targetMax) xp += 12;
  if (state.exercises.pushups >= 20) xp += 8;
  return xp;
}
