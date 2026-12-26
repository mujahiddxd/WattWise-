import { z } from "zod";
import rawCatalog from "@/data/appliance-alternatives/brand-catalog.json";
import type {
  ApplianceRecord,
  ApplianceType,
  BrandCatalogEntry,
  MonthlyApplianceSchedule,
  OperatingSchedulesFile,
  ReplacementOption,
  RoomRecord,
  SpecSource,
} from "@/types";
import { validateUniqueAppliances } from "./appliance-energy";
import { roundTo } from "./normalization";

export const BrandCatalogEntrySchema = z.object({
  id: z.string().min(1),
  applianceType: z.enum([
    "ac",
    "fan",
    "led",
    "tv",
    "water_heater",
    "refrigerator",
  ]),
  brand: z.string().min(1),
  modelSeries: z.string().min(1),
  capacity: z.string().min(1),
  energyRating: z.string().min(1),
  ratedPowerWatts: z.number().positive(),
  assumedDutyCycle: z.number().positive().max(1),
  avgOperatingPowerWatts: z.number().positive(),
  estimatedPriceInr: z.number().nonnegative(),
  specSource: z.enum(["BEE/Manufacturer Rated Spec", "Editable Estimate"]),
  sourceReference: z.string().min(1),
});

export const BrandCatalogSchema = z
  .array(BrandCatalogEntrySchema)
  .min(1)
  .refine(
    (entries) => new Set(entries.map((e) => e.id)).size === entries.length,
    "Brand catalog contains duplicate entry IDs"
  );

export const BRAND_CATALOG: ReadonlyArray<BrandCatalogEntry> =
  BrandCatalogSchema.parse(rawCatalog);

export function getBrandsForType(type: ApplianceType): string[] {
  const seen = new Set<string>();
  const brands: string[] = [];
  for (const entry of BRAND_CATALOG) {
    if (entry.applianceType !== type) continue;
    if (!seen.has(entry.brand)) {
      seen.add(entry.brand);
      brands.push(entry.brand);
    }
  }
  return brands;
}

/**
 * Returns specs strictly matching `type` and `brand` (case-insensitive).
 * Never silently falls back to another brand.
 */
export function getSpecsForTypeAndBrand(
  type: ApplianceType,
  brand: string
): BrandCatalogEntry[] {
  const cleanBrand = brand.trim().toLowerCase();
  if (!cleanBrand) return [];
  return BRAND_CATALOG.filter(
    (entry) =>
      entry.applianceType === type &&
      entry.brand.toLowerCase() === cleanBrand
  );
}

export function findBrandSpecById(id: string): BrandCatalogEntry | null {
  return BRAND_CATALOG.find((entry) => entry.id === id) ?? null;
}

/**
 * Strict lookup by applianceType + brand (+ optional capacity / energyRating).
 * Returns null instead of silently swapping to a different brand if no match exists.
 */
export function findBrandSpec(params: {
  applianceType: ApplianceType;
  brand: string;
  capacity?: string;
  energyRating?: string;
}): BrandCatalogEntry | null {
  const matches = getSpecsForTypeAndBrand(params.applianceType, params.brand);
  if (matches.length === 0) return null;

  const filtered = matches.filter((m) => {
    if (
      params.capacity &&
      m.capacity.toLowerCase() !== params.capacity.trim().toLowerCase()
    ) {
      return false;
    }
    if (
      params.energyRating &&
      m.energyRating.toLowerCase() !== params.energyRating.trim().toLowerCase()
    ) {
      return false;
    }
    return true;
  });

  return filtered[0] ?? null;
}

export function computeEffectiveWatts(
  ratedPowerWatts: number,
  assumedDutyCycle: number
): number {
  if (!Number.isFinite(ratedPowerWatts) || ratedPowerWatts <= 0) {
    throw new Error(`Invalid ratedPowerWatts (${ratedPowerWatts})`);
  }
  if (
    !Number.isFinite(assumedDutyCycle) ||
    assumedDutyCycle <= 0 ||
    assumedDutyCycle > 1
  ) {
    throw new Error(`Invalid assumedDutyCycle (${assumedDutyCycle})`);
  }
  return roundTo(ratedPowerWatts * assumedDutyCycle, 0);
}

