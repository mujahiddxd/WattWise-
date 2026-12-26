export type BuildingType = "hotel";

export interface CommonAreaZone {
  id: string;
  name: string;
  floor: number;
  areaType: "reception" | "kitchen" | "corridors";
  description: string;
}

export interface BuildingConfig {
  id: string;
  name: string;
  type: BuildingType;
  location: {
    city: string;
    state: string;
    country: string;
    utilityNote: string;
  };
  floors: number;
  roomsPerFloor: number;
  totalRooms: number;
  commonAreas: CommonAreaZone[];
  historicalMonths: number;
  defaultTariffRatePerKwh: number;
  currency: "INR";
  syntheticData: true;
  disclaimer: string;
}

export interface RoomRecord {
  id: string;
  roomNumber: string;
  floor: number;
  zoneType: "guest_room";
  category: "ac_deluxe" | "standard_non_ac";
  hasAC: boolean;
  hasWaterHeater: boolean;
  applianceIds: string[];
}

export interface OccupancyRecord {
  billLabel: string;
  startDate: string;
  endDate: string;
  billingDays: number;
  averageOccupancyRate: number;
  roomOccupancy: Record<
    string,
    {
      occupied: boolean;
      occupiedDays: number;
      notes?: string;
    }
  >;
  syntheticData: true;
}
