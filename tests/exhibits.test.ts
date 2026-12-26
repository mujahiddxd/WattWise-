import { describe, expect, it } from "vitest";
import {
  EDITABLE_ITEMIZED_TARIFF_TEMPLATE,
  ExhibitRegistry,
  runHotelInvestigationEngine,
  validateExhibitIds,
} from "@/lib/calculations";
import { runClientInvestigationEngine } from "@/lib/calculations/client-engine";
import { parseAndValidateBillsCsv } from "@/lib/csv/bills-csv";
import { ocrDraftToBillingRecord } from "@/lib/ocr/bill-ocr-schema";
import { useInvestigationStore } from "@/store/investigationStore";

function makeMonthlyCsv(monthsCount: number): string {
  const header = "bill_label,start_date,end_date,billing_days,total_kwh,total_bill_inr";
  const rows: string[] = [header];
  for (let i = 0; i < monthsCount; i++) {
    const monthNum = i + 1;
    const mm = String(monthNum).padStart(2, "0");
    const lastDay = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][i];
    const isLast = i === monthsCount - 1 && monthsCount >= 2;
    const kwh = isLast ? 1500 : 1000;
    const inr = kwh * 11;
    rows.push(
      `Month ${mm} 2026,2026-${mm}-01,2026-${mm}-${String(lastDay).padStart(2, "0")},${lastDay},${kwh},${inr}`
    );
  }
  return rows.join("\n");
}

