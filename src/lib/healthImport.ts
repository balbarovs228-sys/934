export type HealthImport = {
  sleepHours?: number;
  steps?: number;
};

function parseNum(raw: string | null): number | undefined {
  if (raw == null || raw.trim() === "") return undefined;
  const n = Number(raw.replace(",", ".").replace(/\s/g, ""));
  return Number.isFinite(n) ? n : undefined;
}

/** Sleep may arrive as hours, minutes, or seconds from Shortcuts. */
export function normalizeSleepHours(value: number): number {
  if (value > 24 * 60) return Math.round((value / 3600) * 10) / 10;
  if (value > 24) return Math.round((value / 60) * 10) / 10;
  return Math.round(value * 10) / 10;
}

export function readHealthParams(
  search = window.location.search,
): HealthImport | null {
  const q = new URLSearchParams(search);
  const sleepRaw = parseNum(q.get("sleep"));
  const stepsRaw = parseNum(q.get("steps"));
  if (sleepRaw == null && stepsRaw == null) return null;

  const out: HealthImport = {};
  if (sleepRaw != null && sleepRaw >= 0) {
    out.sleepHours = Math.min(24, Math.max(0, normalizeSleepHours(sleepRaw)));
  }
  if (stepsRaw != null && stepsRaw >= 0) {
    out.steps = Math.round(stepsRaw);
  }
  return out.sleepHours == null && out.steps == null ? null : out;
}

export function clearHealthParams() {
  const url = new URL(window.location.href);
  url.searchParams.delete("sleep");
  url.searchParams.delete("steps");
  const next = `${url.pathname}${url.search}${url.hash}`;
  window.history.replaceState({}, "", next);
}

export const HEALTH_SHORTCUT_URL =
  "https://balbarovs228-sys.github.io/934/?sleep=SLEEP_HOURS&steps=STEPS";
