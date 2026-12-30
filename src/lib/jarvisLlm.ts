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

/** Groq retired these ids for free/developer keys on 2026-08-16. */
const RETIRED_GROQ_MODELS: Record<string, string> = {
  "llama-3.3-70b-versatile": "openai/gpt-oss-20b",
  "llama-3.1-8b-instant": "openai/gpt-oss-20b",
};

function migrateModel(model: string): string {
  return RETIRED_GROQ_MODELS[model.trim()] ?? model;
}

export function loadJarvisLlmConfig(): JarvisLlmConfig {
  try {
    const raw = localStorage.getItem("life-os-jarvis-llm");
    if (!raw) return { ...DEFAULT_JARVIS_LLM };
    const parsed = { ...DEFAULT_JARVIS_LLM, ...JSON.parse(raw) };
    const next = { ...parsed, model: migrateModel(parsed.model || "") };
    if (next.model !== parsed.model) saveJarvisLlmConfig(next);
    return next;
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

  const model = migrateModel(cfg.model.trim() || DEFAULT_JARVIS_LLM.model);
  const isGroq = base.includes("api.groq.com");
  const body: Record<string, unknown> = {
    model,
    temperature: 0.4,
    max_tokens: 2048,
    messages,
  };
  if (isGroq && model.includes("gpt-oss")) {
    body.reasoning_effort = "low";
  }

  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey.trim()}`,
      "HTTP-Referer": "https://balbarovs228-sys.github.io/934/",
      "X-Title": "Life OS Jarvis",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`LLM HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string | { text?: string }[] } }[];
  };
  const rawContent = data.choices?.[0]?.message?.content;
  const content = Array.isArray(rawContent)
    ? rawContent.map((part) => part.text ?? "").join("").trim()
    : rawContent?.trim();
  if (!content) throw new Error("Пустой ответ модели");
  return content;
}
