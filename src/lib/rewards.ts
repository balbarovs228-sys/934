import type { AppState, RewardOffer } from "../types";

function isFriday(d = new Date()): boolean {
  return d.getDay() === 5;
}

export const LEVEL_PAYOUT = {
  1: 5_000,
  5: 10_000,
  10: 15_000,
} as const;

function rub(n: number) {
  return `${n.toLocaleString("ru-RU")} ₽`;
}

/** Rewards unlocked by current level: every 1, every 5, every 10. */
export function buildLevelRewards(level: number): RewardOffer[] {
  const offers: RewardOffer[] = [];
  const safe = Math.max(0, Math.floor(level));

  for (let n = 1; n <= safe; n++) {
    offers.push({
      id: `lvl-1-${n}`,
      title: `Ур. ${n} · ${rub(LEVEL_PAYOUT[1])} на себя`,
      detail: "Деньги за уровень. Можно потратить на себя.",
      source: "level",
      payoutRub: LEVEL_PAYOUT[1],
      reason: "Награда за каждый уровень",
    });

    if (n % 5 === 0) {
      offers.push({
        id: `lvl-5-${n}`,
        title: `Ур. ${n} · ${rub(LEVEL_PAYOUT[5])} на себя`,
        detail: "Деньги за каждые 5 уровней. Можно потратить на себя.",
        source: "level",
        payoutRub: LEVEL_PAYOUT[5],
        reason: "Награда за каждые 5 уровней",
      });
    }

    if (n % 10 === 0) {
      offers.push({
        id: `lvl-10-${n}`,
        title: `Ур. ${n} · ${rub(LEVEL_PAYOUT[10])} на себя`,
        detail: "Деньги за каждые 10 уровней. Можно потратить на себя.",
        source: "level",
        payoutRub: LEVEL_PAYOUT[10],
        reason: "Награда за каждые 10 уровней",
      });
    }
  }

  return offers;
}

export type LockedLevelReward = {
  atLevel: number;
  tier: 1 | 5 | 10;
  title: string;
  reason: string;
};

/** Next locked milestones so the player sees what is coming. */
export function nextLockedLevelRewards(level: number): LockedLevelReward[] {
  const safe = Math.max(0, Math.floor(level));
  const next1 = safe + 1;
  const next5 = Math.ceil((safe + 1) / 5) * 5;
  const next10 = Math.ceil((safe + 1) / 10) * 10;
  const locked: LockedLevelReward[] = [
    {
      atLevel: next1,
      tier: 1,
      title: `Ур. ${next1} · ${rub(LEVEL_PAYOUT[1])} на себя`,
      reason: "Откроется на следующем уровне",
    },
  ];

  if (next5 !== next1) {
    locked.push({
      atLevel: next5,
      tier: 5,
      title: `Ур. ${next5} · ${rub(LEVEL_PAYOUT[5])} на себя`,
      reason: "Откроется на уровне, кратном 5",
    });
  } else {
    locked.push({
      atLevel: next5,
      tier: 5,
      title: `Ур. ${next5} · ${rub(LEVEL_PAYOUT[5])} на себя`,
      reason: "Вместе со следующим уровнем",
    });
  }

  if (next10 !== next5 && next10 !== next1) {
    locked.push({
      atLevel: next10,
      tier: 10,
      title: `Ур. ${next10} · ${rub(LEVEL_PAYOUT[10])} на себя`,
      reason: "Откроется на уровне, кратном 10",
    });
  } else if (next10 === next5 || next10 === next1) {
    locked.push({
      atLevel: next10,
      tier: 10,
      title: `Ур. ${next10} · ${rub(LEVEL_PAYOUT[10])} на себя`,
      reason: "Вместе со следующим рубежом",
    });
  }

  return locked;
}

/** System forms reward choices from progress / mood proxies / goals */
export function buildSystemOffers(state: AppState): RewardOffer[] {
  const sleepRatio = state.organism.sleepHours / state.organism.sleepTarget;
  const offers: RewardOffer[] = [];

  offers.push({
    id: sleepRatio < 0.85 ? "sys-sleep" : "sys-play",
    title: sleepRatio < 0.85 ? "Ранний сон · без экрана" : "Дота · 60 минут",
    detail:
      sleepRatio < 0.85
        ? "Сон просел — система предлагает восстановление вместо жёсткого дофамина."
        : "Сон в норме. Можно забрать игровой слот.",
    source: "system",
    reason: `Сон ${state.organism.sleepHours}ч`,
  });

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

  return [...buildLevelRewards(state.level), ...offers];
}

export function xpFromDay(state: AppState): number {
  let xp = 10;
  if (state.organism.sleepHours >= 7) xp += 15;
  else if (state.organism.sleepHours >= 6) xp += 8;
  if (state.shift.today.assembled > 0) xp += 10;
  if (state.exercises.pushups >= 20) xp += 8;
  return xp;
}
