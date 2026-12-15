import type { MemoryFact, Reminder } from "../types";
import { APP_TZ } from "./dates";

export function rememberFact(
  facts: MemoryFact[],
  text: string,
): MemoryFact[] {
  const clean = text.trim();
  if (!clean) return facts;
  const fact: MemoryFact = {
    id: `mem-${Date.now()}`,
    text: clean,
    at: new Date().toISOString(),
  };
  return [fact, ...facts].slice(0, 80);
}

export function forgetFact(facts: MemoryFact[], id: string): MemoryFact[] {
  return facts.filter((f) => f.id !== id);
}

/** Parse "запомни: ..." / "запомни что ..." */
export function extractRemember(q: string): string | null {
  const m =
    q.match(/^запомни[:\s]+(.+)$/i) ||
    q.match(/^запомни(?:\s+что)?\s+(.+)$/i);
  return m?.[1]?.trim() || null;
}

export type ParsedReminder = {
  text: string;
  at: Date;
  recurringDaily: boolean;
  priority: Reminder["priority"];
};

/** Parse simple reminders in Chita-local intent */
export function extractReminder(q: string): ParsedReminder | null {
  const lower = q.trim();
  const priority: Reminder["priority"] = /срочно|важно|critical/i.test(lower)
    ? "high"
    : "normal";

  // напомни каждый день в HH ...
  let m = lower.match(
    /^напомни\s+каждый\s+день\s+в\s+(\d{1,2})(?::(\d{2}))?\s+(.+)$/i,
  );
  if (m) {
    const hh = Number(m[1]);
    const mm = Number(m[2] || "0");
    const text = m[3].trim();
    const at = todayOrTomorrowAtChita(hh, mm);
    return { text, at, recurringDaily: true, priority };
  }

  // напомни через N часов/минут ...
  m = lower.match(
    /^напомни\s+через\s+(\d+)\s*(час(?:а|ов)?|ч|минут(?:у|ы)?|мин)\s+(.+)$/i,
  );
  if (m) {
    const n = Number(m[1]);
    const unit = m[2].toLowerCase();
    const text = m[3].trim();
    const at = new Date();
    if (unit.startsWith("ч")) at.setHours(at.getHours() + n);
    else at.setMinutes(at.getMinutes() + n);
    return { text, at, recurringDaily: false, priority };
  }

  // напомни завтра в HH[:MM] ...
  m = lower.match(
    /^напомни\s+завтра\s+в\s+(\d{1,2})(?::(\d{2}))?\s+(.+)$/i,
  );
  if (m) {
    const hh = Number(m[1]);
    const mm = Number(m[2] || "0");
    const text = m[3].trim();
    const at = tomorrowAtChita(hh, mm);
    return { text, at, recurringDaily: false, priority };
  }

  // напомни в HH[:MM] ... (сегодня, если ещё не прошло — иначе завтра)
  m = lower.match(/^напомни\s+в\s+(\d{1,2})(?::(\d{2}))?\s+(.+)$/i);
  if (m) {
    const hh = Number(m[1]);
    const mm = Number(m[2] || "0");
    const text = m[3].trim();
    const at = todayOrTomorrowAtChita(hh, mm);
    return { text, at, recurringDaily: false, priority };
  }

  return null;
}

function chitaParts(d = new Date()) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const map: Record<string, string> = {};
  for (const p of fmt.formatToParts(d)) {
    if (p.type !== "literal") map[p.type] = p.value;
  }
  return map;
}

function atChitaDate(y: number, m: number, d: number, hh: number, mm: number) {
  // Chita is UTC+9 year-round
  return new Date(Date.UTC(y, m - 1, d, hh - 9, mm, 0));
}

function todayOrTomorrowAtChita(hh: number, mm: number) {
  const p = chitaParts();
  const y = Number(p.year);
  const mo = Number(p.month);
  const d = Number(p.day);
  let at = atChitaDate(y, mo, d, hh, mm);
  if (at.getTime() <= Date.now() + 30_000) {
    at = new Date(at.getTime() + 86400000);
  }
  return at;
}

function tomorrowAtChita(hh: number, mm: number) {
  const p = chitaParts();
  const base = atChitaDate(Number(p.year), Number(p.month), Number(p.day), hh, mm);
  return new Date(base.getTime() + 86400000);
}

export function addReminder(
  list: Reminder[],
  text: string,
  at: Date,
  priority: Reminder["priority"] = "normal",
  recurringDaily = false,
): Reminder[] {
  const row: Reminder = {
    id: `rem-${Date.now()}`,
    text: text.trim(),
    at: at.toISOString(),
    priority,
    recurringDaily,
    done: false,
  };
  return [row, ...list].slice(0, 100);
}

export function dueReminders(list: Reminder[], now = Date.now()): Reminder[] {
  return list.filter((r) => !r.done && Date.parse(r.at) <= now);
}

export function markReminderDone(
  list: Reminder[],
  id: string,
): Reminder[] {
  return list.map((r) => {
    if (r.id !== id) return r;
    if (r.recurringDaily) {
      const next = new Date(Date.parse(r.at) + 86400000);
      // bump until in future
      while (next.getTime() <= Date.now()) next.setDate(next.getDate() + 1);
      return { ...r, at: next.toISOString(), done: false };
    }
    return { ...r, done: true };
  });
}
