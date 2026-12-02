import type {
  AIProviderAdapter,
  AIProviderConfig,
  AIRequest,
  AIResponse,
  AIGatewayConfig,
} from "./types";

export class AIProviderRegistry {
  private adapters = new Map<string, AIProviderAdapter>();
  private providers = new Map<string, AIProviderConfig>();
  private defaultProviderId: string | null = null;

  registerAdapter(adapter: AIProviderAdapter): void {
    this.adapters.set(adapter.protocol, adapter);
  }

  addProvider(provider: AIProviderConfig): void {
    if (!provider.id.trim() || !provider.name.trim() || !provider.model.trim()) {
      throw new Error("AI का नाम, ID और model जरूरी हैं।");
    }
    if (!this.adapters.has(provider.protocol)) {
      throw new Error(`इस AI protocol के लिए connector नहीं लगा है: ${provider.protocol}`);
    }
    this.providers.set(provider.id, { ...provider });
    if (!this.defaultProviderId && provider.enabled) {
      this.defaultProviderId = provider.id;
    }
  }

  removeProvider(providerId: string): void {
    this.providers.delete(providerId);
    if (this.defaultProviderId === providerId) {
      this.defaultProviderId =
        [...this.providers.values()].find((item) => item.enabled)?.id ?? null;
    }
  }

  setEnabled(providerId: string, enabled: boolean): void {
    const provider = this.providers.get(providerId);
    if (!provider) throw new Error("AI provider नहीं मिला।");
    this.providers.set(providerId, { ...provider, enabled });
    if (!enabled && this.defaultProviderId === providerId) {
      this.defaultProviderId =
        [...this.providers.values()].find((item) => item.enabled && item.id !== providerId)?.id ?? null;
    }
  }

  setDefault(providerId: string): void {
    const provider = this.providers.get(providerId);
    if (!provider?.enabled) throw new Error("पहले इस AI को चालू करें।");
    this.defaultProviderId = providerId;
  }

  listProviders(): AIProviderConfig[] {
    return [...this.providers.values()].map((item) => ({ ...item }));
  }

  getDefault(): AIProviderConfig | null {
    const provider = this.defaultProviderId
      ? this.providers.get(this.defaultProviderId)
      : undefined;
    return provider ? { ...provider } : null;
  }

  async chat(messages: AIRequest["messages"], gateway: AIGatewayConfig): Promise<AIResponse> {
    const provider = this.getDefault();
    if (!provider) throw new Error("पहले JARVIS में एक AI जोड़ें और चालू करें।");
    const adapter = this.adapters.get(provider.protocol);
    if (!adapter) throw new Error("इस AI के लिए connector उपलब्ध नहीं है।");
    return adapter.complete({ provider, messages, temperature: 0.4 });
  }
}

/**
 * OpenAI-compatible and custom providers are called through YOUR backend.
 * The backend must map serverProviderId to a secret stored server-side.
 * Do not send provider API keys from the Android app.
 */
export class SecureGatewayAdapter implements AIProviderAdapter {
  readonly protocol = "openai-compatible" as const;

  constructor(private readonly gateway: AIGatewayConfig) {}

  async complete(request: AIRequest): Promise<AIResponse> {
    const baseUrl = this.gateway.baseUrl.replace(/\/+$/, "");
    if (!baseUrl.startsWith("https://")) {
      throw new Error("AI Gateway के लिए HTTPS address जरूरी है।");
    }

    const response = await fetch(`${baseUrl}/v1/jarvis/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(this.gateway.sessionToken
          ? { Authorization: `Bearer ${this.gateway.sessionToken}` }
          : {}),
      },
      body: JSON.stringify({
        providerId: request.provider.serverProviderId,
        model: request.provider.model,
        messages: request.messages,
        temperature: request.temperature,
      }),
    });

    if (!response.ok) {
      throw new Error(`AI service error (${response.status}).`);
    }

    const data = (await response.json()) as { text?: string; model?: string };
    if (!data.text) throw new Error("AI Gateway ने खाली जवाब दिया।");
    return {
      text: data.text,
      providerId: request.provider.id,
      model: data.model || request.provider.model,
    };
  }
}
