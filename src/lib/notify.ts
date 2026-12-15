import { loadTelegramConfig, sendTelegram } from "./telegram";

export async function ensureNotifyPermission(): Promise<boolean> {
  if (typeof Notification === "undefined") return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  try {
    const res = await Notification.requestPermission();
    return res === "granted";
  } catch {
    return false;
  }
}

/** Browser notification + optional Telegram for critical/high */
export function fireReminderNotify(
  text: string,
  opts: { high?: boolean } = {},
): { browser: boolean; telegram: boolean } {
  let browser = false;
  if (typeof Notification !== "undefined" && Notification.permission === "granted") {
    try {
      new Notification("Jarvis · напоминание", {
        body: text,
        tag: `life-os-rem-${Date.now()}`,
      });
      browser = true;
    } catch {
      /* ignore */
    }
  }

  const tg = loadTelegramConfig();
  // Always send to TG if enabled; high priority also tries even if only TG
  const telegram = sendTelegram(`🔔 Jarvis: ${text}`, tg);
  if (opts.high && !telegram && tg.enabled) {
    sendTelegram(`🔔 СРОЧНО: ${text}`, tg);
  }

  return { browser, telegram };
}
