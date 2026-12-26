import type {
  ApplianceRecord,
  BuildingConfig,
  OccupancyRecord,
  OperatingSchedulesFile,
  RoomRecord,
} from "@/types";
import type { SerializableHotelDataset } from "@/lib/calculations/client-engine";
import {
  syncCustomBuildingWithBill,
  type GeneratedCustomBuilding,
} from "@/lib/simulation/custom-building";
import type { DataSourceMode } from "@/store/investigationStore";

export type ActiveBuildingOrigin =
  | "hotel_demo"
  | "custom_builder"
  | "uploaded_room_csv";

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
 * - If a Custom Building or Room Submeter CSV is active, always returns that
 *   synchronized dataset (never GreenStay Hotel's rooms).
 * - If in `uploaded_csv` mode with NO custom building or room CSV, returns `null`
 *   so callers show Building-Level CSV Mode rather than leaking GreenStay's 40 rooms.
 * - Otherwise returns the seeded GreenStay Hotel Demo dataset.
 */
export function resolveActiveBuildingModel(params: {
  dataSourceMode: DataSourceMode;
  hotelDataset: SerializableHotelDataset;
  customBuilding: GeneratedCustomBuilding | null;
  targetBillLabel: string;
  actualBilledDailyKwh: number;
}): ActiveBuildingModel | null {
  const {
    dataSourceMode,
    hotelDataset,
    customBuilding,
    targetBillLabel,
    actualBilledDailyKwh,
  } = params;

  if (customBuilding) {
    const synced = syncCustomBuildingWithBill(
      customBuilding,
      actualBilledDailyKwh,
      targetBillLabel
    );
    return {
      origin:
        synced.originKind === "uploaded_room_csv"
          ? "uploaded_room_csv"
          : "custom_builder",
      building: synced.building,
      rooms: synced.rooms,
      appliances: synced.appliances,
      occupancy: synced.occupancy,
      operatingSchedules: synced.operatingSchedules,
      gapAnalysis: synced.gapAnalysis,
    };
  }

  if (dataSourceMode === "uploaded_csv") {
    return null;
  }

  return {
    origin: "hotel_demo",
    building: hotelDataset.building,
    rooms: hotelDataset.rooms,
    appliances: hotelDataset.appliances,
    occupancy: hotelDataset.occupancy,
    operatingSchedules: hotelDataset.operatingSchedules,
    gapAnalysis: null,
  };
}

