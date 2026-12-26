export interface LlmConfig {
  provider: "gemini" | "groq" | "openai";
  apiKey: string;
  model: string;
  baseUrl: string;
}

/**
 * Returns ordered list of configured live LLM providers so the 4-Agent Council
 * can automatically fail over between Gemini and Groq before ever falling back
 * to deterministic mode.
 */
export function detectLlmConfigs(): LlmConfig[] {
  const configs: LlmConfig[] = [];

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    // Support single key or first key from comma-separated list
    const singleKey = geminiKey.split(",")[0].trim();
    if (singleKey) {
      configs.push({
        provider: "gemini",
        apiKey: singleKey,
        model: process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
        baseUrl:
          process.env.GEMINI_BASE_URL?.trim() ||
          "https://generativelanguage.googleapis.com/v1beta/openai",
      });
    }
  }

  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey) {
    const singleKey = groqKey.split(",")[0].trim();
    if (singleKey) {
      configs.push({
        provider: "groq",
        apiKey: singleKey,
        model: process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b",
        baseUrl: "https://api.groq.com/openai/v1",
      });
    }
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    configs.push({
      provider: "openai",
      apiKey: openaiKey,
      model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
      baseUrl: "https://api.openai.com/v1",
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
 * Calls the primary LLM provider and automatically fails over to secondary
 * configured providers (e.g. Gemini -> Groq -> OpenAI) on error/timeout.
 */
export async function callLlmJson(
  config: LlmConfig,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs = 20000
): Promise<unknown | null> {
  const candidates = [
    config,
    ...detectLlmConfigs().filter(
      (c) => c.provider !== config.provider || c.model !== config.model
    ),
  ];

  for (const candidate of candidates) {
    const result = await callSingleOpenAiCompat(candidate, systemPrompt, userPrompt, timeoutMs);
    if (result !== null) {
      return result;
    }
  }
  return null;
}
