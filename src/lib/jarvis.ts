import type { AppState, UiMode } from "../types";
import { APP_TZ, nowDateLabel, nowTimeLabel } from "./dates";
import { buildSystemOffers } from "./rewards";
import { buildJarvisContext } from "./jarvisContext";
import { extractRemember, extractReminder } from "./memory";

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
    "Скажи: бриф, сон, работа, жизнь, награда, финансы, синк, расход. Или: «запомни …», «напомни через 10 мин …».",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export type MemoryCommand =
  | { kind: "remember"; text: string }
  | {
      kind: "remind";
      text: string;
      at: Date;
      recurringDaily: boolean;
      priority: "low" | "normal" | "high";
    }
  | { kind: "list_memory" }
  | { kind: "list_reminders" }
  | null;

/** Structured memory/reminder commands — handled before LLM */
export function parseMemoryCommand(question: string): MemoryCommand {
  const q = question.trim();
  if (!q) return null;

  if (/^(память|что ты помнишь|что помнишь)/i.test(q)) {
    return { kind: "list_memory" };
  }
  if (/^(напоминания|мои напоминания|что напомнить)/i.test(q)) {
    return { kind: "list_reminders" };
  }

  const remember = extractRemember(q);
  if (remember) return { kind: "remember", text: remember };

  const remind = extractReminder(q);
  if (remind) {
    return {
      kind: "remind",
      text: remind.text,
      at: remind.at,
      recurringDaily: remind.recurringDaily,
      priority: remind.priority,
    };
  }
  return null;
}

export function formatWhenChita(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: APP_TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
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
      reply: `Награды в Жизни. Сейчас: ${offers.join("; ") || "пусто — нужен прогресс"}. За уровень: каждый 1, каждые 5 и каждые 10. Пятница = 5 000 ₽ на себя.`,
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

  if (/^(память|что ты помнишь|что помнишь)/i.test(q)) {
    const mem = state.memory ?? [];
    return {
      reply: mem.length
        ? `Помню:\n${mem
            .slice(0, 20)
            .map((f, i) => `${i + 1}. ${f.text}`)
            .join("\n")}`
        : "Память пустая. Скажи: «запомни: …».",
    };
  }

  if (/^(напоминания|мои напоминания)/i.test(q)) {
    const rem = (state.reminders ?? []).filter((r) => !r.done);
    return {
      reply: rem.length
        ? `Активные напоминания:\n${rem
            .map(
              (r) =>
                `· ${formatWhenChita(r.at)} — ${r.text}${r.recurringDaily ? " (ежедневно)" : ""}`,
            )
            .join("\n")}`
        : "Напоминаний нет. Пример: «напомни через 10 минут проверить сборку».",
    };
  }

  return {
    reply: `Принял: «${question.trim()}». Пока локальный режим. Подключи LLM в настройках Jarvis. Команды: бриф / сон / работа / жизнь / награда / финансы / синк / расход / запомни / напомни.`,
    uiMode: detectUiFromQuestion(q),
  };
}

export function stripAndValidateUi(mode?: string): UiMode | undefined {
  if (!mode) return undefined;
  return UI_MODES.includes(mode as UiMode) ? (mode as UiMode) : undefined;
}
