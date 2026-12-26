import { NextResponse } from "next/server";
import {
  extractJsonFromModelText,
  normalizeOcrBillPayload,
  validateUploadFileMeta,
} from "@/lib/ocr/bill-ocr-schema";

export const dynamic = "force-dynamic";

const OCR_SYSTEM_PROMPT = [
  "You are a precise multilingual electricity bill OCR extraction engine.",
  "The uploaded electricity bill may be in English, Hindi, Marathi, Tamil, Telugu, Kannada, Bengali, Gujarati, or another regional language.",
  "Read any regional or bilingual labels accurately and extract ONLY values visible in the uploaded electricity bill image or PDF into the English JSON keys below.",
  "Never fabricate numbers. If an optional field (fixed_charge, electricity_duty, consumer_number, meter_id, previous_reading_kwh, current_reading_kwh, sanctioned_load_kw, max_demand_kw, due_date) is not present on the bill, omit it or set it to null with a low confidence.",
  "Respond with a single raw JSON object (no markdown fences, no commentary) matching this exact schema:",
  JSON.stringify({
    bill_label: "e.g. August 2026",
    start_date: "YYYY-MM-DD",
    end_date: "YYYY-MM-DD",
    billing_days: 30,
    total_kwh: 1234.5,
    total_bill_inr: 12345.67,
    tariff_category: "e.g. Commercial LT",
    fixed_charge: "number or null",
    electricity_duty: "number or null",
    consumer_number: "string or null",
    meter_id: "string or null",
    previous_reading_kwh: "number or null",
    current_reading_kwh: "number or null",
    sanctioned_load_kw: "number or null",
    max_demand_kw: "number or null",
    due_date: "YYYY-MM-DD or null",
    confidence: {
      bill_label: 0.95,
      start_date: 0.95,
      end_date: 0.95,
      billing_days: 0.9,
      total_kwh: 0.95,
      total_bill_inr: 0.95,
      tariff_category: 0.85,
      fixed_charge: 0.8,
      electricity_duty: 0.8,
    },
  }),
  "All confidence scores must be numbers between 0 and 1 reflecting your visual certainty for each field.",
].join("\n");

const OCR_USER_PROMPT =
  "Extract the electricity billing period details from this bill into the requested JSON schema. Return strictly JSON only.";

function getGeminiVisionConfig(): {
  apiKey: string;
  model: string;
  baseUrl: string;
} | null {
  const rawKey = process.env.GEMINI_API_KEY?.trim();
  if (!rawKey) return null;
  const apiKey = rawKey.split(",")[0]?.trim();
  if (!apiKey) return null;

  return {
    apiKey,
    model:
      process.env.GEMINI_VISION_MODEL?.trim() ||
      process.env.GEMINI_MODEL?.trim() ||
      "gemini-3.5-flash-lite",
    baseUrl:
      process.env.GEMINI_BASE_URL?.trim() ||
      "https://generativelanguage.googleapis.com/v1beta/openai",
  };
}

export async function POST(req: Request) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      {
        error: "Expected multipart/form-data containing a 'file' field.",
        code: "INVALID_REQUEST",
      },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      {
        error: "No bill file provided. Upload a PNG, JPG, WEBP image, or PDF.",
        code: "MISSING_FILE",
      },
      { status: 400 }
    );
  }

  const fileCheck = validateUploadFileMeta(file.type, file.size);
  if (!fileCheck.valid) {
    return NextResponse.json(
      { error: fileCheck.error, code: "UNSUPPORTED_FILE" },
      { status: 400 }
    );
  }

  const gemini = getGeminiVisionConfig();
  if (!gemini) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured on the server. Use manual entry or CSV upload instead.",
        code: "MISSING_API_KEY",
      },
      { status: 503 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  const dataUrl = `data:${fileCheck.normalizedMimeType};base64,${base64}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);

  let rawModelText: string | undefined;
  try {
    const endpoint = `${gemini.baseUrl.replace(/\/+$/, "")}/chat/completions`;
    const upstreamRes = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${gemini.apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: gemini.model,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: OCR_SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              { type: "text", text: OCR_USER_PROMPT },
              { type: "image_url", image_url: { url: dataUrl } },
            ],
          },
        ],
      }),
    });

    if (!upstreamRes.ok) {
      const errBody = await upstreamRes.text().catch(() => "");
      const detail = errBody.slice(0, 240);
      return NextResponse.json(
        {
          error: `Gemini Vision OCR request failed (HTTP ${upstreamRes.status}). Please retry, enter manually, or upload a CSV.`,
          code: "OCR_PROVIDER_ERROR",
          detail: detail || undefined,
        },
        { status: 502 }
      );
    }

    const payload = (await upstreamRes.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    rawModelText = payload.choices?.[0]?.message?.content;
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return NextResponse.json(
      {
        error: isAbort
          ? "Gemini Vision OCR timed out after 30s. Try a clearer/smaller file, enter manually, or upload a CSV."
          : `Failed to reach Gemini Vision OCR: ${err instanceof Error ? err.message : "Network error"}. Use manual entry or CSV upload.`,
        code: isAbort ? "OCR_TIMEOUT" : "OCR_NETWORK_ERROR",
      },
      { status: 502 }
    );
  } finally {
    clearTimeout(timer);
  }

  if (!rawModelText || !rawModelText.trim()) {
    return NextResponse.json(
      {
        error:
          "Gemini Vision returned an empty response. Please retry, enter manually, or upload a CSV.",
        code: "OCR_EMPTY_RESPONSE",
      },
      { status: 502 }
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = extractJsonFromModelText(rawModelText);
  } catch {
    return NextResponse.json(
      {
        error:
          "Gemini Vision did not return valid JSON. Please retry, enter manually, or upload a CSV.",
        code: "OCR_INVALID_JSON",
      },
      { status: 502 }
    );
  }

  const normalized = normalizeOcrBillPayload(parsedJson);
  if (!normalized.ok) {
    return NextResponse.json(
      {
        error: normalized.error,
        code: "OCR_VALIDATION_FAILED",
        issues: normalized.issues,
      },
      { status: 422 }
    );
  }

  return NextResponse.json({
    extracted: normalized.data,
    computedCalendarDays: normalized.computedCalendarDays,
    lowConfidenceFields: normalized.lowConfidenceFields,
    warnings: normalized.warnings,
    provider: "gemini",
    model: gemini.model,
    fileName: file.name,
  });
}

