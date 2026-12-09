/** User timezone: Asia/Chita (UTC+9) */
export const APP_TZ = "Asia/Chita";

function partsInTz(d = new Date(), timeZone = APP_TZ) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    weekday: "short",
  });
  const map: Record<string, string> = {};
  for (const p of fmt.formatToParts(d)) {
    if (p.type !== "literal") map[p.type] = p.value;
  }
  return map;
}

export function todayKey(d = new Date()): string {
  const p = partsInTz(d);
  return `${p.year}-${p.month}-${p.day}`;
}

export function yesterdayKey(d = new Date()): string {
  return todayKey(new Date(d.getTime() - 86400000));
}

export function nowTimeLabel(d = new Date()): string {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: APP_TZ,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(d);
}

export function nowDateLabel(d = new Date()): string {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: APP_TZ,
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

export function labelRu(iso: string): string {
  const [y, m, day] = iso.split("-").map(Number);
  // noon UTC avoids DST edge; Chita has no DST
  const dt = new Date(Date.UTC(y, m - 1, day, 12));
  return dt.toLocaleDateString("ru-RU", {
    timeZone: APP_TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function daysUntil(iso: string): number {
  const today = todayKey();
  const t = Date.parse(`${today}T00:00:00+09:00`);
  const target = Date.parse(`${iso}T00:00:00+09:00`);
  return Math.max(0, Math.ceil((target - t) / 86400000));
}

export function formatMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h <= 0) return `${m}м`;
  return `${h}ч ${m}м`;
}
