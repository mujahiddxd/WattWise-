import { describe, expect, it } from "vitest";
import {
  ExhibitRegistry,
  runHotelInvestigationEngine,
  validateExhibitIds,
} from "@/lib/calculations";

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

  it("strips and flags hallucinated/invented exhibit IDs", () => {
    const check = validateExhibitIds(["[E1]", "E2", "E999", "FAKE_ID"], exhibits);
    expect(check.isValid).toBe(false);
    expect(check.validIds).toEqual(["E1", "E2"]);
    expect(check.invalidIds).toEqual(["E999", "FAKE_ID"]);
  });
});
