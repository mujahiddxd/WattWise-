import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/ocr-bill/route";

describe("POST /api/ocr-bill route handler", () => {
  const originalEnv = process.env.GEMINI_API_KEY;

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalEnv;
    }
    vi.restoreAllMocks();
  });

  it("returns 400 when no file is provided", async () => {
    const form = new FormData();
    const req = new Request("http://localhost/api/ocr-bill", {
      method: "POST",
      body: form,
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = (await res.json()) as { code: string };
    expect(json.code).toBe("MISSING_FILE");
  });

  it("returns 400 for unsupported file types", async () => {
    const form = new FormData();
    form.append(
      "file",
      new File(["col1,col2\n1,2"], "bills.csv", { type: "text/csv" })
    );
    const req = new Request("http://localhost/api/ocr-bill", {
      method: "POST",
      body: form,
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = (await res.json()) as { code: string };
    expect(json.code).toBe("UNSUPPORTED_FILE");
  });

  it("returns 503 MISSING_API_KEY without faking numbers when GEMINI_API_KEY is absent", async () => {
    delete process.env.GEMINI_API_KEY;
    const form = new FormData();
    form.append(
      "file",
      new File([new Uint8Array([137, 80, 78, 71])], "bill.png", {
        type: "image/png",
      })
    );
    const req = new Request("http://localhost/api/ocr-bill", {
      method: "POST",
      body: form,
    });
    const res = await POST(req);
    expect(res.status).toBe(503);
    const json = (await res.json()) as { code: string; extracted?: unknown };
    expect(json.code).toBe("MISSING_API_KEY");
    expect(json.extracted).toBeUndefined();
  });

  it("returns 200 with Zod-validated fields and low-confidence flags on valid Gemini Vision response", async () => {
    process.env.GEMINI_API_KEY = "test-gemini-key";
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  bill_label: "September 2026",
                  start_date: "2026-09-05",
                  end_date: "2026-10-04",
                  billing_days: 30,
                  total_kwh: 1200,
                  total_bill_inr: 14400,
                  tariff_category: "Commercial LT",
                  fixed_charge: 500,
                  electricity_duty: null,
                  confidence: {
                    bill_label: 0.95,
                    start_date: 0.92,
                    end_date: 0.91,
                    billing_days: 0.94,
                    total_kwh: 0.65,
                    total_bill_inr: 0.97,
                    tariff_category: 0.88,
                    fixed_charge: 0.82,
                    electricity_duty: null,
                  },
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const form = new FormData();
    form.append(
      "file",
      new File([new Uint8Array([1, 2, 3, 4])], "sep-bill.pdf", {
        type: "application/pdf",
      })
    );
    const req = new Request("http://localhost/api/ocr-bill", {
      method: "POST",
      body: form,
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      extracted: { bill_label: string; total_kwh: number; electricity_duty?: number };
      lowConfidenceFields: string[];
      fileName: string;
    };
    expect(json.extracted.bill_label).toBe("September 2026");
    expect(json.extracted.total_kwh).toBe(1200);
    expect(json.extracted.electricity_duty).toBeUndefined();
    expect(json.lowConfidenceFields).toEqual(["total_kwh"]);
    expect(json.fileName).toBe("sep-bill.pdf");
  });

  it("returns 422 OCR_VALIDATION_FAILED when Gemini Vision returns invalid schema data", async () => {
    process.env.GEMINI_API_KEY = "test-gemini-key";
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  bill_label: "Bad Bill",
                  start_date: "05/09/2026",
                  end_date: "2026-10-04",
                  billing_days: -5,
                  total_kwh: 100,
                  total_bill_inr: 1000,
                  tariff_category: "LT",
                  confidence: {},
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const form = new FormData();
    form.append(
      "file",
      new File([new Uint8Array([1, 2, 3])], "bad.webp", { type: "image/webp" })
    );
    const req = new Request("http://localhost/api/ocr-bill", {
      method: "POST",
      body: form,
    });
    const res = await POST(req);
    expect(res.status).toBe(422);
    const json = (await res.json()) as { code: string; issues: string[] };
    expect(json.code).toBe("OCR_VALIDATION_FAILED");
    expect(json.issues.length).toBeGreaterThan(0);
  });

  it("accepts camera HEIC uploads, multi-provider formatted bills, and retries without response_format on 400", async () => {
    process.env.GEMINI_API_KEY = "test-gemini-key";
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response("Unsupported response_format json_object for image", {
          status: 400,
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    provider_name: "BESCOM Bengaluru",
                    bill_label: "Sep 2026",
                    start_date: "05/08/2026",
                    end_date: "04/09/2026",
                    billing_days: "31 Days",
                    total_kwh: "2,150 kWh",
                    total_bill_inr: "₹ 23,650.00",
                    tariff_category: "LT-3 Commercial",
                    consumer_number: "9876543210",
                    confidence: {
                      total_kwh: 0.92,
                      total_bill_inr: 0.94,
                    },
                  }),
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      );

    const form = new FormData();
    form.append(
      "file",
      new File([new Uint8Array([0, 0, 0, 24])], "phone-shot.heic", {
        type: "",
      })
    );
    const req = new Request("http://localhost/api/ocr-bill", {
      method: "POST",
      body: form,
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const json = (await res.json()) as {
      extracted: {
        provider_name?: string;
        total_kwh: number;
        total_bill_inr: number;
        billing_days: number;
        start_date: string;
        end_date: string;
      };
    };
    expect(json.extracted.provider_name).toBe("BESCOM Bengaluru");
    expect(json.extracted.start_date).toBe("2026-08-05");
    expect(json.extracted.end_date).toBe("2026-09-04");
    expect(json.extracted.billing_days).toBe(31);
    expect(json.extracted.total_kwh).toBe(2150);
    expect(json.extracted.total_bill_inr).toBe(23650);
  });
});

