import { format, subDays } from "date-fns";

export function todayKey(d = new Date()): string {
  return format(d, "yyyy-MM-dd");
}

export function yesterdayKey(d = new Date()): string {
  return format(subDays(d, 1), "yyyy-MM-dd");
}

export function labelRu(iso: string): string {
  const [y, m, day] = iso.split("-").map(Number);
  return new Date(y, m - 1, day).toLocaleDateString("ru-RU", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function daysUntil(iso: string): number {
  const target = new Date(iso + "T00:00:00");
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 86400000));
}

export function formatMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h <= 0) return `${m}м`;
  return `${h}ч ${m}м`;
}
