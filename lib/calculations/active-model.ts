import type {
  ApplianceRecord,
  BuildingConfig,
  OccupancyRecord,
  OperatingSchedulesFile,
  RoomRecord,
} from "@/types";
import type { SerializableHotelDataset } from "@/lib/calculations/client-engine";
import {
  mergeCustomDevicesIntoModel,
  type CustomDeviceEntry,
} from "@/lib/calculations/brand-catalog";
import {
  syncCustomBuildingWithBill,
  type GeneratedCustomBuilding,
} from "@/lib/simulation/custom-building";
import type { DataSourceMode } from "@/store/investigationStore";

export type ActiveBuildingOrigin =
  | "hotel_demo"
  | "custom_builder"
  | "uploaded_room_csv"
  | "custom_devices_only";

export interface ActiveBuildingModel {
  origin: ActiveBuildingOrigin;
  building: BuildingConfig;
  rooms: RoomRecord[];
  appliances: ApplianceRecord[];
  occupancy: OccupancyRecord[];
  operatingSchedules: OperatingSchedulesFile;
  gapAnalysis: GeneratedCustomBuilding["gapAnalysis"] | null;
}

/**
 * Resolves the active building/appliance dataset for Investigation, Savings Lab,
 * and Audit Report.
 *
 * - If a Custom Building or Room Submeter CSV is active, returns that
 *   synchronized dataset (with any user-added customDevices merged in).
 * - If in `uploaded_csv` mode with customDevices added, returns a clean model
 *   containing only those user-added devices (never GreenStay Hotel's rooms).
 * - If in `uploaded_csv` mode with NO custom building/room CSV/custom devices,
 *   returns `null` so callers show Building-Level CSV Mode.
 * - Otherwise returns the seeded GreenStay Hotel Demo dataset (with customDevices merged).
 */
export function resolveActiveBuildingModel(params: {
  dataSourceMode: DataSourceMode;
  hotelDataset: SerializableHotelDataset;
  customBuilding: GeneratedCustomBuilding | null;
  customDevices?: CustomDeviceEntry[];
  targetBillLabel: string;
  actualBilledDailyKwh: number;
}): ActiveBuildingModel | null {
  const {
    dataSourceMode,
    hotelDataset,
    customBuilding,
    customDevices = [],
    targetBillLabel,
    actualBilledDailyKwh,
  } = params;

  if (customBuilding) {
    const synced = syncCustomBuildingWithBill(
      customBuilding,
      actualBilledDailyKwh,
      targetBillLabel
    );
    const merged = mergeCustomDevicesIntoModel({
      rooms: synced.rooms,
      appliances: synced.appliances,
      operatingSchedules: synced.operatingSchedules,
      customDevices,
      targetBillLabel,
    });
    return {
      origin:
        synced.originKind === "uploaded_room_csv"
          ? "uploaded_room_csv"
          : "custom_builder",
      building: synced.building,
      rooms: merged.rooms,
      appliances: merged.appliances,
      occupancy: synced.occupancy,
      operatingSchedules: merged.operatingSchedules,
      gapAnalysis: synced.gapAnalysis,
    };
  }

  if (dataSourceMode === "uploaded_csv") {
    if (customDevices.length === 0) {
      return null;
    }
    const emptySchedules: OperatingSchedulesFile = {
      datasetId: "custom-devices-only",
      syntheticData: true,
      powerModelNote:
        "User-added custom devices only (rated manufacturer/BEE specs and user estimates).",
      months: {},
    };
    const merged = mergeCustomDevicesIntoModel({
      rooms: [],
      appliances: [],
      operatingSchedules: emptySchedules,
      customDevices,
      targetBillLabel,
    });
    return {
      origin: "custom_devices_only",
      building: {
        id: "custom-devices-only",
        name: "Custom Device Inventory",
        type: "hotel",
        location: {
          city: "User Configured",
          state: "Custom Devices",
          country: "India",
          utilityNote: "Built from user-added brand devices.",
        },
        floors: 1,
        roomsPerFloor: 1,
        totalRooms: 0,
        commonAreas: [],
        historicalMonths: 1,
        defaultTariffRatePerKwh: 10,
        currency: "INR",
        syntheticData: true,
        disclaimer:
          "USER-ADDED DEVICE INVENTORY — Uses rated/editable wattage specs and user-reported daily hours.",
      },
      rooms: [],
      appliances: merged.appliances,
      occupancy: [
        {
          billLabel: targetBillLabel,
          startDate: "2026-08-01",
          endDate: "2026-08-30",
          billingDays: 30,
          averageOccupancyRate: 1,
          roomOccupancy: {},
          syntheticData: true,
        },
      ],
      operatingSchedules: merged.operatingSchedules,
      gapAnalysis: null,
    };
  }

  const merged = mergeCustomDevicesIntoModel({
    rooms: hotelDataset.rooms,
    appliances: hotelDataset.appliances,
    operatingSchedules: hotelDataset.operatingSchedules,
    customDevices,
    targetBillLabel,
  });

  return {
    origin: "hotel_demo",
    building: hotelDataset.building,
    rooms: merged.rooms,
    appliances: merged.appliances,
    occupancy: hotelDataset.occupancy,
    operatingSchedules: merged.operatingSchedules,
    gapAnalysis: null,
  };
}
