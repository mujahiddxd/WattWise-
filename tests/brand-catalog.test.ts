import { describe, expect, it } from "vitest";
import {
  BRAND_CATALOG,
  brandSpecToReplacementOption,
  buildCustomDeviceEntries,
  computeEffectiveWatts,
  findBrandSpec,
  getBrandsForType,
  getSpecsForTypeAndBrand,
  mergeCustomDevicesIntoModel,
  runHotelInvestigationEngine,
  validateUniqueAppliances,
} from "@/lib/calculations";
import { resolveActiveBuildingModel } from "@/lib/calculations/active-model";
import { computeWholeBuildingSimulation } from "@/lib/simulation/hotel-savings-lab";
import {
  DEFAULT_GLOBAL_CONTROLS,
  useSimulationStore,
} from "@/store/simulationStore";

describe("Curated Indian Brand Catalog & Strict Brand Spec Lookup", () => {
  it("validates brand-catalog.json covers all 6 appliance types with zero duplicate IDs and explicit specSource", () => {
    expect(BRAND_CATALOG.length).toBeGreaterThanOrEqual(25);
    expect(new Set(BRAND_CATALOG.map((e) => e.id)).size).toBe(BRAND_CATALOG.length);

    expect(getBrandsForType("ac")).toEqual(
      expect.arrayContaining(["Daikin", "LG", "Voltas", "Blue Star", "Carrier"])
    );
    expect(getBrandsForType("fan")).toEqual(
      expect.arrayContaining(["Atomberg", "Crompton", "Havells", "Orient", "Usha"])
    );
    expect(getBrandsForType("led")).toEqual(
      expect.arrayContaining(["Philips", "Havells", "Syska"])
    );
    expect(getBrandsForType("tv")).toEqual(
      expect.arrayContaining(["Samsung", "LG", "Sony"])
    );
    expect(getBrandsForType("water_heater")).toEqual(
      expect.arrayContaining(["AO Smith", "Racold", "Bajaj"])
    );
    expect(getBrandsForType("refrigerator")).toEqual(
      expect.arrayContaining(["Whirlpool", "Godrej", "LG", "Samsung"])
    );

    for (const entry of BRAND_CATALOG) {
      expect(["BEE/Manufacturer Rated Spec", "Editable Estimate"]).toContain(
        entry.specSource
      );
      expect(entry.ratedPowerWatts).toBeGreaterThan(0);
      expect(entry.assumedDutyCycle).toBeGreaterThan(0);
      expect(entry.assumedDutyCycle).toBeLessThanOrEqual(1);
    }
  });

  it("strictly honors the selected brand and never silently swaps to a default brand", () => {
    const daikin5 = findBrandSpec({
      applianceType: "ac",
      brand: "Daikin",
      capacity: "1.5 Ton",
      energyRating: "5★",
    });
    const voltas3 = findBrandSpec({
      applianceType: "ac",
      brand: "Voltas",
      capacity: "1.5 Ton",
      energyRating: "3★",
    });
    expect(daikin5).not.toBeNull();
    expect(voltas3).not.toBeNull();
    expect(daikin5?.brand).toBe("Daikin");
    expect(voltas3?.brand).toBe("Voltas");
    expect(daikin5?.ratedPowerWatts).not.toBe(voltas3?.ratedPowerWatts);

    const atomberg = findBrandSpec({
      applianceType: "fan",
      brand: "Atomberg",
      energyRating: "5★",
    });
    expect(atomberg?.ratedPowerWatts).toBe(28);
    expect(atomberg?.assumedDutyCycle).toBe(1);

    // Non-existent brand must return null (never silently fall back to Daikin/Atomberg)
    expect(getSpecsForTypeAndBrand("ac", "NonExistentBrand")).toEqual([]);
    expect(
      findBrandSpec({ applianceType: "ac", brand: "NonExistentBrand" })
    ).toBeNull();
  });

  it("converts brand specs to ReplacementOption preserving specSource and manual overrides", () => {
    const carrier = findBrandSpec({
      applianceType: "ac",
      brand: "Carrier",
      capacity: "1.5 Ton",
      energyRating: "5★",
    })!;
    const optDefault = brandSpecToReplacementOption(carrier);
    expect(optDefault.brand).toBe("Carrier");
    expect(optDefault.avgOperatingPowerWatts).toBe(carrier.avgOperatingPowerWatts);
    expect(optDefault.modelLabel).toContain("BEE/Manufacturer Rated Spec");

    const optManual = brandSpecToReplacementOption(carrier, {
      manualRatedWatts: 1200,
      manualDutyCycle: 0.5,
    });
    expect(optManual.brand).toBe("Carrier");
    expect(optManual.avgOperatingPowerWatts).toBe(600);
    expect(optManual.modelLabel).toContain("Editable Estimate");
  });
});

