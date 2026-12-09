import type { AppState } from "../types";
import { JARVIS_SYSTEM, buildJarvisContext } from "./jarvisContext";

export type JarvisLlmConfig = {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  model: string;
};

export const DEFAULT_JARVIS_LLM: JarvisLlmConfig = {
  enabled: false,
  baseUrl: "https://openrouter.ai/api/v1",
  apiKey: "",
  model: "openai/gpt-4o-mini",
};

export function loadJarvisLlmConfig(): JarvisLlmConfig {
  try {
    const raw = localStorage.getItem("life-os-jarvis-llm");
    if (!raw) return { ...DEFAULT_JARVIS_LLM };
    return { ...DEFAULT_JARVIS_LLM, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_JARVIS_LLM };
  }
}

export function saveJarvisLlmConfig(cfg: JarvisLlmConfig) {
  localStorage.setItem("life-os-jarvis-llm", JSON.stringify(cfg));
}

export async function askJarvisLlm(
  question: string,
  state: AppState,
  history: AppState["jarvisLog"],
  cfg: JarvisLlmConfig,
): Promise<string> {
  if (!cfg.apiKey.trim()) {
    throw new Error("Нет API-ключа Jarvis LLM");
  }

  const base = cfg.baseUrl.replace(/\/$/, "");
  const messages: { role: "system" | "user" | "assistant"; content: string }[] =
    [
      {
        role: "system",
        content: `${JARVIS_SYSTEM}\n\nCONTEXT:\n${buildJarvisContext(state)}`,
      },
    ];

  for (const m of history.slice(-12)) {
    messages.push({
      role: m.role === "jarvis" ? "assistant" : "user",
      content: m.text,
    });
  }
  messages.push({ role: "user", content: question });

  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey.trim()}`,
      "HTTP-Referer": "https://balbarovs228-sys.github.io/934/",
      "X-Title": "Life OS Jarvis",
    },
    body: JSON.stringify({
      model: cfg.model.trim() || DEFAULT_JARVIS_LLM.model,
      temperature: 0.4,
      messages,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`LLM HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("Пустой ответ модели");
  return content;
}
