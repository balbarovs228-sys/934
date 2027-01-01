import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  AppState,
  Expense,
  ExpenseCategory,
  Income,
  IncomeCategory,
  MoneySheetKind,
  TabId,
  UiMode,
} from "./types";
import { seedState } from "./data/seed";
import {
  answerJarvisLocal,
  formatWhenChita,
  morningBrief,
  parseJarvisMeta,
  parseMemoryCommand,
  type JarvisResult,
} from "./lib/jarvis";
import { askJarvisLlm, loadJarvisLlmConfig } from "./lib/jarvisLlm";
import { buildLevelRewards, buildSystemOffers, xpFromDay } from "./lib/rewards";
import { todayKey } from "./lib/dates";
import {
  fetchSkladAnalytics,
  loadSkladConfig,
  type SkladSyncConfig,
} from "./lib/skladClient";
import { healthImportNote } from "./lib/healthImport";
import {
  addReminder,
  dueReminders,
  forgetFact,
  markReminderDone,
  rememberFact,
} from "./lib/memory";
import { fireReminderNotify } from "./lib/notify";

interface LifeOsStore extends AppState {
  tab: TabId;
  expenseSheetOpen: boolean;
  moneySheetKind: MoneySheetKind;
  skladSyncing: boolean;
  jarvisThinking: boolean;
  setTab: (tab: TabId) => void;
  setUiMode: (mode: UiMode) => void;
  claimXp: () => { ok: boolean; message: string };
  setExercise: (field: "pushups" | "steps" | "workoutsThisWeek", value: number) => void;
  applyHealthImport: (input: {
    sleepHours?: number;
    steps?: number;
    sleepMissing?: boolean;
    stepsMissing?: boolean;
  }) => string;
  openExpenseSheet: () => void;
  openIncomeSheet: () => void;
  closeExpenseSheet: () => void;
  addExpense: (input: {
    title: string;
    amount: number;
    category: ExpenseCategory;
    planned?: boolean;
  }) => void;
  addIncome: (input: {
    title: string;
    amount: number;
    category: IncomeCategory;
  }) => void;
  claimReward: (id: string) => { ok: boolean; message: string };
  refreshOffers: () => void;
  askJarvis: (text: string) => Promise<void>;
  bootstrapJarvis: () => void;
  syncCalendar: () => void;
  syncSklad: (cfg?: SkladSyncConfig) => Promise<{ ok: boolean; message: string }>;
  forgetMemory: (id: string) => void;
  cancelReminder: (id: string) => void;
  tickReminders: () => void;
  resetDemo: () => void;
  undoReset: () => boolean;
  hasResetBackup: () => boolean;
  restoreNote: string | null;
  restoreLevelFourRewards: () => void;
}

function applyJarvisResult(
  set: (partial: Partial<LifeOsStore>) => void,
  get: () => LifeOsStore,
  userText: string,
  result: JarvisResult,
) {
  const s = get();
  const at = new Date().toISOString();
  const jarvisLog: AppState["jarvisLog"] = [
    ...s.jarvisLog,
    { at, role: "you" as const, text: userText },
    { at, role: "jarvis" as const, text: result.reply },
  ].slice(-50);

  const patch: Partial<LifeOsStore> = {
    jarvisLog,
    jarvisThinking: false,
  };

  // Chat stays on the Jarvis screen. UI mode changes only for explicit section commands.
  if (result.uiMode && /^(сон|работа|жизнь|награда|финансы|сброс|домой|бриф)\b/i.test(userText.trim())) {
    patch.uiMode = result.uiMode;
  }

  if (result.action === "open_expense") {
    patch.expenseSheetOpen = true;
    patch.moneySheetKind = "expense";
  }
  if (result.action === "open_income") {
    patch.expenseSheetOpen = true;
    patch.moneySheetKind = "income";
  }
  if (result.action === "refresh_rewards") {
    patch.rewardOffers = buildSystemOffers(s);
  }

  set(patch);

  if (result.action === "sync_sklad") {
    void get().syncSklad();
  }
}

