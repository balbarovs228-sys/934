import type { AppState, UiMode } from "../types";
import { APP_TZ, nowDateLabel, nowTimeLabel } from "./dates";
import { buildSystemOffers } from "./rewards";
import { buildJarvisContext } from "./jarvisContext";

export type JarvisAction =
  | "none"
  | "open_expense"
  | "open_income"
  | "sync_sklad"
  | "refresh_rewards";

export type JarvisResult = {
  reply: string;
  uiMode?: UiMode;
  action?: JarvisAction;
};

const UI_MODES: UiMode[] = [
  "default",
  "focus-sleep",
  "focus-work",
  "focus-life",
  "focus-reward",
  "focus-finance",
];

function isFriday(d = new Date()): boolean {
  // Friday in Asia/Chita
  const wd = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TZ,
    weekday: "short",
  }).format(d);
  return wd === "Fri";
}

export function morningBrief(state: AppState): string {
  const sleepPct = Math.round(
    (state.organism.sleepHours / state.organism.sleepTarget) * 100,
  );
  const smoke = state.quests.find((q) => q.kind === "cigarettes");
  return [
    `Jarvis на связи · ${nowTimeLabel()} (${APP_TZ}).`,
    `Сон ${state.organism.sleepHours} / ${state.organism.sleepTarget} ч (${sleepPct}%). Баланс ${state.organism.balanceRub.toLocaleString("ru-RU")} ₽.`,
    `Смена: ${state.shift.today.orders} заказов · собрано ${state.shift.today.assembled} · выручка ${state.shift.today.revenue.toLocaleString("ru-RU")} ₽${state.shift.sample ? " · sample" : ""}.`,
    smoke
      ? `Квест сигарет: ${smoke.value} / ${smoke.targetMax} · HP ${smoke.hp}.`
      : "",
    isFriday()
      ? "Пятница: бюджет 5 000 ₽ на себя доступен в Жизни."
      : "Награды собираю в блоке Жизнь по прогрессу.",
    "Скажи: бриф, сон, работа, жизнь, награда, финансы, синк, расход — или спроси свободно.",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function parseJarvisMeta(raw: string): JarvisResult {
  let uiMode: UiMode | undefined;
  let action: JarvisAction | undefined = "none";
  let reply = raw;

  const uiMatch = raw.match(/\[UI:(default|focus-sleep|focus-work|focus-life|focus-reward|focus-finance)\]/i);
  if (uiMatch) {
    uiMode = uiMatch[1].toLowerCase() as UiMode;
    reply = reply.replace(uiMatch[0], "");
  }

  const actMatch = raw.match(
    /\[ACTION:(none|open_expense|open_income|sync_sklad|refresh_rewards)\]/i,
  );
  if (actMatch) {
    action = actMatch[1].toLowerCase() as JarvisAction;
    reply = reply.replace(actMatch[0], "");
  }

  reply = reply.replace(/\n{3,}/g, "\n\n").trim();
  return { reply, uiMode, action };
}

function detectUiFromQuestion(q: string): UiMode | undefined {
  if (/сон|спал|высп/.test(q)) return "focus-sleep";
  if (/работ|смен|продаж|склад|sklad/.test(q)) return "focus-work";
  if (/наград|дот|пятниц|лут/.test(q)) return "focus-reward";
  if (/финанс|баланс|трат|расход|деньг/.test(q)) return "focus-finance";
  if (/жизн|сигарет|квест|спорт|рецепт/.test(q)) return "focus-life";
  if (/сброс|домой|обычн|интерфейс/.test(q)) return "default";
  return undefined;
}

/** Local brain — works offline without API key */
export function answerJarvisLocal(
  question: string,
  state: AppState,
): JarvisResult {
  const q = question.trim().toLowerCase();
  if (!q) {
    return {
      reply: "Слушаю. Бриф, сон, работа, жизнь, награда, финансы, синк или расход.",
    };
  }

  if (/бриф|статус|как дела|сводка/.test(q)) {
    return { reply: morningBrief(state), uiMode: "default", action: "none" };
  }

  if (/синк|синхрон|обнов.*смен|sklad/.test(q)) {
    return {
      uiMode: "focus-work",
      action: "sync_sklad",
      reply: `Запускаю синк sklad-vs-ozon. Сейчас в памяти: ${state.shift.today.assembled}/${state.shift.today.orders}, выручка ${state.shift.today.revenue.toLocaleString("ru-RU")} ₽. Если упрёмся в login — нужен /api/life-os/shift или токен в блоке Работа.`,
    };
  }

  if (/приход|зарплат|зп\b|аванс|доход/.test(q)) {
    return {
      uiMode: "focus-finance",
      action: "open_income",
      reply: `Открываю приход. Баланс ${state.organism.balanceRub.toLocaleString("ru-RU")} ₽. Можно зачислить ЗП или подработку.`,
    };
  }

  if (/расход|кошел|уведомл/.test(q) && !/баланс|трат/.test(q)) {
    return {
      uiMode: "focus-finance",
      action: "open_expense",
      reply: `Открываю быстрый расход. Баланс сейчас ${state.organism.balanceRub.toLocaleString("ru-RU")} ₽.`,
    };
  }

  const ui = detectUiFromQuestion(q);

  if (ui === "focus-sleep") {
    return {
      uiMode: ui,
      reply: `Сон ${state.organism.sleepHours} из ${state.organism.sleepTarget} ч. Интерфейс на сне. Цель — 8 часов; Mi Fitness → Apple Здоровье подключим отдельно.`,
    };
  }
  if (ui === "focus-work") {
    return {
      uiMode: ui,
      reply: `Работа/смена: собрано ${state.shift.today.assembled}/${state.shift.today.orders}, отправления ${state.shift.today.shipments}, выручка ${state.shift.today.revenue.toLocaleString("ru-RU")} ₽, просрочено ${state.shift.today.overdue}. ${state.shift.sample ? "Пока sample — жми синк в Работе." : "Данные после синка."}`,
    };
  }
  if (ui === "focus-reward") {
    const offers = buildSystemOffers(state)
      .filter((r) => !state.claimedRewardIds.includes(r.id))
      .map((r) => r.title);
    return {
      uiMode: ui,
      action: "refresh_rewards",
      reply: `Награды в Жизни. Сейчас: ${offers.join("; ") || "пусто — нужен прогресс"}. Пятница = 5 000 ₽ на себя.`,
    };
  }
  if (ui === "focus-finance") {
    const spent = state.expenses.reduce((s, e) => s + e.amount, 0);
    const earned = (state.incomes ?? []).reduce((s, e) => s + e.amount, 0);
    return {
      uiMode: ui,
      reply: `Баланс ${state.organism.balanceRub.toLocaleString("ru-RU")} ₽. Приход ${earned.toLocaleString("ru-RU")} ₽ · расход ${spent.toLocaleString("ru-RU")} ₽. Скажи «приход» или «расход».`,
    };
  }
  if (ui === "focus-life") {
    const smoke = state.quests.find((qst) => qst.kind === "cigarettes");
    return {
      uiMode: ui,
      reply: `Жизнь: игровой блок. ${
        smoke
          ? `Сигареты ${smoke.value}/${smoke.targetMax}, HP ${smoke.hp}/${smoke.hpMax}. `
          : ""
      }Спорт: ${state.exercises.pushups} отжиманий, ${state.exercises.steps} шагов.`,
    };
  }
  if (ui === "default" && /сброс|домой|обычн|интерфейс/.test(q)) {
    return { uiMode: "default", reply: "Обычный интерфейс. Три блока на месте." };
  }
  if (/привет|джарвис|jarvis/.test(q)) {
    return {
      reply: `На связи. ${nowDateLabel()}. Могу бриф, сменить UI, открыть расход или запустить синк смены.`,
    };
  }
  if (/контекст|что видишь|данные/.test(q)) {
    return { reply: buildJarvisContext(state) };
  }

  return {
    reply: `Принял: «${question.trim()}». Пока локальный режим. Подключи LLM-ключ в настройках Jarvis для свободного диалога. Команды: бриф / сон / работа / жизнь / награда / финансы / синк / расход.`,
    uiMode: detectUiFromQuestion(q),
  };
}

export function stripAndValidateUi(mode?: string): UiMode | undefined {
  if (!mode) return undefined;
  return UI_MODES.includes(mode as UiMode) ? (mode as UiMode) : undefined;
}
