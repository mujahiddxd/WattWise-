import { describe, expect, it } from "vitest";
import { runHotelInvestigationEngine } from "@/lib/calculations";
import {
  SAMPLE_ROOM_CSV_TEMPLATE,
  buildDatasetFromRoomCsv,
  parseAndValidateRoomCsv,
} from "@/lib/csv/rooms-csv";
import { computeHotelSimulation } from "@/lib/simulation/hotel-sim";

describe("Optional Room-Level Submeter CSV Upload", () => {
  const { dataset } = runHotelInvestigationEngine();

  it("parses the sample room CSV and flags rooms 103 & 202 as unoccupied AC anomalies", () => {
    const parsed = parseAndValidateRoomCsv(SAMPLE_ROOM_CSV_TEMPLATE);
    expect(parsed.valid).toBe(true);
    expect(parsed.records).toHaveLength(8);

    const built = buildDatasetFromRoomCsv({
      records: parsed.records,
      fileName: "sample-rooms.csv",
      targetBillLabel: "August 2026",
      actualBilledDailyKwh: 42,
      replacementOptions: dataset.replacementOptions,
    });

    expect(built.originKind).toBe("uploaded_room_csv");
    expect(built.rooms).toHaveLength(8);

    const sim = computeHotelSimulation({
      rooms: built.rooms,
      appliances: built.appliances,
      occupancy: built.occupancy,
      operatingSchedules: built.operatingSchedules,
      replacementOptions: dataset.replacementOptions,
      targetBillLabel: "August 2026",
      roomOverrides: {},
    });

    const flagged = sim.roomSummaries
      .filter((r) => r.status === "anomaly")
      .map((r) => r.room.roomNumber)
      .sort();
    expect(flagged).toEqual(["103", "202"]);
  });

  it("supports header aliases and vacant/empty occupancy labels", () => {
    const csv = [
      "room,status,ac_hrs,kwh",
      "101,occupied,3,4.2",
      "204,vacant,6,7.5",
    ].join("\n");
    const parsed = parseAndValidateRoomCsv(csv);
    expect(parsed.valid).toBe(true);
    expect(parsed.mappedColumns).toMatchObject({
      room_number: "room",
      occupied: "status",
      ac_hours: "ac_hrs",
      measured_kwh: "kwh",
    });
    expect(parsed.records[1].floor).toBe(2);
    expect(parsed.records[1].occupied).toBe(false);
    expect(parsed.records[1].acHours).toBe(6);
  });

  it("rejects duplicate room numbers and invalid occupancy values", () => {
    const csv = [
      "room_number,occupied,ac_hours",
      "101,maybe,2",
      "102,true,2",
      "102,false,4",
    ].join("\n");
    const parsed = parseAndValidateRoomCsv(csv);
    expect(parsed.valid).toBe(false);
    expect(parsed.issues.length).toBeGreaterThan(0);
    expect(parsed.duplicates.length).toBeGreaterThan(0);
  });
});
