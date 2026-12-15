import type { AppState } from "../types";
import { todayKey } from "../lib/dates";

const today = todayKey();

/** Fresh personal baseline — not demo fantasy numbers */
export const seedState: AppState = {
  playerName: "Commander",
  level: 0,
  xp: 0,
  sampleData: true,
  uiMode: "default",
  organism: {
    date: today,
    sleepHours: 0,
    sleepTarget: 8,
    balanceRub: 7_000,
    workSummary: {
      orders: 0,
      revenue: 0,
      assembled: 0,
    },
    xpClaimed: false,
  },
  shift: {
    updatedAt: new Date().toISOString(),
    sample: true,
    today: {
      orders: 0,
      assembled: 0,
      shipments: 0,
      revenue: 0,
      avgAssembleMin: 0,
      overdue: 0,
    },
    funnel: [
      { label: "Ожидают сборки", value: 0, tone: "warn" },
      { label: "В сборке", value: 0, tone: "work" },
      { label: "Готовы к отправке", value: 0, tone: "ok" },
      { label: "Отправлены", value: 0, tone: "done" },
    ],
    hourly: [],
    topSku: [],
  },
  expenses: [],
  incomes: [],
  plannedExpenses: [],
  quests: [
    {
      id: "smoke",
      title: "Избавление от зависимости · сигареты",
      goal: "Не больше 3 сигарет в день",
      kind: "cigarettes",
      value: 0,
      targetMax: 3,
      hp: 100,
      hpMax: 100,
    },
  ],
  rewardOffers: [],
  claimedRewardIds: [],
  fridayBudgetRub: 5000,
  fridayClaimedThisWeek: false,
  exercises: {
    pushups: 0,
    steps: 0,
    workoutsThisWeek: 0,
  },
  recipes: [
    {
      id: "rec1",
      title: "Гречка с яйцом и овощами",
      minutes: 20,
      ingredients: ["гречка 80г", "2 яйца", "огурец", "помидор", "соль"],
      steps: [
        "Сварить гречку",
        "Пожарить/сварить яйца",
        "Нарезать овощи и собрать тарелку",
      ],
    },
    {
      id: "rec2",
      title: "Куриный боул",
      minutes: 30,
      ingredients: ["куриное филе", "рис", "соевый соус", "капуста"],
      steps: ["Рис", "Курица на сковороде", "Собрать боул"],
    },
  ],
  memory: [],
  reminders: [],
  jarvisLog: [],
  skladLastSyncAt: null,
  skladLastError: null,
};