export const useLifeOs = create<LifeOsStore>()(
  persist(
    (set, get) => ({
      ...seedState,
      tab: "home",
      expenseSheetOpen: false,
      moneySheetKind: "expense",
      skladSyncing: false,
      jarvisThinking: false,
      restoreNote: null,

      setTab: (tab) => set({ tab }),
      setUiMode: (uiMode) => set({ uiMode }),

      claimXp: () => {
        const s = get();
        if (s.organism.xpClaimed) {
          return { ok: false, message: "XP за сегодня уже забран." };
        }
        const gain = xpFromDay(s);
        const total = s.xp + gain;
        const levels = Math.floor(total / 100);
        const nextLevel = s.level + levels;
        set({
          organism: { ...s.organism, xpClaimed: true },
          xp: total % 100,
          level: nextLevel,
        });
        get().refreshOffers();
        if (levels > 0) {
          return {
            ok: true,
            message: `+${gain} XP · уровень ${nextLevel}. Награды за уровень — в Жизни.`,
          };
        }
        return { ok: true, message: `+${gain} XP` };
      },

      setExercise: (field, value) => {
        set((s) => ({
          exercises: { ...s.exercises, [field]: Math.max(0, value) },
        }));
        get().refreshOffers();
      },

      applyHealthImport: (input) => {
        const note = healthImportNote(input);
        set((s) => {
          const organism = { ...s.organism };
          const exercises = { ...s.exercises };
          if (input.sleepHours != null && Number.isFinite(input.sleepHours)) {
            organism.sleepHours = Math.max(0, input.sleepHours);
          }
          if (input.steps != null && Number.isFinite(input.steps)) {
            exercises.steps = Math.max(0, Math.round(input.steps));
          }
          organism.healthSyncedAt = new Date().toISOString();
          organism.healthImportNote = note;
          return {
            organism,
            exercises,
            sampleData: false,
          };
        });
        get().refreshOffers();
        return note;
      },

      openExpenseSheet: () =>
        set({ expenseSheetOpen: true, moneySheetKind: "expense" }),
      openIncomeSheet: () =>
        set({ expenseSheetOpen: true, moneySheetKind: "income" }),
      closeExpenseSheet: () => set({ expenseSheetOpen: false }),

      addExpense: ({ title, amount, category, planned }) => {
        if (!title.trim() || !Number.isFinite(amount) || amount <= 0) return;
        const row: Expense = {
          id: `exp-${Date.now()}`,
          at: new Date().toISOString(),
          title: title.trim(),
          amount,
          category,
          planned: Boolean(planned),
        };
        set((s) => {
          if (planned) {
            return { plannedExpenses: [row, ...s.plannedExpenses] };
          }
          return {
            expenses: [row, ...s.expenses],
            organism: {
              ...s.organism,
              balanceRub: Math.max(0, s.organism.balanceRub - amount),
            },
          };
        });
        set({ expenseSheetOpen: false });
      },

      addIncome: ({ title, amount, category }) => {
        if (!title.trim() || !Number.isFinite(amount) || amount <= 0) return;
        const row: Income = {
          id: `inc-${Date.now()}`,
          at: new Date().toISOString(),
          title: title.trim(),
          amount,
          category,
        };
        set((s) => ({
          incomes: [row, ...(s.incomes ?? [])],
          organism: {
            ...s.organism,
            balanceRub: s.organism.balanceRub + amount,
          },
        }));
        set({ expenseSheetOpen: false });
      },

      claimReward: (id) => {
        const s = get();
        const offer =
          s.rewardOffers.find((r) => r.id === id) ||
          buildSystemOffers(s).find((r) => r.id === id);
        if (!offer) return { ok: false, message: "Награда не найдена." };
        if (s.claimedRewardIds.includes(id)) {
          return { ok: false, message: "Уже забрано." };
        }
        if (offer.source === "friday" || offer.id === "sys-friday") {
          if (s.fridayClaimedThisWeek) {
            return { ok: false, message: "Пятничный бюджет уже активирован." };
          }
          set({
            claimedRewardIds: [...s.claimedRewardIds, id],
            fridayClaimedThisWeek: true,
            organism: {
              ...s.organism,
              // earmark: not auto-spent, just noted via claim
              balanceRub: s.organism.balanceRub,
            },
          });
          return {
            ok: true,
            message: `Пятница: бюджет ${offer.costRub?.toLocaleString("ru-RU") ?? 5000} ₽ на себя разблокирован`,
          };
        }
        set({ claimedRewardIds: [...s.claimedRewardIds, id] });
        if (offer.source === "level" && offer.payoutRub) {
          const payout = offer.payoutRub;
          set((st) => ({
            organism: {
              ...st.organism,
              balanceRub: st.organism.balanceRub + payout,
            },
            incomes: [
              {
                id: `lvlpay-${Date.now()}`,
                at: new Date().toISOString(),
                title: offer.title,
                amount: payout,
                category: "другое",
              },
              ...(st.incomes ?? []),
            ],
          }));
          return {
            ok: true,
            message: `Награда: +${payout.toLocaleString("ru-RU")} ₽ на себя`,
          };
        }
        if (offer.costRub) {
          set((st) => ({
            organism: {
              ...st.organism,
              balanceRub: Math.max(0, st.organism.balanceRub - (offer.costRub ?? 0)),
            },
            expenses: [
              {
                id: `rew-${Date.now()}`,
                at: new Date().toISOString(),
                title: offer.title,
                amount: offer.costRub ?? 0,
                category: "себе",
              },
              ...st.expenses,
            ],
          }));
        }
        return { ok: true, message: `Награда: ${offer.title}` };
      },

      refreshOffers: () => {
        const s = get();
        const quests = (s.quests ?? []).filter((q) => q.kind !== "cigarettes");
        const jarvisLog = (s.jarvisLog ?? []).filter(
          (m) => !/сигарет/i.test(m.text),
        );
        set({
          quests,
          jarvisLog,
          rewardOffers: buildSystemOffers({ ...s, quests }),
        });
      },

      askJarvis: async (text) => {
        const trimmed = text.trim();
        if (!trimmed) return;
        set({ jarvisThinking: true });

        const memCmd = parseMemoryCommand(trimmed);
        if (memCmd?.kind === "remember") {
          set((st) => ({ memory: rememberFact(st.memory ?? [], memCmd.text) }));
          applyJarvisResult(set, get, trimmed, {
            reply: `Запомнил: «${memCmd.text}». Спроси «память», чтобы увидеть список.`,
          });
          return;
        }
        if (memCmd?.kind === "remind") {
          set((st) => ({
            reminders: addReminder(
              st.reminders ?? [],
              memCmd.text,
              memCmd.at,
              memCmd.priority,
              memCmd.recurringDaily,
            ),
          }));
          applyJarvisResult(set, get, trimmed, {
            reply: `Ок. Напомню ${formatWhenChita(memCmd.at)}${memCmd.recurringDaily ? " (каждый день)" : ""}: «${memCmd.text}».\nЕсли вкладка открыта — всплывёт здесь; с Telegram — ещё и в бот.`,
          });
          return;
        }
        if (memCmd?.kind === "list_memory" || memCmd?.kind === "list_reminders") {
          applyJarvisResult(set, get, trimmed, answerJarvisLocal(trimmed, get()));
          return;
        }

        const s = get();
        const llm = loadJarvisLlmConfig();
        try {
          if (llm.enabled && llm.apiKey.trim()) {
            const raw = await askJarvisLlm(trimmed, s, s.jarvisLog, llm);
            applyJarvisResult(set, get, trimmed, parseJarvisMeta(raw));
            return;
          }
          applyJarvisResult(set, get, trimmed, answerJarvisLocal(trimmed, s));
        } catch (e) {
          const err = e instanceof Error ? e.message : "Ошибка Jarvis";
          const fallback = answerJarvisLocal(trimmed, s);
          applyJarvisResult(set, get, trimmed, {
            ...fallback,
            reply: `${fallback.reply}\n\n(LLM недоступен: ${err})`,
          });
        }
      },

      forgetMemory: (id) => {
        set((s) => ({ memory: forgetFact(s.memory ?? [], id) }));
      },

      cancelReminder: (id) => {
        set((s) => ({
          reminders: (s.reminders ?? []).map((r) =>
            r.id === id ? { ...r, done: true } : r,
          ),
        }));
      },

      tickReminders: () => {
        const s = get();
        const due = dueReminders(s.reminders ?? []);
        if (!due.length) return;

        let reminders = s.reminders ?? [];
        const notes: string[] = [];
        for (const r of due) {
          fireReminderNotify(r.text, { high: r.priority === "high" });
          notes.push(`⏰ ${r.text}`);
          reminders = markReminderDone(reminders, r.id);
        }

        const at = new Date().toISOString();
        set({
          reminders,
          jarvisLog: [
            ...s.jarvisLog,
            {
              at,
              role: "jarvis" as const,
              text: `Напоминание:\n${notes.join("\n")}`,
            },
          ].slice(-50),
        });
      },

      bootstrapJarvis: () => {
        const s = get();
        if (s.jarvisLog.length > 0) return;
        set({
          jarvisLog: [
            {
              at: new Date().toISOString(),
              role: "jarvis",
              text: morningBrief(s),
            },
          ],
          rewardOffers: buildSystemOffers(s),
        });
      },

      syncCalendar: () => {
        const today = todayKey();
        set((s) => {
          if (s.organism.date === today) {
            return {
              shift: { ...s.shift, updatedAt: new Date().toISOString() },
            };
          }
          return {
            organism: {
              ...s.organism,
              date: today,
              xpClaimed: false,
              sleepHours: 0,
              healthSyncedAt: null,
              healthImportNote: null,
              workSummary: { ...s.organism.workSummary },
            },
            exercises: { ...s.exercises, steps: 0 },
            shift: { ...s.shift, updatedAt: new Date().toISOString() },
            quests: (s.quests ?? []).filter((q) => q.kind !== "cigarettes"),
          };
        });
      },

      syncSklad: async (cfg) => {
        const config = cfg ?? loadSkladConfig();
        set({ skladSyncing: true, skladLastError: null });
        try {
          const shift = await fetchSkladAnalytics(config);
          set((s) => ({
            shift,
            sampleData: shift.sample,
            skladLastSyncAt: new Date().toISOString(),
            skladLastError: null,
            skladSyncing: false,
            organism: {
              ...s.organism,
              workSummary: {
                orders: shift.today.orders,
                revenue: shift.today.revenue,
                assembled: shift.today.assembled,
              },
            },
          }));
          return {
            ok: true,
            message: shift.sample
              ? "Синк ok (sample/demo данные)"
              : "Синк ok — смена обновлена",
          };
        } catch (e) {
          const message = e instanceof Error ? e.message : "Ошибка синка";
          set({ skladSyncing: false, skladLastError: message });
          return { ok: false, message };
        }
      },

      resetDemo: () => {
        const s = get();
        const backup = {
          level: s.level,
          xp: s.xp,
          organism: s.organism,
          shift: s.shift,
          expenses: s.expenses,
          incomes: s.incomes,
          plannedExpenses: s.plannedExpenses,
          quests: s.quests,
          rewardOffers: s.rewardOffers,
          claimedRewardIds: s.claimedRewardIds,
          fridayBudgetRub: s.fridayBudgetRub,
          fridayClaimedThisWeek: s.fridayClaimedThisWeek,
          exercises: s.exercises,
          recipes: s.recipes,
          memory: s.memory,
          reminders: s.reminders,
          jarvisLog: s.jarvisLog,
          uiMode: s.uiMode,
          sampleData: s.sampleData,
          skladLastSyncAt: s.skladLastSyncAt,
          skladLastError: s.skladLastError,
          playerName: s.playerName,
        };
        localStorage.setItem("life-os-v3-before-reset", JSON.stringify(backup));
        const fresh = {
          ...seedState,
          organism: { ...seedState.organism, date: todayKey(), balanceRub: 7_000 },
          level: 0,
          xp: 0,
          memory: [],
          reminders: [],
        };
        set({
          ...fresh,
          tab: "home",
          expenseSheetOpen: false,
          skladSyncing: false,
          jarvisThinking: false,
          rewardOffers: buildSystemOffers(fresh),
          jarvisLog: [],
        });
      },

      hasResetBackup: () => Boolean(localStorage.getItem("life-os-v3-before-reset")),

      restoreLevelFourRewards: () => {
        const flag = "life-os-level4-rewards";
        if (localStorage.getItem(flag)) return;

        const s = get();
        const offers = buildLevelRewards(4).filter((offer) =>
          offer.id.startsWith("lvl-1-"),
        );
        const claimed = [...s.claimedRewardIds];
        const incomes = [...(s.incomes ?? [])];
        let balance = s.organism.balanceRub;
        let paid = 0;
        let added = 0;

        for (const offer of offers) {
          if (claimed.includes(offer.id) || !offer.payoutRub) continue;
          claimed.push(offer.id);
          balance += offer.payoutRub;
          paid += offer.payoutRub;
          added += 1;
          incomes.unshift({
            id: `lvlpay-${offer.id}`,
            at: new Date().toISOString(),
            title: offer.title,
            amount: offer.payoutRub,
            category: "другое",
          });
        }

        const nextLevel = Math.max(s.level, 4);
        set({
          level: nextLevel,
          claimedRewardIds: claimed,
          incomes,
          organism: { ...s.organism, balanceRub: balance },
          restoreNote:
            added > 0
              ? `Восстановлен ${nextLevel} уровень. Добавлено наград: ${added} · +${paid.toLocaleString("ru-RU")} ₽ на баланс.`
              : `Восстановлен ${nextLevel} уровень. Награды за 1–4 уровень уже были забраны.`,
        });
        get().refreshOffers();
        localStorage.setItem(flag, "1");
      },

      undoReset: () => {
        const raw = localStorage.getItem("life-os-v3-before-reset");
        if (!raw) return false;
        try {
          const backup = JSON.parse(raw) as Partial<AppState>;
          set({
            ...backup,
            tab: "home",
            expenseSheetOpen: false,
            skladSyncing: false,
            jarvisThinking: false,
          });
          localStorage.removeItem("life-os-v3-before-reset");
          return true;
        } catch {
          return false;
        }
      },
    }),
    {
      name: "life-os-v3",
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppState>;
        return {
          ...current,
          ...p,
          incomes: Array.isArray(p.incomes) ? p.incomes : [],
          memory: Array.isArray(p.memory) ? p.memory : [],
          reminders: Array.isArray(p.reminders) ? p.reminders : [],
          quests: (Array.isArray(p.quests) ? p.quests : []).filter(
            (q) => q.kind !== "cigarettes",
          ),
          jarvisLog: (Array.isArray(p.jarvisLog) ? p.jarvisLog : []).filter(
            (m) => !/сигарет/i.test(m.text),
          ),
        };
      },
      partialize: (s) => {
        const {
          setTab,
          setUiMode,
          claimXp,
          setExercise,
          applyHealthImport,
          openExpenseSheet,
          openIncomeSheet,
          closeExpenseSheet,
          addExpense,
          addIncome,
          claimReward,
          refreshOffers,
          askJarvis,
          bootstrapJarvis,
          syncCalendar,
          syncSklad,
          forgetMemory,
          cancelReminder,
          tickReminders,
          resetDemo,
          undoReset,
          hasResetBackup,
          expenseSheetOpen,
          moneySheetKind,
          skladSyncing,
          jarvisThinking,
          restoreNote,
          restoreLevelFourRewards,
          ...rest
        } = s;
        return rest;
      },
    },
  ),
);
