export type HealthImport = {
  sleepHours?: number;
  steps?: number;
  sleepMissing?: boolean;
  stepsMissing?: boolean;
};

function cleanRaw(raw: string | null): string | undefined {
  if (raw == null) return undefined;
  const text = raw.replace(/\u00a0/g, " ").trim();
  return text === "" ? undefined : text;
}

function parsePlainNumber(raw: string): number | undefined {
  const compact = raw.replace(/\s/g, "").replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(compact)) return undefined;
  const n = Number(compact);
  return Number.isFinite(n) ? n : undefined;
}

/** Steps may arrive as 5450, 5 450, or 5,450. */
export function parseSteps(raw: string | null): number | undefined {
  const text = cleanRaw(raw);
  if (!text) return undefined;
  const digits = text.replace(/[^\d]/g, "");
  if (!digits) return undefined;
  const n = Number(digits);
  return Number.isFinite(n) ? n : undefined;
}

function hoursFromClock(text: string): number | undefined {
  const match = text.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return undefined;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3] ?? 0);
  if (minutes > 59 || seconds > 59) return undefined;
  return hours + minutes / 60 + seconds / 3600;
}

function hoursFromWords(text: string): number | undefined {
  const hourMatch = text.match(
    /(\d+(?:[.,]\d+)?)\s*(?:часов|часа|час|ч|hours|hour|hrs|hr|h)(?![A-Za-zА-Яа-я])/i,
  );
  const minMatch = text.match(
    /(\d+(?:[.,]\d+)?)\s*(?:минуты|минута|минут|мин|м|minutes|minute|mins|min|m)(?![A-Za-zА-Яа-я])/i,
  );
  if (!hourMatch && !minMatch) return undefined;
  const hours = hourMatch ? Number(hourMatch[1].replace(",", ".")) : 0;
  const minutes = minMatch ? Number(minMatch[1].replace(",", ".")) : 0;
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return undefined;
  return hours + minutes / 60;
}

/** Sleep may arrive as hours, minutes, seconds, or a clock duration. */
export function normalizeSleepHours(value: number): number {
  if (value > 24 * 60) return Math.round((value / 3600) * 10) / 10;
  if (value > 24) return Math.round((value / 60) * 10) / 10;
  return Math.round(value * 10) / 10;
}

export function parseSleepHours(raw: string | null): number | undefined {
  const text = cleanRaw(raw);
  if (!text) return undefined;

  const clock = hoursFromClock(text);
  if (clock != null) return Math.round(clock * 10) / 10;

  const words = hoursFromWords(text);
  if (words != null) return Math.round(words * 10) / 10;

  const leftover = text.replace(/[^\d.,\s-]/g, " ").trim();
  if ((leftover.match(/\d+(?:[.,]\d+)?/g) ?? []).length !== 1) return undefined;
  const numeric = parsePlainNumber(leftover);
  if (numeric == null || numeric < 0) return undefined;
  return normalizeSleepHours(numeric);
}

export function readHealthParams(
  search = window.location.search,
): HealthImport | null {
  const q = new URLSearchParams(search);
  const hasSleep = q.has("sleep");
  const hasSteps = q.has("steps");
  if (!hasSleep && !hasSteps) return null;

  const sleepHours = parseSleepHours(q.get("sleep"));
  const steps = parseSteps(q.get("steps"));
  const out: HealthImport = {};

  if (sleepHours != null) {
    out.sleepHours = Math.min(24, Math.max(0, sleepHours));
  } else if (hasSleep) {
    out.sleepMissing = true;
  }

  if (steps != null && steps >= 0) {
    out.steps = Math.round(steps);
  } else if (hasSteps) {
    out.stepsMissing = true;
  }

  if (
    out.sleepHours == null &&
    out.steps == null &&
    !out.sleepMissing &&
    !out.stepsMissing
  ) {
    return null;
  }
  return out;
}

export function clearHealthParams() {
  const url = new URL(window.location.href);
  url.searchParams.delete("sleep");
  url.searchParams.delete("steps");
  const next = `${url.pathname}${url.search}${url.hash}`;
  window.history.replaceState({}, "", next);
}

export function healthImportNote(input: HealthImport): string {
  const parts: string[] = [];
  if (input.sleepHours != null) {
    parts.push(`сон ${input.sleepHours} ч`);
  } else if (input.sleepMissing) {
    parts.push("сон не пришёл");
  }
  if (input.steps != null) {
    parts.push(`шаги ${input.steps.toLocaleString("ru-RU")}`);
  } else if (input.stepsMissing) {
    parts.push("шаги не пришли");
  }
  if (!parts.length) return "Нечего импортировать";
  if (input.sleepMissing && input.steps != null) {
    return `С часов пришли только шаги: ${input.steps.toLocaleString("ru-RU")}. Сон пустой — в ярлыке sleep должен быть числом часов, например 7.5.`;
  }
  return `С часов: ${parts.join(" · ")}`;
}

export const HEALTH_SHORTCUT_URL =
  "https://balbarovs228-sys.github.io/934/?sleep=SLEEP_HOURS&steps=STEPS";
