import Papa from "papaparse";
import type {
  ApplianceRecord,
  BuildingConfig,
  OccupancyRecord,
  OperatingSchedulesFile,
  ReplacementOption,
  RoomRecord,
} from "@/types";
import type { GeneratedCustomBuilding } from "@/lib/simulation/custom-building";
import { roundTo } from "@/lib/calculations/normalization";

export const ROOM_CSV_ALIASES: Record<string, string[]> = {
  room_number: ["room_number", "room", "room_no", "room_id", "unit"],
  floor: ["floor", "level"],
  occupied: ["occupied", "is_occupied", "occupancy", "status"],
  ac_hours: ["ac_hours", "ac_hrs", "cooling_hours", "hours"],
  measured_kwh: ["measured_kwh", "kwh", "daily_kwh", "units"],
  ac_power_watts: ["ac_power_watts", "ac_watts", "watts"],
};

export interface ParsedRoomRow {
  roomNumber: string;
  floor: number;
  occupied: boolean;
  acHours: number;
  measuredDailyKwh: number | null;
  acPowerWatts: number;
}

export interface ParsedRoomCsvResult {
  valid: boolean;
  records: ParsedRoomRow[];
  mappedColumns: Record<string, string>;
  missingColumns: string[];
  duplicates: string[];
  issues: Array<{ row: number; field: string; message: string }>;
}

export const SAMPLE_ROOM_CSV_TEMPLATE = [
  "room_number,floor,occupied,ac_hours,measured_kwh,ac_power_watts",
  "101,1,true,3.0,5.2,1200",
  "102,1,true,2.5,4.4,1200",
  "103,1,false,5.0,6.2,1200",
  "104,1,false,0.0,0.2,1200",
  "201,2,true,2.0,3.8,1200",
  "202,2,false,4.5,5.6,1200",
  "203,2,true,3.5,5.8,1200",
  "204,2,true,2.0,3.6,1200",
].join("\n");

function parseBooleanOccupancy(raw: string): boolean | null {
  const val = raw.trim().toLowerCase();
  if (["true", "yes", "1", "occupied", "occ", "full"].includes(val)) return true;
  if (["false", "no", "0", "unoccupied", "empty", "vacant"].includes(val)) return false;
  return null;
}

function inferFloor(roomNumber: string): number {
  const match = roomNumber.match(/^(\d)/);
  if (match) {
    const n = Number(match[1]);
    if (n >= 1 && n <= 20) return n;
  }
  return 1;
}

export function parseAndValidateRoomCsv(csvText: string): ParsedRoomCsvResult {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim().toLowerCase(),
  });

  const headers = (parsed.meta.fields ?? []).map((h) => h.trim().toLowerCase());
  const mappedColumns: Record<string, string> = {};
  for (const [canonical, aliases] of Object.entries(ROOM_CSV_ALIASES)) {
    const match = headers.find((h) => aliases.includes(h));
    if (match) mappedColumns[canonical] = match;
  }

  const required = ["room_number", "occupied"] as const;
  const missingColumns = required.filter((c) => !mappedColumns[c]);
  if (missingColumns.length > 0) {
    return {
      valid: false,
      records: [],
      mappedColumns,
      missingColumns,
      duplicates: [],
      issues: missingColumns.map((col) => ({
        row: 0,
        field: col,
        message: `Missing required column "${col}" (aliases: ${ROOM_CSV_ALIASES[col].join(", ")})`,
      })),
    };
  }

  const pick = (row: Record<string, string>, canonical: string): string => {
    const h = mappedColumns[canonical];
    return h ? (row[h] ?? "").trim() : "";
  };

  const records: ParsedRoomRow[] = [];
  const issues: ParsedRoomCsvResult["issues"] = [];
  const duplicates: string[] = [];
  const seenRooms = new Set<string>();

  parsed.data.forEach((row, idx) => {
    const rowNum = idx + 2;
    const roomNumber = pick(row, "room_number");
    if (!roomNumber) {
      issues.push({ row: rowNum, field: "room_number", message: "Missing room_number" });
      return;
    }
    if (seenRooms.has(roomNumber.toLowerCase())) {
      duplicates.push(`Duplicate room "${roomNumber}" (row ${rowNum})`);
      return;
    }
    seenRooms.add(roomNumber.toLowerCase());

    const occRaw = pick(row, "occupied");
    const occupied = parseBooleanOccupancy(occRaw);
    if (occupied === null) {
      issues.push({
        row: rowNum,
        field: "occupied",
        message: `Invalid occupancy value "${occRaw}" (use true/false, yes/no, occupied/empty/vacant)`,
      });
      return;
    }

    const floorRaw = pick(row, "floor");
    const floor = floorRaw ? Number(floorRaw) : inferFloor(roomNumber);
    if (!Number.isInteger(floor) || floor < 1 || floor > 20) {
      issues.push({ row: rowNum, field: "floor", message: `Invalid floor "${floorRaw}"` });
      return;
    }

    const acHoursRaw = pick(row, "ac_hours");
    const acHours = acHoursRaw ? Number(acHoursRaw) : 0;
    if (!Number.isFinite(acHours) || acHours < 0 || acHours > 24) {
      issues.push({ row: rowNum, field: "ac_hours", message: `ac_hours must be 0–24 (got "${acHoursRaw}")` });
      return;
    }

    const wattsRaw = pick(row, "ac_power_watts");
    const acPowerWatts = wattsRaw ? Number(wattsRaw) : 1200;
    if (!Number.isFinite(acPowerWatts) || acPowerWatts < 0) {
      issues.push({ row: rowNum, field: "ac_power_watts", message: `Invalid ac_power_watts "${wattsRaw}"` });
      return;
    }

    const kwhRaw = pick(row, "measured_kwh");
    let measuredDailyKwh: number | null = null;
    if (kwhRaw) {
      const k = Number(kwhRaw);
      if (!Number.isFinite(k) || k < 0) {
        issues.push({ row: rowNum, field: "measured_kwh", message: `Invalid measured_kwh "${kwhRaw}"` });
        return;
      }
      measuredDailyKwh = k;
    }

    records.push({
      roomNumber,
      floor,
      occupied,
      acHours,
      measuredDailyKwh,
      acPowerWatts,
    });
  });

  if (records.length === 0 && issues.length === 0) {
    issues.push({ row: 0, field: "csv", message: "CSV contains no room rows." });
  }

  return {
    valid: issues.length === 0 && duplicates.length === 0 && records.length > 0,
    records,
    mappedColumns,
    missingColumns,
    duplicates,
    issues,
  };
}

