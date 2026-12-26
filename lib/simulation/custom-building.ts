import type {
  ApplianceRecord,
  BuildingConfig,
  OccupancyRecord,
  OperatingSchedulesFile,
  ReplacementOption,
  RoomRecord,
} from "@/types";
import { calculateApplianceEnergy } from "@/lib/calculations/appliance-energy";
import { roundTo } from "@/lib/calculations/normalization";

export interface CustomBuildingConfig {
  name: string;
  floors: number;
  roomsPerFloor: number;
  acCoverage: "all" | "lower_half" | "none";
  hasWaterHeaters: boolean;
  hasReception: boolean;
  hasKitchen: boolean;
  assumedOccupancyPct: number;
  assumedAcHoursPerDay: number;
  assumedFanHoursPerDay: number;
  /** Latest actual billed daily kWh (from uploaded CSV or demo bill) to compare against expected modelled load. */
  actualBilledDailyKwh: number;
  targetBillLabel: string;
}

export interface GeneratedCustomBuilding {
  building: BuildingConfig;
  rooms: RoomRecord[];
  appliances: ApplianceRecord[];
  occupancy: OccupancyRecord[];
  operatingSchedules: OperatingSchedulesFile;
  originKind?: "custom_builder" | "uploaded_room_csv";
  originLabel?: string;
  gapAnalysis: {
    expectedModelledDailyKwh: number;
    actualBilledDailyKwh: number;
    unexplainedGapDailyKwh: number;
    unexplainedGapPct: number | null;
    gapStatus: "higher_than_expected" | "aligned" | "lower_than_expected";
    summaryNote: string;
  };
}

/**
 * Generates a fully data-driven custom hotel dataset from user-supplied dimensions
 * and operating assumptions. Clearly labeled as USER-CONFIGURED MODELLED ESTIMATE
 * — never presented as measured room-level submeter data.
 */
