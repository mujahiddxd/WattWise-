import { describe, expect, it } from "vitest";
import {
  buildEnteredApplianceActions,
  checkBusinessLoadAgainstBill,
  estimateEquipmentDefaults,
  extractEquipmentFromQuestionnaire,
} from "@/lib/calculations/business-load-check";
import {
  QuestionnaireAnswersSchema,
  formatQuestionnaireSummary,
} from "@/lib/ai/questionnaire-schema";

describe("Free-form business & appliance wattage checker", () => {
  it("estimates sensible defaults for free-form appliance names when watts/hours are omitted", () => {
    const ac = estimateEquipmentDefaults("1.5T Split AC");
    expect(ac.watts).toBe(1200);
    expect(ac.dailyHours).toBe(6);

    const geyser = estimateEquipmentDefaults("Bathroom Geyser");
    expect(geyser.watts).toBe(2000);

    const pump = estimateEquipmentDefaults("Borewell Water Pump");
    expect(pump.watts).toBe(750);

    const compressor = estimateEquipmentDefaults("Custom Dental Compressor");
    expect(compressor.watts).toBe(750);

    const unknown = estimateEquipmentDefaults("Custom Boutique Fixture");
    expect(unknown.watts).toBe(200);
  });

  it("checks entered appliances against actual bill kWh and calculates per-unit watts", () => {
    const res = checkBusinessLoadAgainstBill({
      enteredAppliances: [
        { id: "a1", name: "Split AC", quantity: 4 }, // 4 * 1200W * 6h = 28.8 kWh/d
        { id: "a2", name: "Refrigerator", quantity: 4 }, // 4 * 160W * 24h = 15.36 kWh/d
        { id: "a3", name: "Ceiling Fan", quantity: 8 }, // 8 * 75W * 10h = 6.0 kWh/d
      ],
      unitCount: 4,
      actualBilledDailyKwh: 70,
      ratePerKwh: 10,
    });

    expect(res.unitCount).toBe(4);
    expect(res.totalConnectedWatts).toBe(4 * 1200 + 4 * 160 + 8 * 75);
    expect(res.modeledDailyKwh).toBe(50.16);
    expect(res.unexplainedDailyKwh).toBe(19.84);
    expect(res.status).toBe("under_explained");
    expect(res.perUnitActualDailyKwh).toBe(17.5);
    expect(res.perUnitActualWattsAvg).toBe(Math.round((70 * 1000) / 24 / 4));

    const actions = buildEnteredApplianceActions({
      loadCheck: res,
      ratePerKwh: 10,
    });
    expect(actions.some((a) => a.id.startsWith("entered-trim-"))).toBe(true);
    expect(actions.some((a) => a.id.startsWith("entered-fridge-maint-"))).toBe(true);
    expect(actions.some((a) => a.id.startsWith("entered-bldc-fans-"))).toBe(true);
    expect(actions.some((a) => a.id === "entered-investigate-unexplained-watts")).toBe(true);
    // Refrigeration must never be told to shut down
    const fridgeAct = actions.find((a) => a.id.startsWith("entered-fridge-maint-"));
    expect(fridgeAct?.title.toLowerCase()).not.toContain("shut");
    expect(fridgeAct?.title.toLowerCase()).not.toContain("turn off");
    // Every action should carry triggerReason and effortLevel
    for (const act of actions) {
      expect(act.triggerReason).toBeTruthy();
      expect(act.effortLevel).toBeTruthy();
    }
  });

  it("caps entered-appliance projected savings proportionally when modeled load exceeds actual bill", () => {
    const res = checkBusinessLoadAgainstBill({
      enteredAppliances: [
        { id: "ac1", name: "Split AC", quantity: 30, watts: 1200, dailyHours: 6 }, // 216 kWh/d
      ],
      actualBilledDailyKwh: 100, // less than half of modeled 216 kWh/d
      ratePerKwh: 10,
    });
    const actions = buildEnteredApplianceActions({ loadCheck: res, ratePerKwh: 10 });
    expect(actions.length).toBe(1);
    // Capped to 12% of 100 kWh/d = 12 kWh/d (360 kWh/mo), NOT 12% of 216 kWh/d
    expect(actions[0].estimatedDailyKwhReduction).toBe(12);
    expect(actions[0].assumptionNote.toLowerCase()).toContain("capped");
  });

  it("validates free-form business labels and entered appliances in QuestionnaireAnswersSchema", () => {
    const parsed = QuestionnaireAnswersSchema.safeParse({
      businessTypeLabel: "4-Flat Apartment Building",
      roomCount: 4,
      situationDescription: "2nd floor tenants installed an extra AC last month.",
      enteredAppliances: [
        { id: "eq-1", name: "Split AC", quantity: 5, watts: 1400, dailyHours: 7 },
        { id: "eq-2", name: "Water Pump", quantity: 1 },
      ],
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      const summary = formatQuestionnaireSummary(parsed.data);
      expect(summary).toContain("4-Flat Apartment Building");
      expect(summary).toContain("4 units/flats");
      expect(summary).toContain("6 appliances");
    }
  });

  it("extracts equipment from AI describer text and flags 120 gaming PCs against a ₹40,000 bill", () => {
    const extracted = extractEquipmentFromQuestionnaire({
      propertyType: "other",
      periodChanges: ["not_sure"],
      primaryHeavyAppliance: "none",
      acSetpointRange: "no_ac",
      maintenanceStatus: "unknown",
      situationDescription: "I have 120 gaming pcs running in my cafe",
    });
    expect(extracted.length).toBe(1);
    expect(extracted[0].quantity).toBe(120);

    // ₹40,000/mo at ₹10/kWh ≈ 133.33 kWh/day
    const check = checkBusinessLoadAgainstBill({
      enteredAppliances: extracted,
      actualBilledDailyKwh: 133.33,
      ratePerKwh: 10,
      daysPerMonth: 30,
    });
    expect(check.totalConnectedWatts).toBe(120 * 400);
    expect(check.modeledDailyKwh).toBe(288);
    expect(check.status).toBe("over_estimated");
    expect(check.explainedPct).toBeGreaterThanOrEqual(200);
  });

  it("extracts arbitrary equipment like coolers and sewing machines from AI describer text", () => {
    const extracted = extractEquipmentFromQuestionnaire({
      propertyType: "other",
      periodChanges: ["not_sure"],
      primaryHeavyAppliance: "none",
      acSetpointRange: "no_ac",
      maintenanceStatus: "unknown",
      situationDescription: "We added 25 air coolers and 10 sewing machines for 8 hours daily",
    });
    expect(extracted.map((e) => [e.quantity, e.name.toLowerCase()])).toEqual([
      [25, "air coolers"],
      [10, "sewing machines"],
    ]);
  });
});
