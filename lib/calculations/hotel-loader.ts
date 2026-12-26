import fs from "node:fs";
import path from "node:path";
import Papa from "papaparse";
import { z } from "zod";
import type {
  ApplianceRecord,
  BillRecord,
  BuildingConfig,
  HourlyConsumptionRecord,
  OccupancyRecord,
  OperatingSchedulesFile,
  ReplacementOption,
  RoomRecord,
} from "@/types";

const optionalNum = z.preprocess((val) => {
  if (val === null || val === undefined || val === "") return undefined;
  return val;
}, z.coerce.number().nonnegative().optional());

const BillCsvRowSchema = z.object({
  id: z.string().min(1),
  bill_label: z.string().min(1),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  billing_days: z.coerce.number().int().positive(),
  total_kwh: z.coerce.number().nonnegative(),
  total_bill_inr: z.coerce.number().nonnegative(),
  tariff_rate_per_kwh: z.coerce.number().nonnegative(),
  tariff_category: z.string().min(1),
  synthetic_data: z.enum(["true", "false"]),
  consumer_number: z.string().optional(),
  meter_id: z.string().optional(),
  previous_reading_kwh: optionalNum,
  current_reading_kwh: optionalNum,
  sanctioned_load_kw: optionalNum,
  max_demand_kw: optionalNum,
});

const HourlyCsvRowSchema = z.object({
  bill_label: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hour: z.coerce.number().int().min(0).max(23),
  kwh: z.coerce.number().nonnegative(),
  is_overnight: z.enum(["true", "false"]),
  synthetic_data: z.enum(["true", "false"]),
});

export interface LoadedHotelDataset {
  building: BuildingConfig;
  rooms: RoomRecord[];
  appliances: ApplianceRecord[];
  occupancy: OccupancyRecord[];
  operatingSchedules: OperatingSchedulesFile;
  replacementOptions: ReplacementOption[];
  bills: BillRecord[];
  hourlyConsumption: HourlyConsumptionRecord[];
}

const datasetCache = new Map<string, LoadedHotelDataset>();

export function loadHotelDataset(
  baseDir = path.join(process.cwd(), "data", "hotel")
): LoadedHotelDataset {
  const resolvedDir = path.resolve(baseDir);
  const cached = datasetCache.get(resolvedDir);
  if (cached) return cached;

  const readJson = <T>(fileName: string): T => {
    const raw = fs.readFileSync(path.join(resolvedDir, fileName), "utf-8");
    return JSON.parse(raw) as T;
  };

  const billsRaw = fs.readFileSync(path.join(resolvedDir, "bills.csv"), "utf-8");
  const parsedBills = Papa.parse<Record<string, string>>(billsRaw, {
    header: true,
    skipEmptyLines: true,
  });
  if (parsedBills.errors.length > 0) {
    throw new Error(`bills.csv parse error: ${parsedBills.errors[0].message}`);
  }
  const bills: BillRecord[] = parsedBills.data.map((row) => {
    const v = BillCsvRowSchema.parse(row);
    return {
      id: v.id,
      billLabel: v.bill_label,
      startDate: v.start_date,
      endDate: v.end_date,
      billingDays: v.billing_days,
      totalKwh: v.total_kwh,
      totalBillInr: v.total_bill_inr,
      tariffRatePerKwh: v.tariff_rate_per_kwh,
      tariffCategory: v.tariff_category,
      syntheticData: v.synthetic_data === "true",
      sourceFile: "data/hotel/bills.csv",
      ingestionSource: "hotel_demo",
      ...(v.consumer_number ? { consumerNumber: v.consumer_number } : {}),
      ...(v.meter_id ? { meterId: v.meter_id } : {}),
      ...(v.previous_reading_kwh !== undefined
        ? { previousReadingKwh: v.previous_reading_kwh }
        : {}),
      ...(v.current_reading_kwh !== undefined
        ? { currentReadingKwh: v.current_reading_kwh }
        : {}),
      ...(v.sanctioned_load_kw !== undefined
        ? { sanctionedLoadKw: v.sanctioned_load_kw }
        : {}),
      ...(v.max_demand_kw !== undefined ? { maxDemandKw: v.max_demand_kw } : {}),
    };
  });

  const hourlyRaw = fs.readFileSync(path.join(resolvedDir, "hourly-consumption.csv"), "utf-8");
  const parsedHourly = Papa.parse<Record<string, string>>(hourlyRaw, {
    header: true,
    skipEmptyLines: true,
  });
  if (parsedHourly.errors.length > 0) {
    throw new Error(`hourly-consumption.csv parse error: ${parsedHourly.errors[0].message}`);
  }
  const hourlyConsumption: HourlyConsumptionRecord[] = parsedHourly.data.map((row) => {
    const v = HourlyCsvRowSchema.parse(row);
    return {
      billLabel: v.bill_label,
      date: v.date,
      hour: v.hour,
      kwh: v.kwh,
      isOvernight: v.is_overnight === "true",
      syntheticData: v.synthetic_data === "true",
    };
  });

  const loaded: LoadedHotelDataset = {
    building: readJson<BuildingConfig>("building.json"),
    rooms: readJson<RoomRecord[]>("rooms.json"),
    appliances: readJson<ApplianceRecord[]>("appliances.json"),
    occupancy: readJson<OccupancyRecord[]>("occupancy.json"),
    operatingSchedules: readJson<OperatingSchedulesFile>("operating-schedules.json"),
    replacementOptions: readJson<ReplacementOption[]>("replacement-options.json"),
    bills,
    hourlyConsumption,
  };

  datasetCache.set(resolvedDir, loaded);
  return loaded;
}