export function brandSpecToReplacementOption(
  spec: BrandCatalogEntry,
  overrides?: {
    manualRatedWatts?: number;
    manualDutyCycle?: number;
  }
): ReplacementOption {
  const isManual =
    overrides?.manualRatedWatts !== undefined ||
    overrides?.manualDutyCycle !== undefined;
  const rated = overrides?.manualRatedWatts ?? spec.ratedPowerWatts;
  const duty = overrides?.manualDutyCycle ?? spec.assumedDutyCycle;
  const avgWatts = isManual
    ? computeEffectiveWatts(rated, duty)
    : spec.avgOperatingPowerWatts;
  const effectiveSource: SpecSource = isManual
    ? "Editable Estimate"
    : spec.specSource;

  return {
    id: isManual ? `brand-manual-${spec.id}` : `brand-${spec.id}`,
    applianceType: spec.applianceType,
    brand: spec.brand,
    modelLabel: `${spec.modelSeries} [${effectiveSource}]`,
    energyRating: spec.energyRating,
    capacity: spec.capacity,
    avgOperatingPowerWatts: avgWatts,
    estimatedInvestmentInr: spec.estimatedPriceInr,
    powerAssumptionNote: `${effectiveSource}: ${rated}W rated × ${duty} assumed duty cycle = ${avgWatts}W avg. ${spec.sourceReference}`,
    syntheticData: true,
    beeContextNote: spec.sourceReference,
  };
}

export const CustomDeviceInputSchema = z.object({
  specId: z.string().min(1, "Select a brand model specification"),
  brand: z.string().min(1, "Brand is required"),
  quantity: z.coerce.number().int().min(1).max(50),
  zoneType: z.enum(["room", "common_area"]),
  roomNumber: z.string().optional(),
  zoneId: z.string().min(1),
  floor: z.coerce.number().int().min(1).max(20),
  dailyHours: z.coerce.number().min(0).max(24),
  manualRatedPowerWatts: z.coerce.number().positive().max(25000).optional(),
  manualDutyCycle: z.coerce.number().gt(0).lte(1).optional(),
});

export type CustomDeviceInput = z.infer<typeof CustomDeviceInputSchema>;

export interface CustomDeviceEntry {
  appliance: ApplianceRecord;
  dailyHours: number;
  ratedPowerWatts: number;
  assumedDutyCycle: number;
  specSource: SpecSource;
  modelSeries: string;
}

