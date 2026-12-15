export type TelegramConfig = {
  enabled: boolean;
  botToken: string;
  chatId: string;
};

export const DEFAULT_TELEGRAM: TelegramConfig = {
  enabled: false,
  botToken: "",
  chatId: "",
};

export function loadTelegramConfig(): TelegramConfig {
  try {
    const raw = localStorage.getItem("life-os-telegram");
    if (!raw) return { ...DEFAULT_TELEGRAM };
    return { ...DEFAULT_TELEGRAM, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_TELEGRAM };
  }
}

export function saveTelegramConfig(cfg: TelegramConfig) {
  localStorage.setItem("life-os-telegram", JSON.stringify(cfg));
}

/**
 * Send via GET — works from static GitHub Pages without CORS proxy.
 * Fire-and-forget (Image ping).
 */
export function sendTelegram(text: string, cfg = loadTelegramConfig()): boolean {
  if (!cfg.enabled || !cfg.botToken.trim() || !cfg.chatId.trim()) return false;
  const url =
    `https://api.telegram.org/bot${cfg.botToken.trim()}/sendMessage` +
    `?chat_id=${encodeURIComponent(cfg.chatId.trim())}` +
    `&text=${encodeURIComponent(text.slice(0, 3500))}`;
  try {
    const img = new Image();
    img.src = url;
    return true;
  } catch {
    return false;
  }
}

export async function testTelegram(cfg: TelegramConfig): Promise<string> {
  if (!cfg.botToken.trim() || !cfg.chatId.trim()) {
    return "Укажи bot token и chat id";
  }
  const url =
    `https://api.telegram.org/bot${cfg.botToken.trim()}/sendMessage` +
    `?chat_id=${encodeURIComponent(cfg.chatId.trim())}` +
    `&text=${encodeURIComponent("Life OS Jarvis: тест уведомления ✅")}`;
  try {
    // Image ping + optional fetch (may fail CORS; ping is enough)
    const img = new Image();
    img.src = url;
    return "Тест отправлен. Проверь Telegram через пару секунд.";
  } catch (e) {
    return e instanceof Error ? e.message : "Ошибка отправки";
  }
}
