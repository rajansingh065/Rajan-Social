export type SavedIntegration =
  | { id: string; kind: "app"; name: string; packageName: string }
  | { id: string; kind: "website"; name: string; url: string };

export const INTEGRATIONS_STORAGE_KEY = "jarvis.saved-integrations.v1";

export function normalizeWebsiteUrl(value: string): string {
  const input = value.trim();
  if (!input) throw new Error("Website link डालें।");
  const candidate = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error("सही website address डालें।");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("सिर्फ HTTP या HTTPS website जोड़ी जा सकती है।");
  }
  if (!parsed.hostname || !parsed.hostname.includes(".")) {
    throw new Error("Website का domain सही नहीं है।");
  }
  return parsed.toString();
}

export function validateAndroidPackageName(value: string): string {
  const input = value.trim();
  if (!/^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/.test(input)) {
    throw new Error("सही Android package ID डालें, जैसे com.example.app");
  }
  return input;
}