function slugify(val: string): string {
  return val
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Builds `quantity` custom device entries strictly honoring the chosen brand spec
 * (never silently swapping to a default brand) and guaranteeing zero duplicate IDs
 * against `existingApplianceIds`.
 */
export function buildCustomDeviceEntries(
  rawInput: CustomDeviceInput,
  existingApplianceIds: string[] = []
): CustomDeviceEntry[] {
  const input = CustomDeviceInputSchema.parse(rawInput);
  const spec = findBrandSpecById(input.specId);
  if (!spec) {
    throw new Error(`Unknown brand catalog specification "${input.specId}".`);
  }
  if (spec.brand.toLowerCase() !== input.brand.trim().toLowerCase()) {
    throw new Error(
      `Brand mismatch: expected "${input.brand}", specification "${spec.id}" belongs to "${spec.brand}".`
    );
  }

  const isManualOverride =
    input.manualRatedPowerWatts !== undefined ||
    input.manualDutyCycle !== undefined;
  const ratedPowerWatts = input.manualRatedPowerWatts ?? spec.ratedPowerWatts;
  const assumedDutyCycle = input.manualDutyCycle ?? spec.assumedDutyCycle;
  const avgOperatingPowerWatts = isManualOverride
    ? computeEffectiveWatts(ratedPowerWatts, assumedDutyCycle)
    : spec.avgOperatingPowerWatts;
  const specSource: SpecSource = isManualOverride
    ? "Editable Estimate"
    : spec.specSource;

  const usedIds = new Set(existingApplianceIds);
  const entries: CustomDeviceEntry[] = [];
  const prefix = `custom-dev-${spec.applianceType}-${slugify(spec.brand)}-${slugify(input.zoneId)}`;

  let seq = 1;
  for (let i = 0; i < input.quantity; i++) {
    let id = `${prefix}-${seq}`;
    while (usedIds.has(id)) {
      seq += 1;
      id = `${prefix}-${seq}`;
    }
    usedIds.add(id);
    seq += 1;

    const appliance: ApplianceRecord = {
      id,
      brand: spec.brand,
      type: spec.applianceType,
      energyRating: spec.energyRating,
      capacity: spec.capacity,
      avgOperatingPowerWatts,
      ratedPowerWatts,
      assumedDutyCycle,
      specSource,
      isPowerConfigurable: true,
      powerAssumptionNote: isManualOverride
        ? `Editable Estimate (user nameplate/wattmeter override): ${ratedPowerWatts}W × ${assumedDutyCycle} duty cycle = ${avgOperatingPowerWatts}W (${spec.brand} ${spec.modelSeries}).`
        : `${spec.specSource}: ${ratedPowerWatts}W rated × ${assumedDutyCycle} assumed duty cycle = ${avgOperatingPowerWatts}W avg (${spec.brand} ${spec.modelSeries}). ${spec.sourceReference}`,
      zoneId: input.zoneId,
      zoneType: input.zoneType,
      ...(input.zoneType === "room" && input.roomNumber
        ? { roomNumber: input.roomNumber }
        : {}),
      floor: input.floor,
      active: true,
      replacementOptionIds: [],
    };

    entries.push({
      appliance,
      dailyHours: input.dailyHours,
      ratedPowerWatts,
      assumedDutyCycle,
      specSource,
      modelSeries: spec.modelSeries,
    });
  }

  return entries;
}

/**
 * Non-mutating merge of user-added custom devices into rooms, appliances, and schedules
 * for simulation, Digital Twin, and Audit Report calculations.
 */
export function mergeCustomDevicesIntoModel(params: {
  rooms: RoomRecord[];
  appliances: ApplianceRecord[];
  operatingSchedules: OperatingSchedulesFile;
  customDevices: CustomDeviceEntry[];
  targetBillLabel: string;
}): {
  rooms: RoomRecord[];
  appliances: ApplianceRecord[];
  operatingSchedules: OperatingSchedulesFile;
} {
  const { rooms, appliances, operatingSchedules, customDevices, targetBillLabel } =
    params;
  if (customDevices.length === 0) {
    return { rooms, appliances, operatingSchedules };
  }

  const seenIds = new Set(appliances.map((a) => a.id));
  const addedAppliances: ApplianceRecord[] = [];
  const addedSchedules: MonthlyApplianceSchedule[] = [];

  for (const entry of customDevices) {
    if (seenIds.has(entry.appliance.id)) continue;
    seenIds.add(entry.appliance.id);
    addedAppliances.push(entry.appliance);
    addedSchedules.push({
      applianceId: entry.appliance.id,
      dailyOperatingHours: entry.dailyHours,
      ...(entry.appliance.type === "ac"
        ? { compressorDutyCycle: entry.assumedDutyCycle }
        : {}),
      overnightShare: entry.appliance.type === "refrigerator" ? 0.25 : 0.1,
      scheduleNote: `User-added ${entry.appliance.brand} ${entry.modelSeries} (${entry.specSource})`,
    });
  }

  const mergedAppliances = [...appliances, ...addedAppliances];
  const uniqueCheck = validateUniqueAppliances(mergedAppliances);
  if (!uniqueCheck.valid) {
    throw new Error(
      `Duplicate appliance IDs detected while merging custom devices: ${uniqueCheck.duplicateIds.join(", ")}`
    );
  }

  const roomAdditions = new Map<string, string[]>();
  for (const app of addedAppliances) {
    if (app.zoneType === "room" && app.roomNumber) {
      const list = roomAdditions.get(app.roomNumber) ?? [];
      list.push(app.id);
      roomAdditions.set(app.roomNumber, list);
    }
  }

  const mergedRooms = rooms.map((r) => {
    const extra = roomAdditions.get(r.roomNumber);
    if (!extra) return r;
    return {
      ...r,
      hasAC: r.hasAC || addedAppliances.some((a) => extra.includes(a.id) && a.type === "ac"),
      hasWaterHeater:
        r.hasWaterHeater ||
        addedAppliances.some((a) => extra.includes(a.id) && a.type === "water_heater"),
      applianceIds: [...r.applianceIds, ...extra],
    };
  });

  const existingMonth =
    operatingSchedules.months[targetBillLabel] ??
    Object.values(operatingSchedules.months)[0];
  const nextMonths: OperatingSchedulesFile["months"] = {
    ...operatingSchedules.months,
  };
  if (existingMonth) {
    const existingAppIds = new Set(existingMonth.schedules.map((s) => s.applianceId));
    nextMonths[targetBillLabel] = {
      ...existingMonth,
      billLabel: targetBillLabel,
      schedules: [
        ...existingMonth.schedules,
        ...addedSchedules.filter((s) => !existingAppIds.has(s.applianceId)),
      ],
    };
  } else {
    nextMonths[targetBillLabel] = {
      billLabel: targetBillLabel,
      billingDays: 30,
      expectedTotalKwh: 0,
      schedules: addedSchedules,
    };
  }

  return {
    rooms: mergedRooms,
    appliances: mergedAppliances,
    operatingSchedules: {
      ...operatingSchedules,
      months: nextMonths,
    },
  };
}
