export type AIProtocol =
  | "openai-compatible"
  | "anthropic"
  | "google"
  | "custom";

export type AIProviderConfig = {
  id: string;
  name: string;
  protocol: AIProtocol;
  model: string;
  /** Server-side provider identifier. Never put a provider API key in the app. */
  serverProviderId: string;
  enabled: boolean;
};

export type AIMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type AIRequest = {
  provider: AIProviderConfig;
  messages: AIMessage[];
  temperature?: number;
};

export type AIResponse = {
  text: string;
  providerId: string;
  model: string;
};

export interface AIProviderAdapter {
  readonly protocol: AIProtocol;
  complete(request: AIRequest): Promise<AIResponse>;
}

export type AIGatewayConfig = {
  /** Your own HTTPS backend URL. The backend stores provider secrets. */
  baseUrl: string;
  /** Optional short-lived app session token, never a provider API key. */
  sessionToken?: string;
};