describe("Permanent [E#] Exhibit ID system & citation guardrails", () => {
  const result = runHotelInvestigationEngine();
  const { exhibits, attribution, anomalies, investigationId } = result;

  it("scopes every exhibit to a unique investigationId with stable keys", () => {
    expect(investigationId).toBe("inv-hotel-greenstay-2026-08");
    const keys = Object.keys(exhibits);
    expect(keys.length).toBeGreaterThanOrEqual(15);

    keys.forEach((key, idx) => {
      expect(key).toBe(`E${idx + 1}`);
      const ex = exhibits[key];
      expect(ex.id).toBe(key);
      expect(ex.investigationId).toBe(investigationId);
      expect(ex.stableKey.length).toBeGreaterThan(0);
      expect(ex.title.length).toBeGreaterThan(0);
      expect([
        "csv_row",
        "calculation",
        "hourly_pattern",
        "user_input",
        "bee_guideline",
      ]).toContain(ex.sourceType);
      expect(ex.rawReference).toBeTypeOf("object");
    });

    // Re-running with same stableKey returns identical exhibit ID without shifting
    const reg = new ExhibitRegistry("inv-test-1");
    const first = reg.register({
      stableKey: "bill:jul",
      title: "July Bill",
      sourceType: "csv_row",
      value: 30000,
      rawReference: {},
    });
    const dup = reg.register({
      stableKey: "bill:jul",
      title: "Mutated Title Should Ignore",
      sourceType: "csv_row",
      value: 99999,
      rawReference: {},
    });
    expect(dup.id).toBe(first.id);
    expect(dup.value).toBe(30000);
    expect(reg.size()).toBe(1);
    expect(Object.isFrozen(reg.toMap()[first.id])).toBe(true);
  });

  it("links every attribution field and anomaly finding to valid [E#] exhibits", () => {
    const attrIds = Object.values(attribution.exhibitIds);
    expect(validateExhibitIds(attrIds, exhibits).isValid).toBe(true);

    for (const anomaly of anomalies) {
      expect(anomaly.evidenceIds.length).toBeGreaterThan(0);
      const check = validateExhibitIds(anomaly.evidenceIds, exhibits);
      expect(check.isValid, `Invalid exhibit IDs on ${anomaly.id}`).toBe(true);
    }

    // Confirm BEE reference guideline exhibit exists
    const beeExhibit = Object.values(exhibits).find((e) => e.sourceType === "bee_guideline");
    expect(beeExhibit).toBeDefined();
    expect(beeExhibit?.syntheticData).toBe(false);
  });

  it("strips and flags hallucinated/invented exhibit IDs including prototype keys", () => {
    const check = validateExhibitIds(
      ["[E1]", "E2", "E999", "FAKE_ID", "constructor", "__proto__"],
      exhibits
    );
    expect(check.isValid).toBe(false);
    expect(check.validIds).toEqual(["E1", "E2"]);
    expect(check.invalidIds).toEqual(["E999", "FAKE_ID", "constructor", "__proto__"]);
  });

  it("handles 1-month, 2-month, 6-month, and 12-month uploaded CSVs with syntheticData: false and exact filename/row provenance", () => {
    for (const count of [1, 2, 6, 12]) {
      const fileName = `client-utility-${count}mo.csv`;
      const parsed = parseAndValidateBillsCsv(makeMonthlyCsv(count), fileName);
      expect(parsed.valid).toBe(true);
      expect(parsed.records).toHaveLength(count);

      const engine = runClientInvestigationEngine({
        investigationId: `inv-csv-${count}`,
        bills: parsed.records,
      });

      const keys = Object.keys(engine.exhibits);
      keys.forEach((key, idx) => {
        expect(key).toBe(`E${idx + 1}`);
        const ex = engine.exhibits[key];
        expect(ex.syntheticData).toBe(false);
        expect(JSON.stringify(ex)).not.toContain("data/hotel/");
        expect(JSON.stringify(ex)).not.toContain("GreenStay");
      });

      // E1..E{count} must map 1-to-1 to the chronological CSV rows with exact row numbers
      for (let i = 0; i < count; i++) {
        const ex = engine.exhibits[`E${i + 1}`];
        expect(ex.stableKey).toBe(`normalized:${parsed.records[i].id}`);
        expect(ex.ingestionSource).toBe("csv_upload");
        expect(ex.rawReference.sourceFile).toBe(fileName);
        expect(ex.rawReference.sourceRowNumber).toBe(i + 2);
      }

      if (count >= 2 && engine.attribution) {
        const attrIds = Object.values(engine.attribution.exhibitIds);
        expect(validateExhibitIds(attrIds, engine.exhibits).isValid).toBe(true);
      } else {
        expect(engine.attribution).toBeNull();
      }
    }
  });

  it("preserves OCR provenance and never mutates or shifts E1..En during questionnaire or tariff updates", () => {
    const store = useInvestigationStore.getState();
    const hotel = runHotelInvestigationEngine();
    store.hydrateFromServer({
      investigationId: hotel.investigationId,
      dataset: hotel.dataset,
      reconciliation: hotel.reconciliation,
      normalizedBills: hotel.normalizedBills,
      attribution: hotel.attribution,
      anomalies: hotel.anomalies,
      currentTariffBreakdown: hotel.currentTariffBreakdown,
      exhibits: hotel.exhibits,
    });

    const julOcr = ocrDraftToBillingRecord(
      {
        bill_label: "July 2026",
        start_date: "2026-07-01",
        end_date: "2026-07-30",
        billing_days: 30,
        total_kwh: 900,
        total_bill_inr: 10800,
        tariff_category: "Commercial LT",
      },
      "july-bill.png",
      [],
      "ocr_verified"
    );
    const augOcr = ocrDraftToBillingRecord(
      {
        bill_label: "August 2026",
        start_date: "2026-07-31",
        end_date: "2026-09-04",
        billing_days: 36,
        total_kwh: 1440,
        total_bill_inr: 17280,
        tariff_category: "Commercial LT",
      },
      "aug-bill.pdf",
      [],
      "ocr_verified"
    );
    expect(julOcr.ok && augOcr.ok).toBe(true);
    if (!julOcr.ok || !augOcr.ok) return;

    store.applyUploadedBills([julOcr.record], "july-bill.png");
    const addRes = store.appendBillPeriod(augOcr.record, "aug-bill.pdf");
    expect(addRes.ok).toBe(true);

    const beforeSnapshot = JSON.stringify(useInvestigationStore.getState().exhibits);
    const beforeCount = Object.keys(useInvestigationStore.getState().exhibits).length;

    // All OCR-derived exhibits must have syntheticData: false and ocr_verified provenance
    for (const ex of Object.values(useInvestigationStore.getState().exhibits)) {
      expect(ex.syntheticData).toBe(false);
      if (ex.sourceType !== "bee_guideline") {
        expect(ex.ingestionSource).toBe("ocr_verified");
      }
    }
    expect(useInvestigationStore.getState().exhibits["E1"].rawReference.sourceFile).toBe(
      "july-bill.png"
    );
    expect(useInvestigationStore.getState().exhibits["E2"].rawReference.sourceFile).toBe(
      "aug-bill.pdf"
    );

    // Tariff update must NEVER mutate or shift E1..En
    store.setTariffConfig(EDITABLE_ITEMIZED_TARIFF_TEMPLATE);
    expect(JSON.stringify(useInvestigationStore.getState().exhibits)).toBe(beforeSnapshot);

    // Questionnaire answer appends at E{beforeCount + 1} without altering E1..En
    store.saveQuestionnaireAnswers({
      propertyType: "hotel",
      periodChanges: ["increased_occupancy", "longer_operating_hours"],
      primaryHeavyAppliance: "ac",
      previousDailyHours: 4,
      currentDailyHours: 8,
      acSetpointRange: "21_22",
      maintenanceStatus: "not_serviced_6m_plus",
    });
    const afterExhibits = useInvestigationStore.getState().exhibits;
    expect(Object.keys(afterExhibits)).toHaveLength(beforeCount + 1);
    for (let i = 1; i <= beforeCount; i++) {
      expect(afterExhibits[`E${i}`]).toEqual(JSON.parse(beforeSnapshot)[`E${i}`]);
    }
    const userEx = afterExhibits[`E${beforeCount + 1}`];
    expect(userEx.sourceType).toBe("user_input");
    expect(userEx.syntheticData).toBe(false);
    expect(userEx.title).toContain("USER REPORTED ≠ METER EVIDENCE");
    expect(Object.isFrozen(userEx)).toBe(true);
    expect(Object.isFrozen(userEx.rawReference)).toBe(true);

    // Updating questionnaire answers updates the same user_input exhibit ID, never shifting E1..En
    store.saveQuestionnaireAnswers({
      propertyType: "hotel",
      periodChanges: ["nothing_changed"],
      primaryHeavyAppliance: "none",
      acSetpointRange: "no_ac",
      maintenanceStatus: "unknown",
    });
    const afterSecondSave = useInvestigationStore.getState().exhibits;
    expect(Object.keys(afterSecondSave)).toHaveLength(beforeCount + 1);
    expect(afterSecondSave[`E${beforeCount + 1}`].value).toContain("Nothing changed");

    store.resetToHotelDemo();
  });
});
