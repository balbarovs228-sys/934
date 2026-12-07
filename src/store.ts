import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AppState, TabId } from "./types";
import { seedState } from "./data/seed";
import { todayKey, yesterdayKey } from "./lib/dates";
import {
  evaluateDailyRewards,
  evaluateItemRewards,
  xpForClaim,
} from "./lib/rules";
import { answerJarvis, morningBrief } from "./lib/jarvis";

interface LifeOsStore extends AppState {
  tab: TabId;
  sampleData: boolean;
  setTab: (tab: TabId) => void;
  ensureDays: () => void;
  claimYesterday: () => { ok: boolean; message: string };
  logTodayHit: (
    field: "pushups" | "pagesRead" | "codingMinutes" | "phoneMinutes" | "fundDeposit",
    value: number,
  ) => void;
  addFund: (amount: number) => void;
  buyItem: (rewardId: string) => { ok: boolean; message: string };
  askJarvis: (text: string) => void;
  bootstrapJarvis: () => void;
  resetDemo: () => void;
}

function withEvaluatedDay(state: AppState, date: string): AppState {
  const day = state.days[date];
  if (!day) return state;
  const unlockedRewardIds = evaluateDailyRewards(day, state.rewards);
  return {
    ...state,
    days: {
      ...state.days,
      [date]: { ...day, unlockedRewardIds },
    },
  };
}

export const useLifeOs = create<LifeOsStore>()(
  persist(
    (set, get) => ({
      ...seedState,
      tab: "raid",
      sampleData: true,

      setTab: (tab) => set({ tab }),

      ensureDays: () => {
        const t = todayKey();
        const y = yesterdayKey();
        set((s) => {
          let next: AppState = { ...s };
          if (!next.days[y]) {
            next.days = {
              ...next.days,
              [y]: {
                date: y,
                phoneMinutes: 160,
                pushups: 0,
                pagesRead: 0,
                codingMinutes: 0,
                fundDeposit: 0,
                claimed: false,
                unlockedRewardIds: [],
              },
            };
          }
          if (!next.days[t]) {
            next.days = {
              ...next.days,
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
            };
          }
          next = withEvaluatedDay(next, y);
          return next;
        });
      },

      claimYesterday: () => {
        const y = yesterdayKey();
        const state = get();
        const day = state.days[y];
        if (!day) return { ok: false, message: "Нет данных за вчера." };
        if (day.claimed) return { ok: false, message: "Награда за вчера уже забрана." };

        const unlocked = evaluateDailyRewards(day, state.rewards);
        const xp = xpForClaim(day);
        const levelGain = Math.floor((state.xp + xp) / 100);
        const xpRest = (state.xp + xp) % 100;

        set({
          days: {
            ...state.days,
            [y]: { ...day, claimed: true, unlockedRewardIds: unlocked },
          },
          xp: xpRest,
          level: state.level + levelGain,
        });

        const titles = state.rewards
          .filter((r) => unlocked.includes(r.id))
          .map((r) => r.title);

        return {
          ok: true,
          message:
            titles.length > 0
              ? `+${xp} XP. Разблокировано: ${titles.join(", ")}`
              : `+${xp} XP. Time-награда сегодня закрыта — завтрашний удар решит.`,
        };
      },

      logTodayHit: (field, value) => {
        const t = todayKey();
        set((s) => {
          const day = s.days[t] ?? {
            date: t,
            phoneMinutes: 0,
            pushups: 0,
            pagesRead: 0,
            codingMinutes: 0,
            fundDeposit: 0,
            claimed: false,
            unlockedRewardIds: [],
          };
          const nextDay = { ...day, [field]: value };
          let next: AppState = {
            ...s,
            days: { ...s.days, [t]: nextDay },
          };
          next = withEvaluatedDay(next, t);
          return next;
        });
      },

      addFund: (amount) => {
        if (!Number.isFinite(amount) || amount <= 0) return;
        const t = todayKey();
        set((s) => {
          const day = s.days[t] ?? {
            date: t,
            phoneMinutes: 0,
            pushups: 0,
            pagesRead: 0,
            codingMinutes: 0,
            fundDeposit: 0,
            claimed: false,
            unlockedRewardIds: [],
          };
          const next = {
            ...s,
            campaign: {
              ...s.campaign,
              currentRub: s.campaign.currentRub + amount,
            },
            days: {
              ...s.days,
              [t]: { ...day, fundDeposit: day.fundDeposit + amount },
            },
          };
          return withEvaluatedDay(next, t);
        });
      },

      buyItem: (rewardId) => {
        const state = get();
        const reward = state.rewards.find((r) => r.id === rewardId);
        if (!reward || reward.kind !== "item") {
          return { ok: false, message: "Это не item-награда." };
        }
        if (state.purchasedItemIds.includes(rewardId)) {
          return { ok: false, message: "Уже в инвентаре." };
        }
        const unlocked = evaluateItemRewards(
          state.campaign.currentRub,
          state.rewards,
        );
        if (!unlocked.includes(rewardId)) {
          return {
            ok: false,
            message: `Ещё рано. Нужен фонд от ${(reward.fundRequired ?? 0).toLocaleString("ru-RU")} ₽.`,
          };
        }
        set({ purchasedItemIds: [...state.purchasedItemIds, rewardId] });
        return { ok: true, message: `Unlock: ${reward.title}` };
      },

      askJarvis: (text) => {
        const trimmed = text.trim();
        if (!trimmed) return;
        const state = get();
        const reply = answerJarvis(trimmed, state);
        const at = new Date().toISOString();
        const nextLog: AppState["jarvisLog"] = [
          ...state.jarvisLog,
          { at, role: "you" as const, text: trimmed },
          { at, role: "jarvis" as const, text: reply },
        ].slice(-40);
        set({ jarvisLog: nextLog });
      },

      bootstrapJarvis: () => {
        const state = get();
        if (state.jarvisLog.length > 0) return;
        const y = yesterdayKey();
        const day = state.days[y];
        if (!day) return;
        const unlocked = state.rewards.filter((r) =>
          day.unlockedRewardIds.includes(r.id),
        );
        const brief = morningBrief(state, day, unlocked);
        set({
          jarvisLog: [{ at: new Date().toISOString(), role: "jarvis", text: brief }],
        });
      },

      resetDemo: () => {
        set({
          ...seedState,
          tab: "raid",
          sampleData: true,
          jarvisLog: [],
        });
      },
    }),
    {
      name: "life-os-v1",
      partialize: (s) => {
        const { setTab, ensureDays, claimYesterday, logTodayHit, addFund, buyItem, askJarvis, bootstrapJarvis, resetDemo, ...rest } = s;
        return rest;
      },
    },
  ),
);
