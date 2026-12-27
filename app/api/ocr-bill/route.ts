import { NextResponse } from "next/server";
import {
  extractJsonFromModelText,
  normalizeOcrBillPayload,
  preprocessProviderOcrPayload,
  validateUploadFileMeta,
} from "@/lib/ocr/bill-ocr-schema";

export const dynamic = "force-dynamic";

const OCR_SYSTEM_PROMPT = [
  "You are a universal, multilingual electricity bill OCR extraction engine built to read PDFs, scans, thermal spot-billing slips, and smartphone/webcam camera photographs from ANY electricity provider worldwide.",
  "Supported Indian & global utilities include (but are not limited to): MSEDCL / Mahavitaran, Adani Electricity Mumbai, Tata Power, BEST, BESCOM / HESCOM / MESCOM / GESCOM / CESC, BSES Rajdhani / BSES Yamuna, TPDDL, UPPCL / MVVNL / PVVNL / DVVNL / PuVVNL, TANGEDCO, KSEB, Torrent Power, WBSEDCL, PSPCL, APDCL, JVVNL / AVVNL / JDVVNL, UGVCL / DGVCL / PGVCL / MGVCL, DHBVN / UHBVN, NBPDCL / SBPDCL, TSSPDCL / TSNPDCL / APSPDCL / APEPDCL, CSPDCL, MPMKVVCL / MPPKVVCL, and international utilities.",
  "Handle real-world camera photos gracefully: perspective skew, folded paper, shadows, dot-matrix/faint thermal print, bilingual headers (English, Hindi, Marathi, Tamil, Telugu, Kannada, Bengali, Gujarati, Malayalam, Punjabi).",
  "Map regional bill terms cleanly: Consumer/Account/CA/K/Service/IVRS No -> consumer_number; Meter No/Sl No -> meter_id; Billed Units/Consumption/Net kWh (prefer kWh, apply Multiplying Factor MF if printed separately) -> total_kwh; Net Payable/Total Amount/Bill Amount -> total_bill_inr; Fixed/Demand Charge -> fixed_charge; Electricity Duty/Tax -> electricity_duty; Sanctioned/Connected Load (kW or kVA) -> sanctioned_load_kw; Recorded/Max Demand -> max_demand_kw.",
  "Format dates as YYYY-MM-DD (convert DD/MM/YYYY, DD-MM-YYYY, or DD-MMM-YYYY accurately) and output plain numbers without currency symbols (₹/Rs) or commas.",
  "Also extract the printed per-unit energy/meter rate (unit_rate_per_kwh in ₹/kWh) and any Previous Months Consumption History table/chart printed on the bill into previous_months (oldest-to-newest array of { bill_label, total_kwh, total_bill_inr? }) when visible.",
  "If only Bill Date / Current Reading Date is clearly visible and billing start_date or tariff_category is cropped or absent, infer start_date or set null with a low confidence score (< 0.5) — NEVER invent fake usage or bill amounts.",
  "Respond with a single raw JSON object (no markdown fences, no commentary) matching this schema:",
  JSON.stringify({
    provider_name: "e.g. MSEDCL / Mahavitaran or null",
    unit_rate_per_kwh: "number or null",
    bill_label: "e.g. August 2026",
    start_date: "YYYY-MM-DD",
    end_date: "YYYY-MM-DD",
    billing_days: 30,
    total_kwh: 1234.5,
    total_bill_inr: 12345.67,
    tariff_category: "e.g. Commercial LT / LT-II(A)",
    fixed_charge: "number or null",
    electricity_duty: "number or null",
    consumer_number: "string or null",
    meter_id: "string or null",
    previous_reading_kwh: "number or null",
    current_reading_kwh: "number or null",
    sanctioned_load_kw: "number or null",
    max_demand_kw: "number or null",
    due_date: "YYYY-MM-DD or null",
    previous_months: [
      { bill_label: "July 2026", total_kwh: 980, total_bill_inr: null },
    ],
    confidence: {
      provider_name: 0.9,
      unit_rate_per_kwh: 0.85,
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
  "Extract the electricity provider name and billing details from this utility bill document or camera photograph into the requested JSON schema. Return strictly JSON only.";

function getGeminiVisionConfigs(): Array<{
  apiKey: string;
  model: string;
  baseUrl: string;
}> {
  const rawSources = [process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEYS];
  const seen = new Set<string>();
  const keys: string[] = [];
  for (const raw of rawSources) {
    if (!raw) continue;
    for (const part of raw.split(",")) {
      const apiKey = part.trim().replace(/^["']|["']$/g, "");
      if (apiKey && !seen.has(apiKey)) {
        seen.add(apiKey);
        keys.push(apiKey);
      }
    }
  }

  const model =
    process.env.GEMINI_VISION_MODEL?.trim() ||
    process.env.GEMINI_MODEL?.trim() ||
    "gemini-3.5-flash-lite";
  const baseUrl =
    process.env.GEMINI_BASE_URL?.trim() ||
    "https://generativelanguage.googleapis.com/v1beta/openai";

  return keys.map((apiKey) => ({ apiKey, model, baseUrl }));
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

  const fileCheck = validateUploadFileMeta(file.type, file.size, file.name);
  if (!fileCheck.valid) {
    return NextResponse.json(
      { error: fileCheck.error, code: "UNSUPPORTED_FILE" },
      { status: 400 }
    );
  }

  const geminiConfigs = getGeminiVisionConfigs();
  if (geminiConfigs.length === 0) {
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

  const deadline = Date.now() + 45_000;
  let rawModelText: string | undefined;
  let lastStatus: number | null = null;
  let lastDetail = "";
  let lastErr: unknown = null;

  const maxAttempts = Math.min(geminiConfigs.length, 8);
  for (let i = 0; i < maxAttempts; i++) {
    const remaining = deadline - Date.now();
    if (remaining < 1500) break;

    const gemini = geminiConfigs[i];
    const endpoint = `${gemini.baseUrl.replace(/\/+$/, "")}/chat/completions`;
    const baseBody = {
      model: gemini.model,
      temperature: 0,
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
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.min(remaining, 18_000));
    try {
      const callVision = (useJsonFormat: boolean) =>
        fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${gemini.apiKey}`,
          },
          signal: controller.signal,
          body: JSON.stringify(
            useJsonFormat
              ? { ...baseBody, response_format: { type: "json_object" } }
              : baseBody
          ),
        });

      let upstreamRes = await callVision(true);
      let errBody = "";

      if (!upstreamRes.ok && upstreamRes.status === 400) {
        errBody = await upstreamRes.text().catch(() => "");
        if (/response_format|json_object/i.test(errBody)) {
          upstreamRes = await callVision(false);
          errBody = "";
        }
      }

      if (!upstreamRes.ok) {
        lastStatus = upstreamRes.status;
        if (!errBody) errBody = await upstreamRes.text().catch(() => "");
        lastDetail = errBody.slice(0, 240);
        continue; // Fail over to next backup Gemini key
      }

      const payload = (await upstreamRes.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = payload.choices?.[0]?.message?.content;
      if (content) {
        rawModelText = content;
        break;
      }
    } catch (err) {
      lastErr = err;
      continue;
    } finally {
      clearTimeout(timer);
    }
  }

  if (!rawModelText) {
    if (lastStatus !== null) {
      return NextResponse.json(
        {
          error: `Gemini Vision OCR failed across backup keys (last HTTP ${lastStatus}). Please retry, enter manually, or upload a CSV.`,
          code: "OCR_PROVIDER_ERROR",
          detail: lastDetail || undefined,
        },
        { status: 502 }
      );
    }
    const isAbort = lastErr instanceof Error && lastErr.name === "AbortError";
    return NextResponse.json(
      {
        error: isAbort
          ? "Gemini Vision OCR timed out after 45s. Try a clearer/smaller photo, enter manually, or upload a CSV."
          : `Failed to reach Gemini Vision OCR: ${lastErr instanceof Error ? lastErr.message : "Network error"}. Use manual entry or CSV upload.`,
        code: isAbort ? "OCR_TIMEOUT" : "OCR_NETWORK_ERROR",
      },
      { status: 502 }
    );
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

  const normalized = normalizeOcrBillPayload(preprocessProviderOcrPayload(parsedJson));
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
    model: geminiConfigs[0].model,
    fileName: file.name,
  });
}

