import { describe, expect, it } from "vitest";
import { getIllustrativeTariffTemplate } from "@/lib/utilities/provider-profile";
import { calculateBill } from "@/lib/calculations/tariff";

describe("DISCOM provider & category illustrative tariff templates", () => {
  it("produces distinct editable itemized templates across DISCOMs", () => {
    const adani = getIllustrativeTariffTemplate("adani-mumbai", "commercial_lt");
    const tata = getIllustrativeTariffTemplate("tata-mumbai", "commercial_lt");
    const msedcl = getIllustrativeTariffTemplate("msedcl", "commercial_lt");

    expect(adani.mode).toBe("itemized");
    expect(adani.isEditableAssumption).toBe(true);

    const adaniBill = calculateBill(3000, 30, adani);
    const tataBill = calculateBill(3000, 30, tata);
    const msedclBill = calculateBill(3000, 30, msedcl);

    expect(adaniBill.effectiveRatePerKwh).not.toBe(tataBill.effectiveRatePerKwh);
    expect(msedclBill.effectiveRatePerKwh).toBeGreaterThan(adaniBill.effectiveRatePerKwh);
  });

  it("adjusts energy and fixed charges across consumer categories", () => {
    const comm = getIllustrativeTariffTemplate("adani-mumbai", "commercial_lt");
    const res = getIllustrativeTariffTemplate("adani-mumbai", "residential");

    expect(comm.energyChargePerKwh).toBeGreaterThan(res.energyChargePerKwh);
    expect(comm.fixedChargePerCycleInr).toBeGreaterThan(res.fixedChargePerCycleInr);
  });
});
