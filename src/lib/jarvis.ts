import type { AppState, UiMode } from "../types";

export type JarvisResult = {
  reply: string;
  uiMode?: UiMode;
};

function isFriday(d = new Date()): boolean {
  return d.getDay() === 5;
}

export function morningBrief(state: AppState): string {
  const sleepPct = Math.round(
    (state.organism.sleepHours / state.organism.sleepTarget) * 100,
  );
  const smoke = state.quests.find((q) => q.kind === "cigarettes");
  return [
    "Jarvis на связи.",
    `Сон ${state.organism.sleepHours} / ${state.organism.sleepTarget} ч (${sleepPct}%). Баланс ${state.organism.balanceRub.toLocaleString("ru-RU")} ₽.`,
    `Смена: ${state.shift.today.orders} заказов · выручка ${state.shift.today.revenue.toLocaleString("ru-RU")} ₽.`,
    smoke
      ? `Квест сигарет: ${smoke.value} / ${smoke.targetMax} сегодня.`
      : "",
    isFriday()
      ? "Сегодня пятница — доступен бюджет 5 000 ₽ на себя в блоке Жизнь."
      : "Награды формирую в блоке Жизнь по прогрессу.",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function answerJarvis(question: string, state: AppState): JarvisResult {
  const q = question.trim().toLowerCase();
  if (!q) {
    return { reply: "Скажи: сон, работа, жизнь, награда, финансы или расход." };
  }

  if (q.includes("сон") || q.includes("спал")) {
    return {
      uiMode: "focus-sleep",
      reply: `Сон сейчас ${state.organism.sleepHours} ч из ${state.organism.sleepTarget}. Интерфейс сузил на сон. Цель — дотянуть бар до 8ч. Часы + сайт подтянут цифру автоматически позже.`,
    };
  }
  if (q.includes("работ") || q.includes("смен") || q.includes("продаж")) {
    return {
      uiMode: "focus-work",
      reply: `Переключаю на работу. Смена: ${state.shift.today.assembled}/${state.shift.today.orders} собрано, выручка ${state.shift.today.revenue.toLocaleString("ru-RU")} ₽, просрочек ${state.shift.today.overdue}. Данные — образец из sklad-vs-ozon.`,
    };
  }
  if (q.includes("наград") || q.includes("дот") || q.includes("пятниц")) {
    const offers = state.rewardOffers
      .filter((r) => !state.claimedRewardIds.includes(r.id))
      .map((r) => r.title)
      .join("; ");
    return {
      uiMode: "focus-reward",
      reply: `Награды живут в Жизни. Сейчас на выбор: ${offers || "пусто — копи прогресс"}. Система предлагает варианты по целям и состоянию. Пятничные 5т₽ — отдельный ритуал.`,
    };
  }
  if (q.includes("финанс") || q.includes("баланс") || q.includes("трат") || q.includes("расход")) {
    const spent = state.expenses.reduce((s, e) => s + e.amount, 0);
    return {
      uiMode: "focus-finance",
      reply: `Баланс ${state.organism.balanceRub.toLocaleString("ru-RU")} ₽. Трат в ленте на ${spent.toLocaleString("ru-RU")} ₽. Могу открыть быстрый расход — кнопка «+ расход» в Жизни имитирует уведомление телефона.`,
    };
  }
  if (q.includes("жизн") || q.includes("сигарет") || q.includes("квест") || q.includes("спорт")) {
    const smoke = state.quests.find((qst) => qst.kind === "cigarettes");
    return {
      uiMode: "focus-life",
      reply: `Блок Жизнь — игровой: HP квестов, спорт, рецепты, кошелёк. ${
        smoke
          ? `Сигареты сегодня ${smoke.value}/${smoke.targetMax}, HP квеста ${smoke.hp}/${smoke.hpMax}.`
          : ""
      }`,
    };
  }
  if (q.includes("интерфейс") || q.includes("сброс") || q.includes("домой") || q.includes("обычн")) {
    return {
      uiMode: "default",
      reply: "Вернул обычный интерфейс. Три блока на месте.",
    };
  }
  if (q.includes("привет") || q.includes("джарвис")) {
    return {
      reply: "Слушаю. Могу сузить интерфейс под сон, работу, жизнь, награду или финансы — просто скажи слово.",
    };
  }

  return {
    reply: `Принял: «${question.trim()}». Команды-режимы: сон / работа / жизнь / награда / финансы / сброс.`,
  };
}