export function generateCustomHotelDataset(
  config: CustomBuildingConfig,
  existingReplacementOptions: ReplacementOption[] = []
): GeneratedCustomBuilding {
  const floors = Math.max(1, Math.min(8, Math.round(config.floors)));
  const roomsPerFloor = Math.max(2, Math.min(10, Math.round(config.roomsPerFloor)));
  const totalRooms = floors * roomsPerFloor;
  const occRate = Math.max(10, Math.min(100, config.assumedOccupancyPct)) / 100;
  const acHours = Math.max(0, Math.min(16, config.assumedAcHoursPerDay));
  const fanHours = Math.max(0, Math.min(24, config.assumedFanHoursPerDay));
  const cleanName = config.name.trim() || "Custom Hotel";
  const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "custom-hotel";

  const hasOption = (id: string) => existingReplacementOptions.some((o) => o.id === id);
  const acOpts = ["opt-ac-4star-lg", "opt-ac-5star-daikin"].filter(hasOption);
  const fanOpts = ["opt-fan-bldc-atomberg", "opt-fan-efficient-50w"].filter(hasOption);

  const rooms: RoomRecord[] = [];
  const appliances: ApplianceRecord[] = [];
  const roomOccupancy: OccupancyRecord["roomOccupancy"] = {};
  const schedules: OperatingSchedulesFile["months"][string]["schedules"] = [];

  const targetOccupiedCount = Math.max(1, Math.round(totalRooms * occRate));
  let assignedOccupied = 0;
  let expectedDailyKwh = 0;

  for (let floor = 1; floor <= floors; floor++) {
    const floorHasAC =
      config.acCoverage === "all" ||
      (config.acCoverage === "lower_half" && floor <= Math.ceil(floors / 2));

    for (let idx = 1; idx <= roomsPerFloor; idx++) {
      const roomNumber = `${floor}${String(idx).padStart(2, "0")}`;
      const roomId = `custom-room-${roomNumber}`;
      const isOccupied = assignedOccupied < targetOccupiedCount;
      if (isOccupied) assignedOccupied += 1;

      roomOccupancy[roomNumber] = {
        occupied: isOccupied,
        occupiedDays: isOccupied ? 24 : 0,
        notes: "User-configured modelled occupancy assumption (not measured).",
      };

      const applianceIds: string[] = [];

      if (floorHasAC) {
        const id = `custom-ac-${roomNumber}`;
        applianceIds.push(id);
        appliances.push({
          id,
          brand: "Standard",
          type: "ac",
          energyRating: "3★",
          capacity: "1.5 Ton",
          avgOperatingPowerWatts: 1200,
          isPowerConfigurable: true,
          powerAssumptionNote: "User-configured modelled AC estimate (1,200W avg compressor draw).",
          zoneId: roomId,
          zoneType: "room",
          roomNumber,
          floor,
          active: true,
          replacementOptionIds: acOpts,
        });
        const hrs = isOccupied ? acHours : 0;
        schedules.push({
          applianceId: id,
          dailyOperatingHours: hrs,
          wallClockOnHours: hrs > 0 ? roundTo(hrs / 0.35, 1) : 0,
          compressorDutyCycle: hrs > 0 ? 0.35 : 0,
          overnightShare: 0.1,
        });
        expectedDailyKwh += calculateApplianceEnergy(1200, hrs, 1);
      }

      const fanId = `custom-fan-${roomNumber}`;
      applianceIds.push(fanId);
      appliances.push({
        id: fanId,
        brand: "Standard",
        type: "fan",
        energyRating: "2★",
        capacity: "1200 mm",
        avgOperatingPowerWatts: 75,
        isPowerConfigurable: true,
        powerAssumptionNote: "Modelled conventional fan (75W).",
        zoneId: roomId,
        zoneType: "room",
        roomNumber,
        floor,
        active: true,
        replacementOptionIds: fanOpts,
      });
      const roomFanHrs = isOccupied ? fanHours : 0;
      schedules.push({
        applianceId: fanId,
        dailyOperatingHours: roomFanHrs,
        overnightShare: 0.2,
      });
      expectedDailyKwh += calculateApplianceEnergy(75, roomFanHrs, 1);

      const ledId = `custom-led-${roomNumber}`;
      applianceIds.push(ledId);
      appliances.push({
        id: ledId,
        brand: "Standard",
        type: "led",
        energyRating: "4★",
        capacity: "2×12W",
        avgOperatingPowerWatts: 24,
        isPowerConfigurable: true,
        powerAssumptionNote: "Two 12W LED fixtures combined (24W).",
        zoneId: roomId,
        zoneType: "room",
        roomNumber,
        floor,
        active: true,
        replacementOptionIds: [],
      });
      const ledHrs = isOccupied ? 5 : 0;
      schedules.push({ applianceId: ledId, dailyOperatingHours: ledHrs, overnightShare: 0.05 });
      expectedDailyKwh += calculateApplianceEnergy(24, ledHrs, 1);

      if (config.hasWaterHeaters) {
        const whId = `custom-wh-${roomNumber}`;
        applianceIds.push(whId);
        appliances.push({
          id: whId,
          brand: "Standard",
          type: "water_heater",
          energyRating: "3★",
          capacity: "15 L",
          avgOperatingPowerWatts: 2000,
          isPowerConfigurable: true,
          powerAssumptionNote: "Modelled 2,000W water heater.",
          zoneId: roomId,
          zoneType: "room",
          roomNumber,
          floor,
          active: true,
          replacementOptionIds: [],
        });
        const whHrs = isOccupied ? 0.35 : 0;
        schedules.push({ applianceId: whId, dailyOperatingHours: whHrs, overnightShare: 0 });
        expectedDailyKwh += calculateApplianceEnergy(2000, whHrs, 1);
      }

      rooms.push({
        id: roomId,
        roomNumber,
        floor,
        zoneType: "guest_room",
        category: floorHasAC ? "ac_deluxe" : "standard_non_ac",
        hasAC: floorHasAC,
        hasWaterHeater: config.hasWaterHeaters,
        applianceIds,
      });
    }
  }

  const commonAreas: BuildingConfig["commonAreas"] = [
    {
      id: "zone-corridors",
      name: "Corridors",
      floor: 1,
      areaType: "corridors",
      description: `Shared hallway lighting across ${floors} floor(s).`,
    },
  ];

  // Corridor baseline LEDs
  const corLedId = "custom-led-corridors";
  appliances.push({
    id: corLedId,
    brand: "Standard",
    type: "led",
    energyRating: "4★",
    capacity: `${floors * 5}×12W`,
    avgOperatingPowerWatts: floors * 5 * 12,
    isPowerConfigurable: true,
    powerAssumptionNote: "Estimated corridor LEDs.",
    zoneId: "zone-corridors",
    zoneType: "common_area",
    floor: 1,
    active: true,
    replacementOptionIds: [],
  });
  schedules.push({ applianceId: corLedId, dailyOperatingHours: 10, overnightShare: 0.5 });
  expectedDailyKwh += calculateApplianceEnergy(floors * 5 * 12, 10, 1);

  if (config.hasReception) {
    commonAreas.push({
      id: "zone-reception",
      name: "Reception & Lobby",
      floor: 1,
      areaType: "reception",
      description: "Front desk lighting and display cooler.",
    });
    const recId = "custom-fridge-rec";
    appliances.push({
      id: recId,
      brand: "Standard",
      type: "refrigerator",
      energyRating: "3★",
      capacity: "190 L",
      avgOperatingPowerWatts: 150,
      isPowerConfigurable: true,
      powerAssumptionNote: "Estimated lobby display fridge.",
      zoneId: "zone-reception",
      zoneType: "common_area",
      floor: 1,
      active: true,
      replacementOptionIds: [],
    });
    schedules.push({ applianceId: recId, dailyOperatingHours: 24, overnightShare: 0.25 });
    expectedDailyKwh += calculateApplianceEnergy(150, 24, 1);
  }

  if (config.hasKitchen) {
    commonAreas.push({
      id: "zone-kitchen",
      name: "Kitchen",
      floor: 1,
      areaType: "kitchen",
      description: "Food prep area with two refrigeration units.",
    });
    const kitId = "custom-fridge-kit";
    appliances.push({
      id: kitId,
      brand: "Standard",
      type: "refrigerator",
      energyRating: "3★",
      capacity: "2×300 L",
      avgOperatingPowerWatts: 400,
      isPowerConfigurable: true,
      powerAssumptionNote: "Estimated kitchen refrigeration load.",
      zoneId: "zone-kitchen",
      zoneType: "common_area",
      floor: 1,
      active: true,
      replacementOptionIds: [],
    });
    schedules.push({ applianceId: kitId, dailyOperatingHours: 24, overnightShare: 0.25 });
    expectedDailyKwh += calculateApplianceEnergy(400, 24, 1);
  }

  const expectedRounded = roundTo(expectedDailyKwh, 2);
  const actualRounded = roundTo(Math.max(0, config.actualBilledDailyKwh), 2);
  const gapKwh = roundTo(actualRounded - expectedRounded, 2);
  const gapPct =
    expectedRounded > 0 ? roundTo((gapKwh / expectedRounded) * 100, 1) : null;

  let gapStatus: GeneratedCustomBuilding["gapAnalysis"]["gapStatus"] = "aligned";
  let summaryNote =
    "Actual billed daily usage closely matches your modelled building assumptions.";
  if (gapKwh > Math.max(5, expectedRounded * 0.1)) {
    gapStatus = "higher_than_expected";
    summaryNote = `Your actual bill is +${gapKwh} kWh/day HIGHER than expected for this configuration — check unattended ACs, overnight lights/heaters, or longer runtime.`;
  } else if (gapKwh < -Math.max(5, expectedRounded * 0.1)) {
    gapStatus = "lower_than_expected";
    summaryNote = `Your actual bill is ${gapKwh} kWh/day LOWER than expected — reduce assumed AC hours or occupancy to match typical usage.`;
  }

  const building: BuildingConfig = {
    id: `custom-${slug}`,
    name: cleanName,
    type: "hotel",
    location: {
      city: "User Configured",
      state: "Custom Model",
      country: "India",
      utilityNote: "Editable assumptions scaled for investigation and inspection planning.",
    },
    floors,
    roomsPerFloor,
    totalRooms,
    commonAreas,
    historicalMonths: 1,
    defaultTariffRatePerKwh: 10,
    currency: "INR",
    syntheticData: true,
    disclaimer:
      "USER-CONFIGURED MODELLED ESTIMATE — Room-level visuals are modeled from your inputs, not measured by submeters.",
  };

  return {
    building,
    rooms,
    appliances,
    occupancy: [
      {
        billLabel: config.targetBillLabel,
        startDate: "2026-08-01",
        endDate: "2026-08-30",
        billingDays: 30,
        averageOccupancyRate: occRate,
        roomOccupancy,
        syntheticData: true,
      },
    ],
    operatingSchedules: {
      datasetId: building.id,
      syntheticData: true,
      powerModelNote:
        "User-configured modelled estimate; compare expected total against actual utility bill to spot unexplained load gaps.",
      months: {
        [config.targetBillLabel]: {
          billLabel: config.targetBillLabel,
          billingDays: 30,
          expectedTotalKwh: roundTo(expectedRounded * 30, 2),
          schedules,
        },
      },
    },
    originKind: "custom_builder",
    originLabel: `User-Configured Modelled Estimate (${cleanName})`,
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

/**
 * Re-aligns an existing custom building or uploaded room CSV dataset with the
 * latest active utility bill's `actualBilledDailyKwh` and `targetBillLabel`
 * so gap analysis and schedule lookups remain synchronized after CSV/OCR uploads.
 */
export function syncCustomBuildingWithBill(
  custom: GeneratedCustomBuilding,
  actualBilledDailyKwh: number,
  targetBillLabel: string
): GeneratedCustomBuilding {
  const expectedRounded = roundTo(custom.gapAnalysis.expectedModelledDailyKwh, 2);
  const actualRounded = roundTo(Math.max(0, actualBilledDailyKwh), 2);
  const gapKwh = roundTo(actualRounded - expectedRounded, 2);
  const gapPct =
    expectedRounded > 0 ? roundTo((gapKwh / expectedRounded) * 100, 1) : null;

  const isRoomCsv = custom.originKind === "uploaded_room_csv";
  const absThreshold = isRoomCsv ? 3 : 5;
  let gapStatus: GeneratedCustomBuilding["gapAnalysis"]["gapStatus"] = "aligned";
  let summaryNote = isRoomCsv
    ? "Sum of uploaded room submeters closely matches the main utility bill daily average."
    : "Actual billed daily usage closely matches your modelled building assumptions.";

  if (gapKwh > Math.max(absThreshold, expectedRounded * 0.1)) {
    gapStatus = "higher_than_expected";
    summaryNote = isRoomCsv
      ? `Main bill is +${gapKwh} kWh/day higher than summed rooms — likely common areas (corridors, kitchen, lifts, water pumps) not included in room CSV.`
      : `Your actual bill is +${gapKwh} kWh/day HIGHER than expected for this configuration — check unattended ACs, overnight lights/heaters, or longer runtime.`;
  } else if (gapKwh < -Math.max(absThreshold, expectedRounded * 0.1)) {
    gapStatus = "lower_than_expected";
    summaryNote = isRoomCsv
      ? `Summed room CSV exceeds main bill by ${Math.abs(gapKwh)} kWh/day — verify units (kWh/day vs monthly kWh) and billing period.`
      : `Your actual bill is ${gapKwh} kWh/day LOWER than expected — reduce assumed AC hours or occupancy to match typical usage.`;
  }

  const firstMonthEntry = Object.values(custom.operatingSchedules.months)[0];
  const nextMonths =
    firstMonthEntry && !custom.operatingSchedules.months[targetBillLabel]
      ? {
          ...custom.operatingSchedules.months,
          [targetBillLabel]: {
            ...firstMonthEntry,
            billLabel: targetBillLabel,
          },
        }
      : custom.operatingSchedules.months;

  const baseOcc = custom.occupancy[0];
  const nextOccupancy =
    baseOcc && !custom.occupancy.some((o) => o.billLabel === targetBillLabel)
      ? [
          ...custom.occupancy,
          {
            ...baseOcc,
            billLabel: targetBillLabel,
          },
        ]
      : custom.occupancy;

  return {
    ...custom,
    occupancy: nextOccupancy,
    operatingSchedules: {
      ...custom.operatingSchedules,
      months: nextMonths,
    },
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
