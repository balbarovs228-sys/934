import type { AppState } from "../types";
import { yesterdayKey, todayKey } from "../lib/dates";
import { evaluateDailyRewards } from "../lib/rules";

const y = yesterdayKey();
const t = todayKey();

const rewards = [
  {
    id: "dota",
    kind: "time" as const,
    title: "Дота — 90 минут",
    detail: "Guilt-free вечерний слот. Открывается за вчерашний удар.",
    minutes: 90,
    daily: {
      maxPhoneMinutes: 180,
      minPushups: 20,
      minPages: 8,
      minCodingMinutes: 45,
    },
  },
  {
    id: "vibecode",
    kind: "time" as const,
    title: "Вайбкод — 60 минут",
    detail: "Чистый творческий слот без чувства долга.",
    minutes: 60,
    daily: {
      maxPhoneMinutes: 200,
      minCodingMinutes: 30,
      requireFundHit: false,
      minPushups: 10,
    },
  },
  {
    id: "coffee-machine",
    kind: "item" as const,
    title: "Кофемашина",
    detail: "Unlock покупки, когда фонд Китая пройдёт этап.",
    priceRub: 25000,
    fundRequired: 50000,
  },
  {
    id: "china-ticket",
    kind: "item" as const,
    title: "Билет / взнос на обучение",
    detail: "Финальный unlock кампании.",
    priceRub: 100000,
    fundRequired: 100000,
  },
];

const yesterdayBase = {
  date: y,
  phoneMinutes: 134,
  pushups: 40,
  pagesRead: 12,
  codingMinutes: 95,
  fundDeposit: 1500,
  claimed: false,
  unlockedRewardIds: [] as string[],
};

yesterdayBase.unlockedRewardIds = evaluateDailyRewards(yesterdayBase, rewards);

export const seedState: AppState = {
  playerName: "Commander",
  level: 7,
  xp: 240,
  campaign: {
    title: "Китай · обучение",
    targetRub: 100_000,
    currentRub: 68_000,
    deadline: "2026-08-01",
  },
  rewards,
  days: {
    [y]: yesterdayBase,
    [t]: {
      date: t,
      phoneMinutes: 0,
      pushups: 0,
      pagesRead: 0,
      codingMinutes: 0,
      fundDeposit: 0,
      claimed: false,
      unlockedRewardIds: [],
    },
  },
  work: {
    focus: "Собрать Life OS до состояния «открываю каждое утро»",
    openTasks: [
      "Закрыть вертикальный срез наград",
      "Не расползаться в калории и лишние метрики",
      "Вечерний review 10 минут",
    ],
    codingMinutesYesterday: 95,
    meetingsMinutes: 40,
  },
  strategyNotes: [
    "Главный босс до августа — накопить на обучение в Китай.",
    "Игры и вайбкод — топливо, но только как заслуженная награда.",
    "Тело и чтение качают длинную форму, не стыд.",
  ],
  jarvisLog: [],
  purchasedItemIds: [],
};