/**
 * Converts validated room-level submeter CSV rows into the canonical building structure
 * rendered directly by the 3D & 2D Digital Twin.
 */
export function buildDatasetFromRoomCsv(params: {
  records: ParsedRoomRow[];
  fileName: string;
  targetBillLabel: string;
  actualBilledDailyKwh: number;
  replacementOptions: ReplacementOption[];
}): GeneratedCustomBuilding {
  const { records, fileName, targetBillLabel, actualBilledDailyKwh, replacementOptions } = params;
  const hasOpt = (id: string) => replacementOptions.some((o) => o.id === id);
  const acOpts = ["opt-ac-4star-lg", "opt-ac-5star-daikin"].filter(hasOpt);

  const floorSet = new Set(records.map((r) => r.floor));
  const floors = Math.max(1, ...Array.from(floorSet));
  const roomsPerFloor = Math.max(
    1,
    ...Array.from(floorSet).map((f) => records.filter((r) => r.floor === f).length)
  );

  const rooms: RoomRecord[] = [];
  const appliances: ApplianceRecord[] = [];
  const roomOccupancy: OccupancyRecord["roomOccupancy"] = {};
  const schedules: OperatingSchedulesFile["months"][string]["schedules"] = [];

  let sumRoomDailyKwh = 0;

  for (const r of records) {
    const roomId = `submeter-room-${r.roomNumber}`;
    const acId = `submeter-ac-${r.roomNumber}`;
    const hasAC = r.acHours > 0 || r.acPowerWatts > 0;
    const applianceIds: string[] = [];

    if (hasAC) {
      applianceIds.push(acId);
      appliances.push({
        id: acId,
        brand: "Uploaded",
        type: "ac",
        energyRating: "—",
        capacity: `${r.acPowerWatts}W`,
        avgOperatingPowerWatts: r.acPowerWatts,
        isPowerConfigurable: true,
        powerAssumptionNote: `From uploaded room CSV (${fileName}).`,
        zoneId: roomId,
        zoneType: "room",
        roomNumber: r.roomNumber,
        floor: r.floor,
        active: true,
        replacementOptionIds: acOpts,
      });
      schedules.push({
        applianceId: acId,
        dailyOperatingHours: r.acHours,
        wallClockOnHours: r.acHours,
        compressorDutyCycle: 1,
        overnightShare: 0,
        scheduleNote: `Uploaded from ${fileName}`,
      });
    }

    const rowDailyKwh =
      r.measuredDailyKwh !== null ? r.measuredDailyKwh : (r.acPowerWatts * r.acHours) / 1000;
    sumRoomDailyKwh += rowDailyKwh;

    // If user uploaded extra measured_kwh beyond ac_hours * watts, represent it honestly as a base room load item
    const acEstimatedKwh = (r.acPowerWatts * r.acHours) / 1000;
    const otherKwh = r.measuredDailyKwh !== null ? r.measuredDailyKwh - acEstimatedKwh : 0;
    if (otherKwh > 0.01) {
      const otherId = `submeter-base-${r.roomNumber}`;
      applianceIds.push(otherId);
      const watts = roundTo((otherKwh * 1000) / 24, 1);
      appliances.push({
        id: otherId,
        brand: "Submeter",
        type: "led",
        energyRating: "—",
        capacity: "Other loads",
        avgOperatingPowerWatts: watts,
        isPowerConfigurable: false,
        powerAssumptionNote: `Residual room submeter load from ${fileName} (lights, fan, TV, sockets).`,
        zoneId: roomId,
        zoneType: "room",
        roomNumber: r.roomNumber,
        floor: r.floor,
        active: true,
        replacementOptionIds: [],
      });
      schedules.push({
        applianceId: otherId,
        dailyOperatingHours: 24,
        overnightShare: 0.25,
      });
    }

    roomOccupancy[r.roomNumber] = {
      occupied: r.occupied,
      occupiedDays: r.occupied ? 30 : 0,
      notes: `Uploaded room record from ${fileName}`,
    };

    rooms.push({
      id: roomId,
      roomNumber: r.roomNumber,
      floor: r.floor,
      zoneType: "guest_room",
      category: hasAC ? "ac_deluxe" : "standard_non_ac",
      hasAC,
      hasWaterHeater: false,
      applianceIds,
    });
  }

  const expectedRounded = roundTo(sumRoomDailyKwh, 2);
  const actualRounded = roundTo(actualBilledDailyKwh, 2);
  const gapKwh = roundTo(actualRounded - expectedRounded, 2);
  const gapPct = expectedRounded > 0 ? roundTo((gapKwh / expectedRounded) * 100, 1) : null;

  let gapStatus: GeneratedCustomBuilding["gapAnalysis"]["gapStatus"] = "aligned";
  let summaryNote =
    "Sum of uploaded room submeters closely matches the main utility bill daily average.";
  if (gapKwh > Math.max(3, expectedRounded * 0.1)) {
    gapStatus = "higher_than_expected";
    summaryNote = `Main bill is +${gapKwh} kWh/day higher than summed rooms — likely common areas (corridors, kitchen, lifts, water pumps) not included in room CSV.`;
  } else if (gapKwh < -Math.max(3, expectedRounded * 0.1)) {
    gapStatus = "lower_than_expected";
    summaryNote = `Summed room CSV exceeds main bill by ${Math.abs(gapKwh)} kWh/day — verify units (kWh/day vs monthly kWh) and billing period.`;
  }

  const occCount = records.filter((r) => r.occupied).length;
  const building: BuildingConfig = {
    id: `uploaded-rooms-${Date.now()}`,
    name: fileName.replace(/\.csv$/i, ""),
    type: "hotel",
    location: {
      city: "Uploaded Room CSV",
      state: "Submeter Data",
      country: "India",
      utilityNote: "Built directly from uploaded room-level submeter/occupancy records.",
    },
    floors,
    roomsPerFloor,
    totalRooms: rooms.length,
    commonAreas: [],
    historicalMonths: 1,
    defaultTariffRatePerKwh: 10,
    currency: "INR",
    syntheticData: true,
    disclaimer: `UPLOADED ROOM SUBMETER DATA (${fileName}) — Room colors & anomalies derive directly from your uploaded CSV rows.`,
  };

  return {
    building,
    rooms,
    appliances,
    occupancy: [
      {
        billLabel: targetBillLabel,
        startDate: "2026-08-01",
        endDate: "2026-08-30",
        billingDays: 30,
        averageOccupancyRate: records.length > 0 ? roundTo(occCount / records.length, 2) : 0,
        roomOccupancy,
        syntheticData: true,
      },
    ],
    operatingSchedules: {
      datasetId: building.id,
      syntheticData: true,
      powerModelNote: `Loaded directly from room-level CSV "${fileName}".`,
      months: {
        [targetBillLabel]: {
          billLabel: targetBillLabel,
          billingDays: 30,
          expectedTotalKwh: roundTo(expectedRounded * 30, 2),
          schedules,
        },
      },
    },
    originKind: "uploaded_room_csv",
    originLabel: `Uploaded Room Submeter Data (${fileName})`,
    gapAnalysis: {
      expectedModelledDailyKwh: expectedRounded,
      actualBilledDailyKwh: actualRounded,
      unexplainedGapDailyKwh: gapKwh,
      unexplainedGapPct: gapPct,
      gapStatus,
      summaryNote,
    },
  };
}
