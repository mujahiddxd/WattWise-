export interface LlmConfig {
  provider: "gemini" | "groq" | "xai" | "openai";
  apiKey: string;
  model: string;
  baseUrl: string;
}

function parseKeyPool(...rawValues: Array<string | undefined>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of rawValues) {
    if (!raw) continue;
    for (const part of raw.split(",")) {
      const cleaned = part.trim().replace(/^["']|["']$/g, "");
      if (cleaned && !seen.has(cleaned)) {
        seen.add(cleaned);
        out.push(cleaned);
      }
    }
  }
  return out;
}

/**
 * Returns ordered list of ALL configured live LLM provider+key candidates so the
 * 4-Agent Council and equipment parser automatically fail over across backup keys
 * and providers (Gemini pool -> Groq pool -> xAI Grok pool -> OpenAI pool) before
 * ever falling back to deterministic mode.
 */
export function detectLlmConfigs(): LlmConfig[] {
  const configs: LlmConfig[] = [];

  const geminiModel = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const geminiBaseUrl =
    process.env.GEMINI_BASE_URL?.trim() ||
    "https://generativelanguage.googleapis.com/v1beta/openai";
  for (const apiKey of parseKeyPool(
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEYS
  )) {
    configs.push({
      provider: "gemini",
      apiKey,
      model: geminiModel,
      baseUrl: geminiBaseUrl,
    });
  }

  const groqModel = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b";
  const groqBaseUrl =
    process.env.GROQ_BASE_URL?.trim() || "https://api.groq.com/openai/v1";
  for (const apiKey of parseKeyPool(
    process.env.GROQ_API_KEY,
    process.env.GROQ_API_KEYS
  )) {
    configs.push({
      provider: "groq",
      apiKey,
      model: groqModel,
      baseUrl: groqBaseUrl,
    });
  }

  const xaiModel = process.env.XAI_MODEL?.trim() || "grok-2-latest";
  const xaiBaseUrl = process.env.XAI_BASE_URL?.trim() || "https://api.x.ai/v1";
  for (const apiKey of parseKeyPool(
    process.env.XAI_API_KEY,
    process.env.XAI_API_KEYS,
    process.env.GROK_API_KEY
  )) {
    configs.push({
      provider: "xai",
      apiKey,
      model: xaiModel,
      baseUrl: xaiBaseUrl,
    });
  }

  const openaiModel = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
  const openaiBaseUrl =
    process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1";
  for (const apiKey of parseKeyPool(
    process.env.OPENAI_API_KEY,
    process.env.OPENAI_API_KEYS
  )) {
    configs.push({
      provider: "openai",
      apiKey,
      model: openaiModel,
      baseUrl: openaiBaseUrl,
    });
  }

  return configs;
}

export function detectLlmConfig(): LlmConfig | null {
  return detectLlmConfigs()[0] ?? null;
}

function extractJsonObject(text: string): unknown {
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  return JSON.parse(cleaned);
}

async function callSingleOpenAiCompat(
  config: LlmConfig,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs: number
): Promise<unknown | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = `${config.baseUrl.replace(/\/+$/, "")}/chat/completions`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: config.model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content;
    if (!text) return null;
    return extractJsonObject(text);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Calls the primary LLM key/provider and automatically fails over across every
 * configured backup key and provider (Gemini pool -> Groq pool -> xAI Grok pool
 * -> OpenAI pool) on HTTP errors, rate limits (429), invalid JSON, or timeout.
 * Never logs or exposes API key values.
 */
export async function callLlmJson(
  config: LlmConfig,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs = 20000
): Promise<unknown | null> {
  const seen = new Set<string>();
  const candidates: LlmConfig[] = [];
  for (const c of [config, ...detectLlmConfigs()]) {
    const id = `${c.provider}:${c.model}:${c.apiKey}`;
    if (!seen.has(id)) {
      seen.add(id);
      candidates.push(c);
    }
  }

  // Keep per-attempt timeout snappy so a hung key fails over cleanly
  const perAttemptMs = Math.min(timeoutMs, 12_000);
  // Safety cap so we don't stall infinitely if the user has no internet
  const maxAttempts = Math.min(candidates.length, 12);

  for (let i = 0; i < maxAttempts; i++) {
    const result = await callSingleOpenAiCompat(
      candidates[i],
      systemPrompt,
      userPrompt,
      perAttemptMs
    );
    if (result !== null) {
      return result;
    }
  }
  return null;
}
