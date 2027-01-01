export type TabId = "home" | "work" | "life" | "jarvis";

/** Jarvis can reshape the UI while talking */
export type UiMode =
  | "default"
  | "focus-sleep"
  | "focus-work"
  | "focus-life"
  | "focus-reward"
  | "focus-finance";

export type ExpenseCategory =
  | "еда"
  | "транспорт"
  | "себе"
  | "дом"
  | "здоровье"
  | "другое";

export type IncomeCategory =
  | "зарплата"
  | "подработка"
  | "подарок"
  | "возврат"
  | "другое";

export type MoneySheetKind = "expense" | "income";

export interface Expense {
  id: string;
  at: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  planned?: boolean;
}

export interface Income {
  id: string;
  at: string;
  title: string;
  amount: number;
  category: IncomeCategory;
}

export interface OrganismSnapshot {
  date: string;
  sleepHours: number;
  /** target always 8 for progress bar */
  sleepTarget: number;
  balanceRub: number;
  workSummary: {
    orders: number;
    revenue: number;
    assembled: number;
  };
  xpClaimed: boolean;
  /** last time sleep/steps arrived from Apple Health / Shortcut */
  healthSyncedAt?: string | null;
  /** what the last Shortcut import actually delivered */
  healthImportNote?: string | null;
}

export interface ShiftAnalytics {
  updatedAt: string;
  sample: boolean;
  today: {
    orders: number;
    assembled: number;
    shipments: number;
    revenue: number;
    avgAssembleMin: number;
    overdue: number;
  };
  funnel: { label: string; value: number; tone: "warn" | "work" | "ok" | "done" }[];
  hourly: { hour: string; orders: number; assembled: number }[];
  topSku: { name: string; qty: number; share: number }[];
}

export interface Quest {
  id: string;
  title: string;
  goal: string;
  kind: "cigarettes" | "custom";
  /** current cigarettes today for smoking quest */
  value: number;
  targetMax: number;
  hp: number;
  hpMax: number;
}

export interface RewardOffer {
  id: string;
  title: string;
  detail: string;
  source: "system" | "friday" | "quest" | "level";
  costRub?: number;
  /** money added to balance when claimed, for personal spending */
  payoutRub?: number;
  /** why system picked it */
  reason: string;
}

export interface ExerciseStats {
  pushups: number;
  steps: number;
  workoutsThisWeek: number;
}

export interface Recipe {
  id: string;
  title: string;
  minutes: number;
  ingredients: string[];
  steps: string[];
}

export interface MemoryFact {
  id: string;
  text: string;
  at: string;
}

export interface Reminder {
  id: string;
  text: string;
  at: string;
  priority: "low" | "normal" | "high";
  recurringDaily: boolean;
  done: boolean;
  /** last time we fired notify for this due slot */
  notifiedAt?: string;
}

export interface AppState {
  playerName: string;
  level: number;
  xp: number;
  organism: OrganismSnapshot;
  shift: ShiftAnalytics;
  expenses: Expense[];
  incomes: Income[];
  plannedExpenses: Expense[];
  quests: Quest[];
  rewardOffers: RewardOffer[];
  claimedRewardIds: string[];
  fridayBudgetRub: number;
  fridayClaimedThisWeek: boolean;
  exercises: ExerciseStats;
  recipes: Recipe[];
  memory: MemoryFact[];
  reminders: Reminder[];
  jarvisLog: { at: string; role: "jarvis" | "you"; text: string }[];
  uiMode: UiMode;
  sampleData: boolean;
  skladLastSyncAt: string | null;
  skladLastError: string | null;
}
