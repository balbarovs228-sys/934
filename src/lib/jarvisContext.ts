import type { AppState } from "../types";
import { APP_TZ, nowDateLabel, nowTimeLabel } from "./dates";
import { buildSystemOffers } from "./rewards";

export function buildJarvisContext(state: AppState): string {
  const smoke = state.quests.find((q) => q.kind === "cigarettes");
  const offers = buildSystemOffers(state)
    .filter((o) => !state.claimedRewardIds.includes(o.id))
    .map((o) => `- ${o.title} (${o.source}): ${o.reason}`)
    .join("\n");
  const spent = state.expenses.reduce((s, e) => s + e.amount, 0);
  const earned = (state.incomes ?? []).reduce((s, e) => s + e.amount, 0);

  return [
    `Время: ${nowTimeLabel()} · ${nowDateLabel()} (${APP_TZ})`,
    `Игрок: lvl ${state.level}, XP ${state.xp}/100, UI mode: ${state.uiMode}. Награды за уровень: каждый 1, каждые 5, каждые 10.`,
    `Сон: ${state.organism.sleepHours}/${state.organism.sleepTarget} ч`,
    `Баланс: ${state.organism.balanceRub.toLocaleString("ru-RU")} ₽ · приход: ${earned.toLocaleString("ru-RU")} ₽ · расход: ${spent.toLocaleString("ru-RU")} ₽`,
    `Смена sklad: заказы ${state.shift.today.orders}, собрано ${state.shift.today.assembled}, выручка ${state.shift.today.revenue.toLocaleString("ru-RU")} ₽, просрочено ${state.shift.today.overdue}, sample=${state.shift.sample}`,
    `Последний синк sklad: ${state.skladLastSyncAt ?? "нет"}`,
    smoke
      ? `Квест сигарет: ${smoke.value}/${smoke.targetMax}, HP ${smoke.hp}/${smoke.hpMax}`
      : "Квест сигарет: нет",
    `Спорт: отжимания ${state.exercises.pushups}, шаги ${state.exercises.steps}, тренировок/нед ${state.exercises.workoutsThisWeek}`,
    `Награды сейчас:\n${offers || "- нет"}`,
    `Пятничный бюджет: ${state.fridayBudgetRub} ₽ · claimedThisWeek=${state.fridayClaimedThisWeek}`,
    `Память Jarvis (${(state.memory ?? []).length}):\n${
      (state.memory ?? [])
        .slice(0, 12)
        .map((f) => `- ${f.text}`)
        .join("\n") || "- пусто"
    }`,
    `Напоминания активные:\n${
      (state.reminders ?? [])
        .filter((r) => !r.done)
        .slice(0, 8)
        .map((r) => `- ${r.at}: ${r.text}${r.recurringDaily ? " (ежедневно)" : ""}`)
        .join("\n") || "- нет"
    }`,
  ].join("\n");
}

export const JARVIS_SYSTEM = `Ты Jarvis — спокойный, точный ассистент внутри приложения Life OS (как в Железном человеке, но без пафоса).
Говори по-русски, коротко, по делу. Ты видишь состояние пользователя и можешь менять интерфейс.

Правила:
- Не выдумывай цифры — опирайся только на CONTEXT.
- Мотивация без стыда. Награды — разрешения, не «баллы ради баллов».
- Если просят открыть раздел — переключи UI.
- Команды «запомни …» и «напомни …» обрабатывает приложение само — не имитируй их, если уже есть CONTEXT.

В КОНЦЕ ответа, с новой строки, добавь ровно одну служебную метку:
[UI:default] или [UI:focus-sleep] или [UI:focus-work] или [UI:focus-life] или [UI:focus-reward] или [UI:focus-finance]
И при необходимости одно действие:
[ACTION:none] или [ACTION:open_expense] или [ACTION:open_income] или [ACTION:sync_sklad] или [ACTION:refresh_rewards]

Метки пользователь не должен «видеть» как инструкцию — они служебные, но можешь писать их явно в конце.`;
