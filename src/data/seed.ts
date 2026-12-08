import type { AppState } from "../types";
import { todayKey } from "../lib/dates";

const today = todayKey();

export const seedState: AppState = {
  playerName: "Commander",
  level: 7,
  xp: 40,
  sampleData: true,
  uiMode: "default",
  organism: {
    date: today,
    sleepHours: 6.4,
    sleepTarget: 8,
    balanceRub: 42_800,
    workSummary: {
      orders: 186,
      revenue: 482_300,
      assembled: 142,
    },
    xpClaimed: false,
  },
  shift: {
    updatedAt: new Date().toISOString(),
    sample: true,
    today: {
      orders: 186,
      assembled: 142,
      shipments: 128,
      revenue: 482_300,
      avgAssembleMin: 4.8,
      overdue: 7,
    },
    funnel: [
      { label: "Ожидают сборки", value: 31, tone: "warn" },
      { label: "В сборке", value: 18, tone: "work" },
      { label: "Готовы к отправке", value: 24, tone: "ok" },
      { label: "Отправлены", value: 128, tone: "done" },
    ],
    hourly: [
      { hour: "08", orders: 12, assembled: 8 },
      { hour: "09", orders: 28, assembled: 22 },
      { hour: "10", orders: 34, assembled: 29 },
      { hour: "11", orders: 31, assembled: 30 },
      { hour: "12", orders: 26, assembled: 24 },
      { hour: "13", orders: 22, assembled: 18 },
      { hour: "14", orders: 18, assembled: 11 },
      { hour: "15", orders: 15, assembled: 0 },
    ],
    topSku: [
      { name: "Кофе зерновой 500 г", qty: 42, share: 0.23 },
      { name: "Мёд липовый 1 кг", qty: 31, share: 0.17 },
      { name: "Чайный набор «Алтай»", qty: 27, share: 0.15 },
      { name: "Набор дегустационный", qty: 21, share: 0.11 },
    ],
  },
  expenses: [
    {
      id: "e1",
      at: new Date().toISOString(),
      title: "Обед",
      amount: 480,
      category: "еда",
    },
    {
      id: "e2",
      at: new Date(Date.now() - 86400000).toISOString(),
      title: "Такси",
      amount: 350,
      category: "транспорт",
    },
  ],
  plannedExpenses: [
    {
      id: "p1",
      at: today,
      title: "Продукты на неделю",
      amount: 4500,
      category: "еда",
      planned: true,
    },
    {
      id: "p2",
      at: today,
      title: "Интернет",
      amount: 900,
      category: "дом",
      planned: true,
    },
  ],
  quests: [
    {
      id: "smoke",
      title: "Избавление от зависимости · сигареты",
      goal: "Не больше 3 сигарет в день",
      kind: "cigarettes",
      value: 1,
      targetMax: 3,
      hp: 72,
      hpMax: 100,
    },
  ],
  rewardOffers: [
    {
      id: "r-walk",
      title: "Прогулка без телефона · 40 мин",
      detail: "Лёгкая награда: восстановить сон и настроение.",
      source: "system",
      reason: "Сон 6.4ч + квест сигарет в норме → система предлагает мягкий лут",
    },
    {
      id: "r-dota",
      title: "Дота · 90 минут",
      detail: "Guilt-free слот, если день удержан в рамках целей.",
      source: "system",
      reason: "Высокая вероятность желания игры + прогресс по квесту",
    },
    {
      id: "r-friday",
      title: "Пятничный бюджет · 5 000 ₽",
      detail: "Рабочая неделя закрыта — можно потратить на себя и не жалеть.",
      source: "friday",
      costRub: 5000,
      reason: "Каждая пятница после рабочей недели",
    },
  ],
  claimedRewardIds: [],
  fridayBudgetRub: 5000,
  fridayClaimedThisWeek: false,
  exercises: {
    pushups: 40,
    steps: 6200,
    workoutsThisWeek: 3,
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
  jarvisLog: [],
};
