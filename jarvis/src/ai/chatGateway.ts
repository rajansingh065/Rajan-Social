import type { AIMessage } from "./types";

const GATEWAY_URL = process.env.EXPO_PUBLIC_JARVIS_GATEWAY_URL?.trim() ?? "";
const PROVIDER_ID = process.env.EXPO_PUBLIC_JARVIS_PROVIDER_ID?.trim() || "default";
const MODEL = process.env.EXPO_PUBLIC_JARVIS_MODEL?.trim() || "gpt-4.1-mini";

export function isJarvisAIConfigured(): boolean {
  return /^https:\/\//i.test(GATEWAY_URL);
}

export async function askJarvisAI(messages: AIMessage[]): Promise<string> {
  if (!isJarvisAIConfigured()) {
    throw new Error("AI_GATEWAY_NOT_CONFIGURED");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(`${GATEWAY_URL.replace(/\/+$/, "")}/v1/jarvis/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        providerId: PROVIDER_ID,
        model: MODEL,
        messages,
        temperature: 0.4
      }),
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(response.status === 401 || response.status === 403
        ? "AI_GATEWAY_AUTH_FAILED"
        : `AI_GATEWAY_ERROR_${response.status}`);
    }

    const data = await response.json() as { text?: string };
    const answer = typeof data.text === "string" ? data.text.trim() : "";
    if (!answer) throw new Error("AI_EMPTY_RESPONSE");
    return answer;
  } finally {
    clearTimeout(timeout);
  }
}
