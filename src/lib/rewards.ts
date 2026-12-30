import type { AppState, RewardOffer } from "../types";

function isFriday(d = new Date()): boolean {
  return d.getDay() === 5;
}

const EVERY_LEVEL: { title: string; detail: string }[] = [
  {
    title: "Любимый напиток",
    detail: "Маленький лут за уровень. Без отчёта и без чувства вины.",
  },
  {
    title: "Игра · 30 минут",
    detail: "Короткий игровой слот. Уровень закрыт — можно забрать.",
  },
  {
    title: "Сериал · 1 серия",
    detail: "Одна серия как разрешение, не как побег от дня.",
  },
  {
    title: "Десерт без отчёта",
    detail: "Сладкое или вкусное — награда за шаг уровня.",
  },
  {
    title: "Прогулка в удовольствие",
    detail: "20–30 минут на улице без задач.",
  },
];

const EVERY_FIVE: { title: string; detail: string }[] = [
  {
    title: "Вечер свободы · 2 часа",
    detail: "Два часа только на себя. Работа и быт подождут.",
  },
  {
    title: "Покупка себе до 1 500 ₽",
    detail: "Разрешение на вещь или еду в пределах 1 500 ₽.",
  },
  {
    title: "Длинная сессия · игра / кино",
    detail: "Большой слот отдыха за каждые 5 уровней.",
  },
];

const EVERY_TEN: { title: string; detail: string }[] = [
  {
    title: "Крупный лут · до 3 000 ₽",
    detail: "Серьёзная награда за десятку уровней. Можно потратить на себя.",
  },
  {
    title: "День без плана",
    detail: "Свободный день или вечер: без квестов, без отчёта.",
  },
];

function pickCycle<T>(list: T[], index: number): T {
  return list[((index % list.length) + list.length) % list.length];
}

/** Rewards unlocked by current level: every 1, every 5, every 10. */
export function buildLevelRewards(level: number): RewardOffer[] {
  const offers: RewardOffer[] = [];
  const safe = Math.max(0, Math.floor(level));

  for (let n = 1; n <= safe; n++) {
    const small = pickCycle(EVERY_LEVEL, n - 1);
    offers.push({
      id: `lvl-1-${n}`,
      title: `Ур. ${n} · ${small.title}`,
      detail: small.detail,
      source: "level",
      reason: "Награда за каждый уровень",
    });

    if (n % 5 === 0) {
      const mid = pickCycle(EVERY_FIVE, n / 5 - 1);
      offers.push({
        id: `lvl-5-${n}`,
        title: `Ур. ${n} · ${mid.title}`,
        detail: mid.detail,
        source: "level",
        reason: "Награда за каждые 5 уровней",
      });
    }

    if (n % 10 === 0) {
      const big = pickCycle(EVERY_TEN, n / 10 - 1);
      offers.push({
        id: `lvl-10-${n}`,
        title: `Ур. ${n} · ${big.title}`,
        detail: big.detail,
        source: "level",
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
  const small = pickCycle(EVERY_LEVEL, next1 - 1);
  const mid = pickCycle(EVERY_FIVE, next5 / 5 - 1);
  const big = pickCycle(EVERY_TEN, next10 / 10 - 1);

  const locked: LockedLevelReward[] = [
    {
      atLevel: next1,
      tier: 1,
      title: `Ур. ${next1} · ${small.title}`,
      reason: "Откроется на следующем уровне",
    },
  ];

  if (next5 !== next1) {
    locked.push({
      atLevel: next5,
      tier: 5,
      title: `Ур. ${next5} · ${mid.title}`,
      reason: "Откроется на уровне, кратном 5",
    });
  } else {
    locked.push({
      atLevel: next5,
      tier: 5,
      title: `Ур. ${next5} · ${mid.title}`,
      reason: "Вместе со следующим уровнем",
    });
  }

  if (next10 !== next5 && next10 !== next1) {
    locked.push({
      atLevel: next10,
      tier: 10,
      title: `Ур. ${next10} · ${big.title}`,
      reason: "Откроется на уровне, кратном 10",
    });
  } else if (next10 === next5 || next10 === next1) {
    locked.push({
      atLevel: next10,
      tier: 10,
      title: `Ур. ${next10} · ${big.title}`,
      reason: "Вместе со следующим рубежом",
    });
  }

  return locked;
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

  return [...buildLevelRewards(state.level), ...offers];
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
