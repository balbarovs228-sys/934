import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AppState, Expense, ExpenseCategory, TabId, UiMode } from "./types";
import { seedState } from "./data/seed";
import { answerJarvis, morningBrief } from "./lib/jarvis";
import { buildSystemOffers, xpFromDay } from "./lib/rewards";
import { todayKey } from "./lib/dates";
import {
  fetchSkladAnalytics,
  loadSkladConfig,
  type SkladSyncConfig,
} from "./lib/skladClient";

interface LifeOsStore extends AppState {
  tab: TabId;
  expenseSheetOpen: boolean;
  skladSyncing: boolean;
  setTab: (tab: TabId) => void;
  setUiMode: (mode: UiMode) => void;
  claimXp: () => { ok: boolean; message: string };
  bumpCigarettes: (delta: number) => void;
  setExercise: (field: "pushups" | "steps" | "workoutsThisWeek", value: number) => void;
  openExpenseSheet: () => void;
  closeExpenseSheet: () => void;
  addExpense: (input: {
    title: string;
    amount: number;
    category: ExpenseCategory;
    planned?: boolean;
  }) => void;
  claimReward: (id: string) => { ok: boolean; message: string };
  refreshOffers: () => void;
  askJarvis: (text: string) => void;
  bootstrapJarvis: () => void;
  syncCalendar: () => void;
  syncSklad: (cfg?: SkladSyncConfig) => Promise<{ ok: boolean; message: string }>;
  resetDemo: () => void;
}

export const useLifeOs = create<LifeOsStore>()(
  persist(
    (set, get) => ({
      ...seedState,
      tab: "home",
      expenseSheetOpen: false,
      skladSyncing: false,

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
        set({
          organism: { ...s.organism, xpClaimed: true },
          xp: total % 100,
          level: s.level + levels,
        });
        return { ok: true, message: `+${gain} XP` };
      },

      bumpCigarettes: (delta) => {
        set((s) => ({
          quests: s.quests.map((q) => {
            if (q.kind !== "cigarettes") return q;
            const value = Math.max(0, q.value + delta);
            const over = Math.max(0, value - q.targetMax);
            const hp = Math.max(
              0,
              Math.min(q.hpMax, q.hpMax - over * 18 - (value === 0 ? -4 : 0)),
            );
            // stay in limit → heal a bit when decreasing
            const healed =
              value <= q.targetMax
                ? Math.min(q.hpMax, q.hp + (delta < 0 ? 6 : 0))
                : hp;
            return {
              ...q,
              value,
              hp: value <= q.targetMax ? healed : hp,
            };
          }),
        }));
        get().refreshOffers();
      },

      setExercise: (field, value) => {
        set((s) => ({
          exercises: { ...s.exercises, [field]: Math.max(0, value) },
        }));
        get().refreshOffers();
      },

      openExpenseSheet: () => set({ expenseSheetOpen: true }),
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
        set({ rewardOffers: buildSystemOffers(s) });
      },

      askJarvis: (text) => {
        const trimmed = text.trim();
        if (!trimmed) return;
        const s = get();
        const { reply, uiMode } = answerJarvis(trimmed, s);
        const at = new Date().toISOString();
        const jarvisLog: AppState["jarvisLog"] = [
          ...s.jarvisLog,
          { at, role: "you" as const, text: trimmed },
          { at, role: "jarvis" as const, text: reply },
        ].slice(-50);

        const patch: Partial<LifeOsStore> = { jarvisLog };
        if (uiMode) {
          patch.uiMode = uiMode;
          if (uiMode === "focus-work") patch.tab = "work";
          if (uiMode === "focus-life" || uiMode === "focus-reward" || uiMode === "focus-finance") {
            patch.tab = "life";
          }
          if (uiMode === "focus-sleep") patch.tab = "home";
          if (uiMode === "default") patch.tab = s.tab;
        }
        set(patch);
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
              workSummary: { ...s.organism.workSummary },
            },
            shift: { ...s.shift, updatedAt: new Date().toISOString() },
            quests: s.quests.map((q) =>
              q.kind === "cigarettes" ? { ...q, value: 0 } : q,
            ),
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
        const fresh = {
          ...seedState,
          organism: { ...seedState.organism, date: todayKey(), balanceRub: 7_000 },
          level: 0,
          xp: 0,
        };
        set({
          ...fresh,
          tab: "home",
          expenseSheetOpen: false,
          skladSyncing: false,
          rewardOffers: buildSystemOffers(fresh),
          jarvisLog: [],
        });
      },
    }),
    {
      name: "life-os-v3",
      partialize: (s) => {
        const {
          setTab,
          setUiMode,
          claimXp,
          bumpCigarettes,
          setExercise,
          openExpenseSheet,
          closeExpenseSheet,
          addExpense,
          claimReward,
          refreshOffers,
          askJarvis,
          bootstrapJarvis,
          syncCalendar,
          syncSklad,
          resetDemo,
          expenseSheetOpen,
          skladSyncing,
          ...rest
        } = s;
        return rest;
      },
    },
  ),
);
