import type { AppState, DayStats, RewardDef } from "../types";
import { bossHpPercent, damagePercent } from "./rules";
import { daysUntil, formatMinutes } from "./dates";

export function morningBrief(
  state: AppState,
  yesterday: DayStats,
  unlocked: RewardDef[],
): string {
  const dmg = damagePercent(
    state.campaign.currentRub,
    state.campaign.targetRub,
  );
  const hp = bossHpPercent(
    state.campaign.currentRub,
    state.campaign.targetRub,
  );
  const left = daysUntil(state.campaign.deadline);
  const timeRewards = unlocked.filter((r) => r.kind === "time");
  const rewardLine =
    timeRewards.length > 0
      ? `Награда доступна: ${timeRewards.map((r) => r.title).join(", ")}. Можно забирать.`
      : "Вчерашний удар слабый для time-награды. Сегодня один чистый удар — и вечер снова твой.";

  return [
    `Доброе утро. Я Jarvis, на связи.`,
    `Босс «${state.campaign.title}»: снято ${dmg}% HP, осталось ${hp}% · до дедлайна ${left} дн.`,
    `Вчера: телефон ${formatMinutes(yesterday.phoneMinutes)}, отжимания ${yesterday.pushups}, чтение ${yesterday.pagesRead} стр., код ${formatMinutes(yesterday.codingMinutes)}, фонд +${yesterday.fundDeposit.toLocaleString("ru-RU")} ₽.`,
    rewardLine,
  ].join("\n\n");
}

export function answerJarvis(question: string, state: AppState): string {
  const q = question.trim().toLowerCase();
  const dmg = damagePercent(
    state.campaign.currentRub,
    state.campaign.targetRub,
  );
  const left = daysUntil(state.campaign.deadline);
  const needPerWeek = Math.ceil(
    Math.max(0, state.campaign.targetRub - state.campaign.currentRub) /
      Math.max(1, left / 7),
  );

  if (!q) {
    return "Скажи, что нужно: бриф, Китай, награда, работа или план на день.";
  }
  if (q.includes("китай") || q.includes("фонд") || q.includes("босс")) {
    return `Кампания «${state.campaign.title}»: ${state.campaign.currentRub.toLocaleString("ru-RU")} / ${state.campaign.targetRub.toLocaleString("ru-RU")} ₽ (${dmg}%). До августа ~${left} дн. Чтобы успеть, ориентир ~${needPerWeek.toLocaleString("ru-RU")} ₽ в неделю в фонд. Каждый перевод — прямой урон боссу.`;
  }
  if (q.includes("дот") || q.includes("наград") || q.includes("игр")) {
    return `Награды в Life OS — это разрешение, не баллы. Время (Дота) открывается за вчерашний удар. Вещи (кофемашина и т.п.) — за этапы фонда. Я не уговариваю «ещё чуть-чуть»: либо правило выполнено, либо нет.`;
  }
  if (q.includes("работ")) {
    return `Рабочий фокус сейчас: «${state.work.focus}». Открыто задач: ${state.work.openTasks.length}. Вчера кода ${formatMinutes(state.work.codingMinutesYesterday)}. Держи один главный удар на смене — остальное в backlog.`;
  }
  if (q.includes("план") || q.includes("сегодня")) {
    return `План на сегодня: 1) один подход к телу, 2) одна сессия чтения, 3) перевод в фонд Китай, если есть свободные деньги. Телефон — под лимитом. Вечером — только заслуженная награда.`;
  }
  if (q.includes("привет") || q.includes("джарвис")) {
    return `На связи. Могу разобрать вчера, посчитать Китай, сказать про награду или собрать план дня.`;
  }
  return `Принял: «${question.trim()}». Коротко по системе — три блока: рейд/награда, работа, жизнь. Спроси про Китай, награду, работу или план — отвечу предметно.`;
}
