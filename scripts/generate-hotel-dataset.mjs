import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "data", "hotel");
fs.mkdirSync(OUT_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// 1. Building configuration (GreenStay Hotel, Mumbai)
// ---------------------------------------------------------------------------
const building = {
  id: "hotel-greenstay-mumbai",
  name: "GreenStay Hotel",
  type: "hotel",
  location: {
    city: "Mumbai",
    state: "Maharashtra",
    country: "India",
    utilityNote:
      "Demo assumes an editable ₹10/kWh flat rate. Actual Mumbai tariffs vary by DISCOM (BEST / Tata Power / Adani / MSEDCL), consumer category, slab, FAC, fixed charges, and electricity duty.",
  },
  floors: 5,
  roomsPerFloor: 8,
  totalRooms: 40,
  commonAreas: [
    {
      id: "zone-reception",
      name: "Reception & Lobby",
      floor: 1,
      areaType: "reception",
      description: "Front desk, waiting lobby, mini display fridge, and continuous reception lighting.",
    },
    {
      id: "zone-kitchen",
      name: "Commercial Kitchen",
      floor: 1,
      areaType: "kitchen",
      description: "Food prep area with two refrigeration units and task lighting.",
    },
    {
      id: "zone-corridors",
      name: "Corridors (Floors 1–5)",
      floor: 1,
      areaType: "corridors",
      description: "Shared hallway LED fixtures across all five floors.",
    },
  ],
  historicalMonths: 6,
  defaultTariffRatePerKwh: 10,
  currency: "INR",
  syntheticData: true,
  disclaimer:
    "SYNTHETIC DEMO DATA — All consumption, occupancy, hourly profiles, and appliance specifications are simulated for demonstration and testing purposes. Not actual utility meter readings.",
};

// ---------------------------------------------------------------------------
// 2. Replacement options (configurable synthetic specifications + BEE context)
// ---------------------------------------------------------------------------
const replacementOptions = [
  {
    id: "opt-ac-4star-lg",
    applianceType: "ac",
    brand: "LG",
    modelLabel: "1.5 Ton 4★ Inverter Split AC (Synthetic Spec)",
    energyRating: "4★",
    capacity: "1.5 Ton",
    avgOperatingPowerWatts: 1050,
    estimatedInvestmentInr: 36000,
    powerAssumptionNote:
      "Synthetic modeled average compressor power (1.05 kW vs 1.20 kW baseline). Brand and star rating alone do not guarantee field consumption.",
    syntheticData: true,
    beeContextNote:
      "BEE Star Labeling provides comparative test ratings; actual cooling draw depends on setpoint, ambient heat, and room insulation.",
  },
  {
    id: "opt-ac-5star-daikin",
    applianceType: "ac",
    brand: "Daikin",
    modelLabel: "1.5 Ton 5★ Inverter Split AC (Synthetic Spec)",
    energyRating: "5★",
    capacity: "1.5 Ton",
    avgOperatingPowerWatts: 900,
    estimatedInvestmentInr: 44000,
    powerAssumptionNote:
      "Synthetic modeled average compressor power (0.90 kW vs 1.20 kW baseline). Actual savings depend on operating hours and maintenance.",
    syntheticData: true,
    beeContextNote:
      "Per BEE guidance, raising AC setpoint toward 24°C reduces cooling load (~6% per 1°C as an editable modeling assumption, not a guarantee).",
  },
  {
    id: "opt-fan-bldc-atomberg",
    applianceType: "fan",
    brand: "Atomberg",
    modelLabel: "BLDC Ceiling Fan 28W (Synthetic Spec)",
    energyRating: "5★",
    capacity: "1200 mm",
    avgOperatingPowerWatts: 28,
    estimatedInvestmentInr: 3200,
    powerAssumptionNote:
      "BLDC fan modeled at 28W average vs 75W conventional induction fan at medium-high speed.",
    syntheticData: true,
    beeContextNote: "BEE Star-rated BLDC fans reduce rated power draw by >50% compared with legacy 75W units.",
  },
  {
    id: "opt-fan-efficient-50w",
    applianceType: "fan",
    brand: "Havells",
    modelLabel: "Energy-Saver Ceiling Fan 50W (Synthetic Spec)",
    energyRating: "4★",
    capacity: "1200 mm",
    avgOperatingPowerWatts: 50,
    estimatedInvestmentInr: 2200,
    powerAssumptionNote: "Modeled at 50W average operating draw vs 75W conventional fan.",
    syntheticData: true,
  },
  {
    id: "opt-led-9w-smart",
    applianceType: "led",
    brand: "Philips",
    modelLabel: "9W High-Efficacy LED + Sensor (Synthetic Spec)",
    energyRating: "5★",
    capacity: "9W",
    avgOperatingPowerWatts: 9,
    estimatedInvestmentInr: 450,
    powerAssumptionNote: "Modeled at 9W vs 12W standard LED fixture; occupancy sensors further reduce corridor runtime.",
    syntheticData: true,
  },
  {
    id: "opt-tv-5star-65w",
    applianceType: "tv",
    brand: "Samsung",
    modelLabel: "32\" Low-Power Commercial LED TV (Synthetic Spec)",
    energyRating: "5★",
    capacity: "32 inch",
    avgOperatingPowerWatts: 65,
    estimatedInvestmentInr: 14500,
    powerAssumptionNote: "Modeled at 65W average screen-on draw vs 100W legacy TV.",
    syntheticData: true,
  },
  {
    id: "opt-heater-5star-1600w",
    applianceType: "water_heater",
    brand: "AO Smith",
    modelLabel: "15L 5★ Insulated Storage Heater (Synthetic Spec)",
    energyRating: "5★",
    capacity: "15 L",
    avgOperatingPowerWatts: 1600,
    estimatedInvestmentInr: 9500,
    powerAssumptionNote: "Better tank insulation modeled as equivalent 1,600W effective draw per cycle vs 2,000W legacy unit.",
    syntheticData: true,
  },
  {
    id: "opt-fridge-5star-140w",
    applianceType: "refrigerator",
    brand: "Godrej",
    modelLabel: "Inverter Commercial Cooler (Synthetic Spec)",
    energyRating: "5★",
    capacity: "300 L",
    avgOperatingPowerWatts: 140,
    estimatedInvestmentInr: 26000,
    powerAssumptionNote: "Average duty-cycled power modeled at 140W vs 200W baseline.",
    syntheticData: true,
  },
];

// ---------------------------------------------------------------------------
// 3. Rooms (40 rooms: 5 floors × 8 rooms) & Appliances (253 total)
// ---------------------------------------------------------------------------
const rooms = [];
const appliances = [];

const acRoomSet = new Set();
const heaterRoomSet = new Set();

for (let floor = 1; floor <= 5; floor++) {
  for (let idx = 1; idx <= 8; idx++) {
    const roomNumber = `${floor}0${idx}`;
    const roomId = `room-${roomNumber}`;
    // 30 ACs: Floors 1-3 (24 rooms) + 401..406 (6 rooms)
    const hasAC = floor <= 3 || (floor === 4 && idx <= 6);
    // 20 Water heaters: Floors 1-2 (16 rooms) + 301..304 (4 rooms)
    const hasWaterHeater = floor <= 2 || (floor === 3 && idx <= 4);

    if (hasAC) acRoomSet.add(roomNumber);
    if (hasWaterHeater) heaterRoomSet.add(roomNumber);

    const roomApplianceIds = [];

    if (hasAC) {
      const id = `app-ac-${roomNumber}`;
      roomApplianceIds.push(id);
      appliances.push({
        id,
        brand: "Voltas",
        type: "ac",
        energyRating: "3★",
        capacity: "1.5 Ton",
        avgOperatingPowerWatts: 1200,
        isPowerConfigurable: true,
        powerAssumptionNote:
          "Assumed average compressor-on power 1,200W (synthetic). Effective daily energy uses active compressor hours.",
        zoneId: roomId,
        zoneType: "room",
        roomNumber,
        floor,
        active: true,
        replacementOptionIds: ["opt-ac-4star-lg", "opt-ac-5star-daikin"],
      });
    }

    // 40 Ceiling fans (1 per room)
    const fanId = `app-fan-${roomNumber}`;
    roomApplianceIds.push(fanId);
    appliances.push({
      id: fanId,
      brand: "Crompton",
      type: "fan",
      energyRating: "2★",
      capacity: "1200 mm",
      avgOperatingPowerWatts: 75,
      isPowerConfigurable: true,
      powerAssumptionNote: "Conventional induction ceiling fan assumed at 75W (synthetic).",
      zoneId: roomId,
      zoneType: "room",
      roomNumber,
      floor,
      active: true,
      replacementOptionIds: ["opt-fan-bldc-atomberg", "opt-fan-efficient-50w"],
    });

    // 80 Room LEDs (2 per room)
    for (let l = 1; l <= 2; l++) {
      const ledId = `app-led-${roomNumber}-${l}`;
      roomApplianceIds.push(ledId);
      appliances.push({
        id: ledId,
        brand: "Philips",
        type: "led",
        energyRating: "4★",
        capacity: "12W",
        avgOperatingPowerWatts: 12,
        isPowerConfigurable: true,
        powerAssumptionNote: "Standard 12W LED tube/bulb assumed at rated wattage (synthetic).",
        zoneId: roomId,
        zoneType: "room",
        roomNumber,
        floor,
        active: true,
        replacementOptionIds: ["opt-led-9w-smart"],
      });
    }

    // 40 TVs (1 per room)
    const tvId = `app-tv-${roomNumber}`;
    roomApplianceIds.push(tvId);
    appliances.push({
      id: tvId,
      brand: "Samsung",
      type: "tv",
      energyRating: "3★",
      capacity: "32 inch",
      avgOperatingPowerWatts: 100,
      isPowerConfigurable: true,
      powerAssumptionNote: "32-inch LED TV modeled at 100W average active power (synthetic).",
      zoneId: roomId,
      zoneType: "room",
      roomNumber,
      floor,
      active: true,
      replacementOptionIds: ["opt-tv-5star-65w"],
    });

    // 20 Water heaters
    if (hasWaterHeater) {
      const whId = `app-wh-${roomNumber}`;
      roomApplianceIds.push(whId);
      appliances.push({
        id: whId,
        brand: "Racold",
        type: "water_heater",
        energyRating: "3★",
        capacity: "15 L",
        avgOperatingPowerWatts: 2000,
        isPowerConfigurable: true,
        powerAssumptionNote: "15L storage geyser modeled at 2,000W heating element draw (synthetic).",
        zoneId: roomId,
        zoneType: "room",
        roomNumber,
        floor,
        active: true,
        replacementOptionIds: ["opt-heater-5star-1600w"],
      });
    }

    rooms.push({
      id: roomId,
      roomNumber,
      floor,
      zoneType: "guest_room",
      category: hasAC ? "ac_deluxe" : "standard_non_ac",
      hasAC,
      hasWaterHeater,
      applianceIds: roomApplianceIds,
    });
  }
}

// Common area LEDs (40 total -> 120 LEDs overall)
// Corridors: 25 (5 per floor), Kitchen: 8, Reception: 7
for (let floor = 1; floor <= 5; floor++) {
  for (let i = 1; i <= 5; i++) {
    appliances.push({
      id: `app-led-cor-f${floor}-${i}`,
      brand: "Philips",
      type: "led",
      energyRating: "4★",
      capacity: "12W",
      avgOperatingPowerWatts: 12,
      isPowerConfigurable: true,
      powerAssumptionNote: "Corridor 12W LED fixture (synthetic).",
      zoneId: "zone-corridors",
      zoneType: "common_area",
      floor,
      active: true,
      replacementOptionIds: ["opt-led-9w-smart"],
    });
  }
}
for (let i = 1; i <= 8; i++) {
  appliances.push({
    id: `app-led-kit-${i}`,
    brand: "Philips",
    type: "led",
    energyRating: "4★",
    capacity: "12W",
    avgOperatingPowerWatts: 12,
    isPowerConfigurable: true,
    powerAssumptionNote: "Kitchen 12W LED fixture (synthetic).",
    zoneId: "zone-kitchen",
    zoneType: "common_area",
    floor: 1,
    active: true,
    replacementOptionIds: ["opt-led-9w-smart"],
  });
}
for (let i = 1; i <= 7; i++) {
  appliances.push({
    id: `app-led-rec-${i}`,
    brand: "Philips",
    type: "led",
    energyRating: "4★",
    capacity: "12W",
    avgOperatingPowerWatts: 12,
    isPowerConfigurable: true,
    powerAssumptionNote: "Reception & lobby 12W LED fixture (synthetic).",
    zoneId: "zone-reception",
    zoneType: "common_area",
    floor: 1,
    active: true,
    replacementOptionIds: ["opt-led-9w-smart"],
  });
}

// 3 Refrigerators (2 Kitchen, 1 Reception) — configurable avg power (200W each)
[
  { id: "app-fridge-kit-1", brand: "Whirlpool", zoneId: "zone-kitchen", capacity: "340 L" },
  { id: "app-fridge-kit-2", brand: "Whirlpool", zoneId: "zone-kitchen", capacity: "340 L" },
  { id: "app-fridge-rec-1", brand: "Whirlpool", zoneId: "zone-reception", capacity: "190 L" },
].forEach((f) => {
  appliances.push({
    id: f.id,
    brand: f.brand,
    type: "refrigerator",
    energyRating: "3★",
    capacity: f.capacity,
    avgOperatingPowerWatts: 200,
    isPowerConfigurable: true,
    powerAssumptionNote:
      "Configurable duty-cycled average power assumed at 200W continuous equivalent (synthetic).",
    zoneId: f.zoneId,
    zoneType: "common_area",
    floor: 1,
    active: true,
    replacementOptionIds: ["opt-fridge-5star-140w"],
  });
});

// Sanity check exact inventory counts from PLAN.md Section 7.3
const countsByType = appliances.reduce((acc, a) => {
  acc[a.type] = (acc[a.type] || 0) + 1;
  return acc;
}, {});
assert.equal(rooms.length, 40);
assert.equal(countsByType.ac, 30);
assert.equal(countsByType.fan, 40);
assert.equal(countsByType.led, 120);
assert.equal(countsByType.tv, 40);
assert.equal(countsByType.water_heater, 20);
assert.equal(countsByType.refrigerator, 3);
assert.equal(new Set(appliances.map((a) => a.id)).size, 253);

// ---------------------------------------------------------------------------
// 4. Bills (6 months — exact PLAN.md Section 7.1 figures, non-overlapping)
// ---------------------------------------------------------------------------
const billSpecs = [
  { id: "bill-2026-03", billLabel: "March 2026", startDate: "2026-03-01", endDate: "2026-03-31", billingDays: 31, totalKwh: 2945, totalBillInr: 29450, acDailyKwh: 26.5, fanDailyKwh: 22.5, ledDailyKwh: 7.2, tvDailyKwh: 8.4, whDailyKwh: 16.0, fridgeDailyKwh: 14.4, overnightShare: 0.140, avgOccupancy: 0.70 },
  { id: "bill-2026-04", billLabel: "April 2026", startDate: "2026-04-01", endDate: "2026-04-30", billingDays: 30, totalKwh: 2940, totalBillInr: 29400, acDailyKwh: 28.6, fanDailyKwh: 23.4, ledDailyKwh: 7.2, tvDailyKwh: 8.4, whDailyKwh: 16.0, fridgeDailyKwh: 14.4, overnightShare: 0.142, avgOccupancy: 0.72 },
  { id: "bill-2026-05", billLabel: "May 2026", startDate: "2026-05-01", endDate: "2026-05-31", billingDays: 31, totalKwh: 3100, totalBillInr: 31000, acDailyKwh: 30.0, fanDailyKwh: 24.0, ledDailyKwh: 7.2, tvDailyKwh: 8.4, whDailyKwh: 16.0, fridgeDailyKwh: 14.4, overnightShare: 0.145, avgOccupancy: 0.75 },
  { id: "bill-2026-06", billLabel: "June 2026", startDate: "2026-06-01", endDate: "2026-06-30", billingDays: 30, totalKwh: 2970, totalBillInr: 29700, acDailyKwh: 29.0, fanDailyKwh: 24.0, ledDailyKwh: 7.2, tvDailyKwh: 8.4, whDailyKwh: 16.0, fridgeDailyKwh: 14.4, overnightShare: 0.140, avgOccupancy: 0.68 },
  { id: "bill-2026-07", billLabel: "July 2026", startDate: "2026-07-01", endDate: "2026-07-30", billingDays: 30, totalKwh: 3000, totalBillInr: 30000, acDailyKwh: 30.0, fanDailyKwh: 24.0, ledDailyKwh: 7.2, tvDailyKwh: 8.4, whDailyKwh: 16.0, fridgeDailyKwh: 14.4, overnightShare: 0.140, avgOccupancy: 0.70 },
  // August anomaly: 36 days (+6 days), 4,200 kWh (+16.67% daily), ₹42,000 (+₹12,000 total)
  // Exact daily sum: 42.6 + (24 + 60/36) + 8.6 + 8.4 + 17.0 + 14.4 = 116.666666... * 36 = 4,200 kWh
  { id: "bill-2026-08", billLabel: "August 2026", startDate: "2026-07-31", endDate: "2026-09-04", billingDays: 36, totalKwh: 4200, totalBillInr: 42000, acDailyKwh: 42.6, fanDailyKwh: 24 + 60 / 36, ledDailyKwh: 8.6, tvDailyKwh: 8.4, whDailyKwh: 17.0, fridgeDailyKwh: 14.4, overnightShare: 0.215, avgOccupancy: 0.65 },
];

function inclusiveDaysBetween(startIso, endIso) {
  const s = new Date(`${startIso}T00:00:00Z`);
  const e = new Date(`${endIso}T00:00:00Z`);
  return Math.round((e - s) / 86400000) + 1;
}

function addDays(iso, delta) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

for (let i = 0; i < billSpecs.length; i++) {
  const b = billSpecs[i];
  assert.equal(inclusiveDaysBetween(b.startDate, b.endDate), b.billingDays, `Bad days for ${b.billLabel}`);
  if (i > 0) {
    assert.equal(b.startDate, addDays(billSpecs[i - 1].endDate, 1), `Gap or overlap before ${b.billLabel}`);
  }
  const sumDaily =
    b.acDailyKwh + b.fanDailyKwh + b.ledDailyKwh + b.tvDailyKwh + b.whDailyKwh + b.fridgeDailyKwh;
  assert.ok(
    Math.abs(sumDaily * b.billingDays - b.totalKwh) < 1e-6,
    `Daily energy budget mismatch for ${b.billLabel}: ${sumDaily * b.billingDays} vs ${b.totalKwh}`
  );
}

const billsCsvLines = [
  "id,bill_label,start_date,end_date,billing_days,total_kwh,total_bill_inr,tariff_rate_per_kwh,tariff_category,synthetic_data",
  ...billSpecs.map((b) =>
    [
      b.id,
      b.billLabel,
      b.startDate,
      b.endDate,
      b.billingDays,
      b.totalKwh,
      b.totalBillInr,
      10,
      "Commercial LT (Editable Demo Rate)",
      "true",
    ].join(",")
  ),
];

// ---------------------------------------------------------------------------
// 5. Occupancy records (seeded unoccupied rooms running ACs in August)
// ---------------------------------------------------------------------------
const unoccupiedAnomalyRooms = {
  "204": { acDailyHours: 3.5, wallClockOnHours: 10.0, dutyCycle: 0.35, note: "Unoccupied during August audit window; AC left running ~10h wall-clock (3.5 effective compressor hrs/day)." },
  "207": { acDailyHours: 2.5, wallClockOnHours: 7.0, dutyCycle: 0.357, note: "Unoccupied; AC left on post-checkout housekeeping cycle." },
  "302": { acDailyHours: 2.5, wallClockOnHours: 7.0, dutyCycle: 0.357, note: "Unoccupied; AC active in evening/overnight hours." },
  "305": { acDailyHours: 2.0, wallClockOnHours: 5.5, dutyCycle: 0.364, note: "Unoccupied; AC left on standby cooling." },
};
// Check exact AC waste from 4 unoccupied rooms: (3.5 + 2.5 + 2.5 + 2.0) * 1.2 kW = 12.60 kWh/day!
assert.ok(Math.abs((3.5 + 2.5 + 2.5 + 2.0) * 1.2 - 12.6) < 1e-9);

const occupancyRecords = billSpecs.map((b, monthIdx) => {
  const roomOccupancy = {};
  rooms.forEach((r, rIdx) => {
    const isAnomalyRoom = b.billLabel === "August 2026" && Boolean(unoccupiedAnomalyRooms[r.roomNumber]);
    // Deterministic realistic occupancy pattern (~65-75% occupied)
    const occupied = isAnomalyRoom
      ? false
      : (rIdx + monthIdx * 3) % 10 < Math.round(b.avgOccupancy * 10);
    const occupiedDays = isAnomalyRoom
      ? 0
      : occupied
        ? Math.max(12, Math.round(b.billingDays * (0.78 + ((rIdx % 5) * 0.04))))
        : 0;
    roomOccupancy[r.roomNumber] = {
      occupied,
      occupiedDays: Math.min(occupiedDays, b.billingDays),
      ...(isAnomalyRoom ? { notes: "Unoccupied during August investigation period (synthetic activity record)." } : {}),
    };
  });

  return {
    billLabel: b.billLabel,
    startDate: b.startDate,
    endDate: b.endDate,
    billingDays: b.billingDays,
    averageOccupancyRate: b.avgOccupancy,
    roomOccupancy,
    syntheticData: true,
  };
});

// ---------------------------------------------------------------------------
// 6. Operating schedules — EXACT reconciliation per month
// ---------------------------------------------------------------------------
const acAppliances = appliances.filter((a) => a.type === "ac");
const fanAppliances = appliances.filter((a) => a.type === "fan");
const ledAppliances = appliances.filter((a) => a.type === "led");
const tvAppliances = appliances.filter((a) => a.type === "tv");
const whAppliances = appliances.filter((a) => a.type === "water_heater");
const fridgeAppliances = appliances.filter((a) => a.type === "refrigerator");

const operatingSchedules = {
  datasetId: "hotel-greenstay-mumbai",
  syntheticData: true,
  powerModelNote:
    "For every appliance, dailyKwh = (avgOperatingPowerWatts * dailyOperatingHours) / 1000. For ACs, dailyOperatingHours represents effective compressor-run hours, paired with wallClockOnHours and compressorDutyCycle for transparency.",
  months: {},
};

for (let monthIdx = 0; monthIdx < billSpecs.length; monthIdx++) {
  const b = billSpecs[monthIdx];
  const occ = occupancyRecords[monthIdx];
  const schedules = [];
  const isAugust = b.billLabel === "August 2026";

  // ACs (30 units × 1200W)
  // Only OCCUPIED AC rooms run baseline cooling; unoccupied rooms have 0 AC hours
  // EXCEPT the 4 seeded August anomaly rooms (204, 207, 302, 305).
  const anomalyTotalKwh = isAugust ? 12.6 : 0;
  const normalAcDailyKwh = b.acDailyKwh - anomalyTotalKwh; // 30.00 in July & August baseline!
  const occupiedNormalAcRooms = acAppliances.filter(
    (a) =>
      !(isAugust && unoccupiedAnomalyRooms[a.roomNumber]) &&
      occ.roomOccupancy[a.roomNumber]?.occupied
  );
  assert.ok(occupiedNormalAcRooms.length > 0, `No occupied AC rooms in ${b.billLabel}`);
  const perNormalAcHours = normalAcDailyKwh / 1.2 / occupiedNormalAcRooms.length;

  for (const a of acAppliances) {
    const anom = isAugust ? unoccupiedAnomalyRooms[a.roomNumber] : null;
    const isOccupied = occ.roomOccupancy[a.roomNumber]?.occupied;
    if (anom) {
      schedules.push({
        applianceId: a.id,
        dailyOperatingHours: anom.acDailyHours,
        wallClockOnHours: anom.wallClockOnHours,
        compressorDutyCycle: anom.dutyCycle,
        overnightShare: 0.55,
        scheduleNote: anom.note,
      });
    } else if (isOccupied) {
      schedules.push({
        applianceId: a.id,
        dailyOperatingHours: Number(perNormalAcHours.toFixed(6)),
        wallClockOnHours: Number((perNormalAcHours / 0.35).toFixed(2)),
        compressorDutyCycle: 0.35,
        overnightShare: isAugust ? 0.12 : 0.08,
      });
    } else {
      schedules.push({
        applianceId: a.id,
        dailyOperatingHours: 0,
        wallClockOnHours: 0,
        compressorDutyCycle: 0,
        overnightShare: 0,
        scheduleNote: "Unoccupied room — AC switched off.",
      });
    }
  }

  // Ceiling fans (40 units × 75W)
  const perFanHours = b.fanDailyKwh / (40 * 0.075);
  for (const a of fanAppliances) {
    schedules.push({
      applianceId: a.id,
      dailyOperatingHours: Number(perFanHours.toFixed(6)),
      overnightShare: isAugust ? 0.30 : 0.20,
      ...(isAugust ? { scheduleNote: "Extended overnight operation across corridors/rooms (+60 kWh over 36 days)." } : {}),
    });
  }

  // LED lights (120 units × 12W)
  // In August, keep 80 room LEDs at baseline 5.0h and put the +1.4 kWh/day onto 40 common-area LEDs!
  for (const a of ledAppliances) {
    if (isAugust && a.zoneType === "common_area") {
      // baseline 40 * 0.012 * 5.0 = 2.4 kWh/d; +1.4 kWh/d => 3.8 kWh/d => 3.8 / (40 * 0.012) = 7.916667 hrs
      schedules.push({
        applianceId: a.id,
        dailyOperatingHours: Number((3.8 / (40 * 0.012)).toFixed(6)),
        overnightShare: 0.45,
        scheduleNote: "Common-area corridor/reception/kitchen LEDs left on extended overnight hours (+50.4 kWh over 36 days).",
      });
    } else {
      schedules.push({
        applianceId: a.id,
        dailyOperatingHours: 5.0,
        overnightShare: a.zoneType === "common_area" ? 0.35 : 0.05,
      });
    }
  }

  // TVs (40 units × 100W)
  const perTvHours = b.tvDailyKwh / (40 * 0.1);
  for (const a of tvAppliances) {
    schedules.push({
      applianceId: a.id,
      dailyOperatingHours: Number(perTvHours.toFixed(6)),
      overnightShare: 0.02,
    });
  }

  // Water heaters (20 units × 2000W)
  const perWhHours = b.whDailyKwh / (20 * 2.0);
  for (const a of whAppliances) {
    schedules.push({
      applianceId: a.id,
      dailyOperatingHours: Number(perWhHours.toFixed(6)),
      overnightShare: isAugust ? 0.10 : 0.0,
      ...(isAugust ? { scheduleNote: "Minor standby/reheat extension (+36 kWh over 36 days)." } : {}),
    });
  }

  // Refrigerators (3 units × 200W × 24h = 14.4 kWh/day)
  for (const a of fridgeAppliances) {
    schedules.push({
      applianceId: a.id,
      dailyOperatingHours: 24.0,
      overnightShare: 0.25,
    });
  }

  // Verify & eliminate tiny rounding residual so schedule sum equals expectedTotalKwh with 0.0000 drift
  const appMap = new Map(appliances.map((a) => [a.id, a]));
  const rawTotal = schedules.reduce((sum, s) => {
    const app = appMap.get(s.applianceId);
    return sum + ((app.avgOperatingPowerWatts * s.dailyOperatingHours) / 1000) * b.billingDays;
  }, 0);
  const residualKwh = b.totalKwh - rawTotal;
  const adjustTarget = schedules.find((s) => s.applianceId.startsWith("app-ac-") && s.dailyOperatingHours > 0);
  if (adjustTarget && Math.abs(residualKwh) > 0) {
    const targetApp = appMap.get(adjustTarget.applianceId);
    const deltaHours = (residualKwh * 1000) / (targetApp.avgOperatingPowerWatts * b.billingDays);
    adjustTarget.dailyOperatingHours = Number((adjustTarget.dailyOperatingHours + deltaHours).toFixed(8));
  }

  const computedTotal = schedules.reduce((sum, s) => {
    const app = appMap.get(s.applianceId);
    return sum + ((app.avgOperatingPowerWatts * s.dailyOperatingHours) / 1000) * b.billingDays;
  }, 0);
  assert.ok(
    Math.abs(computedTotal - b.totalKwh) < 0.0005,
    `Schedule reconciliation failed for ${b.billLabel}: ${computedTotal} vs ${b.totalKwh}`
  );

  operatingSchedules.months[b.billLabel] = {
    billLabel: b.billLabel,
    billingDays: b.billingDays,
    expectedTotalKwh: b.totalKwh,
    schedules,
  };
}

// ---------------------------------------------------------------------------
// 7. Hourly consumption CSV (all 188 days × 24 hours = 4,512 rows, exact sum)
// ---------------------------------------------------------------------------
// Normalized 24-hour shape weights for baseline months (overnight 00..05 sums to 0.14)
const BASE_OVERNIGHT_WEIGHTS = [0.025, 0.023, 0.022, 0.022, 0.023, 0.025]; // sum = 0.140
const BASE_DAY_WEIGHTS = [
  0.032, 0.044, 0.048, 0.042, 0.038, 0.038, // 06..11 (sum = 0.242)
  0.040, 0.042, 0.044, 0.048, 0.054, 0.062, // 12..17 (sum = 0.296)
  0.068, 0.070, 0.064, 0.052, 0.038, 0.030, // 18..23 (sum = 0.322)
]; // total 06..23 = 0.860, grand total = 1.000

function buildHourlyWeights(overnightShare) {
  const overnightBaseSum = BASE_OVERNIGHT_WEIGHTS.reduce((a, b) => a + b, 0);
  const dayBaseSum = BASE_DAY_WEIGHTS.reduce((a, b) => a + b, 0);
  const w = [
    ...BASE_OVERNIGHT_WEIGHTS.map((x) => (x / overnightBaseSum) * overnightShare),
    ...BASE_DAY_WEIGHTS.map((x) => (x / dayBaseSum) * (1 - overnightShare)),
  ];
  return w;
}

const hourlyRows = ["bill_label,date,hour,kwh,is_overnight,synthetic_data"];

for (const b of billSpecs) {
  const dailyTarget = b.totalKwh / b.billingDays;
  const weights = buildHourlyWeights(b.overnightShare);
  let monthRunningSum = 0;
  const monthRows = [];

  for (let d = 0; d < b.billingDays; d++) {
    const date = addDays(b.startDate, d);
    // Tiny deterministic day-to-day jitter that cancels cleanly in peak hour at end of month
    const dayFactor = 1 + 0.025 * Math.sin(((d + 1) / b.billingDays) * Math.PI * 2);
    for (let h = 0; h < 24; h++) {
      const val = Number((dailyTarget * weights[h] * dayFactor).toFixed(4));
      monthRunningSum += val;
      monthRows.push({ billLabel: b.billLabel, date, hour: h, kwh: val, isOvernight: h < 6 });
    }
  }

  // Exact balance adjustment on the last peak hour (hour 19 of last day)
  const diff = Number((b.totalKwh - monthRunningSum).toFixed(4));
  const peakIdx = monthRows.length - 5; // hour 19 of last day
  monthRows[peakIdx].kwh = Number((monthRows[peakIdx].kwh + diff).toFixed(4));

  const verifiedSum = monthRows.reduce((s, r) => s + r.kwh, 0);
  assert.ok(
    Math.abs(verifiedSum - b.totalKwh) < 0.001,
    `Hourly reconciliation failed for ${b.billLabel}: ${verifiedSum} vs ${b.totalKwh}`
  );

  for (const r of monthRows) {
    hourlyRows.push(`${r.billLabel},${r.date},${r.hour},${r.kwh.toFixed(4)},${r.isOvernight},true`);
  }
}

// ---------------------------------------------------------------------------
// 8. Write all 8 dataset files
// ---------------------------------------------------------------------------
fs.writeFileSync(path.join(OUT_DIR, "building.json"), JSON.stringify(building, null, 2) + "\n");
fs.writeFileSync(path.join(OUT_DIR, "rooms.json"), JSON.stringify(rooms, null, 2) + "\n");
fs.writeFileSync(path.join(OUT_DIR, "appliances.json"), JSON.stringify(appliances, null, 2) + "\n");
fs.writeFileSync(path.join(OUT_DIR, "occupancy.json"), JSON.stringify(occupancyRecords, null, 2) + "\n");
fs.writeFileSync(path.join(OUT_DIR, "operating-schedules.json"), JSON.stringify(operatingSchedules, null, 2) + "\n");
fs.writeFileSync(path.join(OUT_DIR, "replacement-options.json"), JSON.stringify(replacementOptions, null, 2) + "\n");
fs.writeFileSync(path.join(OUT_DIR, "bills.csv"), billsCsvLines.join("\n") + "\n");
fs.writeFileSync(path.join(OUT_DIR, "hourly-consumption.csv"), hourlyRows.join("\n") + "\n");

console.log("Generated hotel dataset successfully:");
console.log(`- Rooms: ${rooms.length}`);
console.log(`- Appliances: ${appliances.length} (${JSON.stringify(countsByType)})`);
console.log(`- Bills: ${billSpecs.length} months`);
console.log(`- Hourly rows: ${hourlyRows.length - 1}`);
console.log(`- Replacement options: ${replacementOptions.length}`);
