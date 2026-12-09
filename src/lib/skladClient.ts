import type { ShiftAnalytics } from "../types";

/** Same shape as sklad-vs-ozon `AnalyticsSnapshot` /api/demo/analytics */
export type SkladAnalyticsPayload = {
  updatedAt?: string;
  sample?: boolean;
  today: {
    orders: number;
    assembled: number;
    shipments: number;
    revenue: number;
    avgAssembleMin: number;
    overdue: number;
  };
  funnel: { label: string; value: number; tone: "warn" | "work" | "ok" | "done" }[];
  hourly: { hour: string; orders: number; assembled: number }[];
  topSku: { name: string; qty: number; share: number }[];
  staff?: { name: string; assembled: number; rate: number }[];
};

export type SkladSyncConfig = {
  /** Full URL to analytics JSON endpoint */
  url: string;
  /** Optional Bearer / API token (stored only in localStorage) */
  token: string;
};

export const DEFAULT_SKLAD_URL =
  "https://sklad-vs-ozon.ru/api/life-os/shift";

export function loadSkladConfig(): SkladSyncConfig {
  try {
    const raw = localStorage.getItem("life-os-sklad-config");
    if (!raw) return { url: DEFAULT_SKLAD_URL, token: "" };
    const parsed = JSON.parse(raw) as Partial<SkladSyncConfig>;
    return {
      url: parsed.url?.trim() || DEFAULT_SKLAD_URL,
      token: parsed.token?.trim() || "",
    };
  } catch {
    return { url: DEFAULT_SKLAD_URL, token: "" };
  }
}

export function saveSkladConfig(cfg: SkladSyncConfig) {
  localStorage.setItem(
    "life-os-sklad-config",
    JSON.stringify({
      url: cfg.url.trim(),
      token: cfg.token.trim(),
    }),
  );
}

function isPayload(x: unknown): x is SkladAnalyticsPayload {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return typeof o.today === "object" && o.today !== null && Array.isArray(o.funnel);
}

/** Accept direct snapshot or `{ data: snapshot }` wrappers */
function unwrap(json: unknown): SkladAnalyticsPayload {
  if (isPayload(json)) return json;
  if (json && typeof json === "object" && "data" in json) {
    const inner = (json as { data: unknown }).data;
    if (isPayload(inner)) return inner;
  }
  throw new Error(
    "Ответ не похож на аналитику sklad-vs-ozon (нужны today + funnel).",
  );
}

export function toShiftAnalytics(
  payload: SkladAnalyticsPayload,
): ShiftAnalytics {
  return {
    updatedAt: payload.updatedAt || new Date().toISOString(),
    sample: Boolean(payload.sample),
    today: {
      orders: Number(payload.today.orders) || 0,
      assembled: Number(payload.today.assembled) || 0,
      shipments: Number(payload.today.shipments) || 0,
      revenue: Number(payload.today.revenue) || 0,
      avgAssembleMin: Number(payload.today.avgAssembleMin) || 0,
      overdue: Number(payload.today.overdue) || 0,
    },
    funnel: payload.funnel ?? [],
    hourly: payload.hourly ?? [],
    topSku: payload.topSku ?? [],
  };
}

export async function fetchSkladAnalytics(
  cfg: SkladSyncConfig,
): Promise<ShiftAnalytics> {
  if (!cfg.url.trim()) {
    throw new Error("Укажи URL API аналитики sklad-vs-ozon.");
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (cfg.token) {
    headers.Authorization = `Bearer ${cfg.token}`;
    headers["X-Life-OS-Token"] = cfg.token;
  }

  const res = await fetch(cfg.url.trim(), {
    method: "GET",
    headers,
    credentials: cfg.token ? "omit" : "include",
    cache: "no-store",
  });

  if (res.status === 401 || res.status === 403) {
    throw new Error(
      "Нет доступа (401/403). Нужен токен или публичный /api/life-os/shift на sklad-vs-ozon.ru.",
    );
  }
  if (res.redirected && res.url.includes("login")) {
    throw new Error(
      "Сервер отправил на /login — без авторизации аналитика закрыта.",
    );
  }
  if (!res.ok) {
    throw new Error(`Sklad API HTTP ${res.status}`);
  }

  const contentType = res.headers.get("content-type") || "";
  const text = await res.text();
  if (text.includes("<form") && text.includes("password")) {
    throw new Error(
      "Пришла страница входа, не JSON. Добавь API-токен или открой endpoint /api/life-os/shift.",
    );
  }
  if (!contentType.includes("json") && !text.trim().startsWith("{")) {
    throw new Error("Ответ не JSON.");
  }

  const json = JSON.parse(text) as unknown;
  return toShiftAnalytics(unwrap(json));
}