describe("Custom Branded Device Builder, Zero Duplicate IDs & Store Sync", () => {
  const hotel = runHotelInvestigationEngine();

  it("creates unique appliance IDs across repeated additions and rejects brand mismatches", () => {
    const spec = findBrandSpec({
      applianceType: "fan",
      brand: "Atomberg",
      energyRating: "5★",
    })!;

    const batch1 = buildCustomDeviceEntries(
      {
        specId: spec.id,
        brand: "Atomberg",
        quantity: 3,
        zoneType: "room",
        roomNumber: "101",
        zoneId: "room-101",
        floor: 1,
        dailyHours: 10,
      },
      hotel.dataset.appliances.map((a) => a.id)
    );
    expect(batch1).toHaveLength(3);
    expect(batch1.every((b) => b.appliance.brand === "Atomberg")).toBe(true);
    expect(batch1.every((b) => b.appliance.avgOperatingPowerWatts === 28)).toBe(true);
    expect(batch1.every((b) => b.specSource === "BEE/Manufacturer Rated Spec")).toBe(
      true
    );

    const existingPlusBatch1 = [
      ...hotel.dataset.appliances.map((a) => a.id),
      ...batch1.map((b) => b.appliance.id),
    ];
    const batch2 = buildCustomDeviceEntries(
      {
        specId: spec.id,
        brand: "Atomberg",
        quantity: 2,
        zoneType: "room",
        roomNumber: "101",
        zoneId: "room-101",
        floor: 1,
        dailyHours: 10,
        manualRatedPowerWatts: 34,
        manualDutyCycle: 1,
      },
      existingPlusBatch1
    );
    expect(batch2).toHaveLength(2);
    expect(batch2.every((b) => b.specSource === "Editable Estimate")).toBe(true);
    expect(batch2.every((b) => b.appliance.avgOperatingPowerWatts === 34)).toBe(true);

    const allAppliances = [
      ...hotel.dataset.appliances,
      ...batch1.map((b) => b.appliance),
      ...batch2.map((b) => b.appliance),
    ];
    const uniqueCheck = validateUniqueAppliances(allAppliances);
    expect(uniqueCheck.valid).toBe(true);
    expect(uniqueCheck.duplicateIds).toEqual([]);

    // Brand mismatch throws instead of silently using wrong brand
    expect(() =>
      buildCustomDeviceEntries({
        specId: spec.id,
        brand: "Crompton",
        quantity: 1,
        zoneType: "common_area",
        zoneId: "zone-corridors",
        floor: 1,
        dailyHours: 8,
      })
    ).toThrow(/Brand mismatch/);
  });

  it("integrates custom devices cleanly via simulationStore into Savings Lab simulation and uploaded_csv mode", () => {
    const store = useSimulationStore.getState();
    store.clearCustomDevices();

    const lgAc = findBrandSpec({
      applianceType: "ac",
      brand: "LG",
      capacity: "1.5 Ton",
      energyRating: "5★",
    })!;

    const added = store.addCustomDevices(
      {
        specId: lgAc.id,
        brand: "LG",
        quantity: 2,
        zoneType: "common_area",
        zoneId: "zone-general",
        floor: 1,
        dailyHours: 6,
      },
      hotel.dataset.appliances.map((a) => a.id)
    );
    expect(added).toHaveLength(2);
    expect(added[0].appliance.avgOperatingPowerWatts).toBe(
      computeEffectiveWatts(lgAc.ratedPowerWatts, lgAc.assumedDutyCycle)
    );

    const model = resolveActiveBuildingModel({
      dataSourceMode: "uploaded_csv",
      hotelDataset: hotel.dataset,
      customBuilding: null,
      customDevices: useSimulationStore.getState().customDevices,
      targetBillLabel: "September 2026",
      actualBilledDailyKwh: 50,
    });
    expect(model).not.toBeNull();
    expect(model?.origin).toBe("custom_devices_only");
    expect(model?.appliances).toHaveLength(2);

    const sim = computeWholeBuildingSimulation({
      appliances: model!.appliances,
      operatingSchedules: model!.operatingSchedules,
      occupancy: model!.occupancy,
      replacementOptions: hotel.dataset.replacementOptions,
      previousBillLabel: "September 2026",
      targetBillLabel: "September 2026",
      roomOverrides: {},
      globalControls: DEFAULT_GLOBAL_CONTROLS,
      ratePerKwh: 10,
      daysPerMonth: 30,
    });

    // 2 * 917W * 6h * 30d / 1000 = 330.12 kWh
    expect(sim.baselineMonthlyKwh).toBe(330.12);

    // Non-mutating merge preserves originalHotelDataset count
    const mergedHotel = mergeCustomDevicesIntoModel({
      rooms: hotel.dataset.rooms,
      appliances: hotel.dataset.appliances,
      operatingSchedules: hotel.dataset.operatingSchedules,
      customDevices: useSimulationStore.getState().customDevices,
      targetBillLabel: "August 2026",
    });
    expect(mergedHotel.appliances).toHaveLength(
      hotel.dataset.appliances.length + 2
    );

    store.clearCustomDevices();
  });
});
