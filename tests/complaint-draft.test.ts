import { describe, expect, it } from "vitest";
import { runHotelInvestigationEngine } from "@/lib/calculations";
import {
  INDIA_DISCOMS,
  NATIONAL_HELPLINE,
  buildComplaintDraft,
} from "@/lib/report/build-complaint-draft";

describe("Report / Send Finding draft generator", () => {
  const { dataset, normalizedBills, attribution, anomalies } = runHotelInvestigationEngine();
  const prevBill = normalizedBills[normalizedBills.length - 2];
  const currBill = normalizedBills[normalizedBills.length - 1];

  it("generates a DISCOM billing clarification draft with live attribution and consumer/meter IDs", () => {
    const draft = buildComplaintDraft({
      recipient: "discom",
      discomId: "adani-mumbai",
      buildingName: dataset.building.name,
      currentBill: currBill,
      previousBill: prevBill,
      attribution,
      anomalies,
      dataSourceMode: "hotel_demo",
    });

    expect(draft.portalUrl).toBe("https://www.adanielectricity.com/help-and-support");
    expect(draft.body).toContain("GS-MUM-1042");
    expect(draft.body).toContain("MTR-88412");
    expect(draft.body).toContain("₹12,000");
    expect(draft.body).toContain("₹6,000");
    expect(draft.body).toContain("SYNTHETIC DEMO DATA");
    expect(draft.body).not.toContain("broken compressor");
  });

  it("generates an internal maintenance checklist citing flagged rooms without external portal submission", () => {
    const draft = buildComplaintDraft({
      recipient: "maintenance",
      discomId: "adani-mumbai",
      buildingName: dataset.building.name,
      currentBill: currBill,
      previousBill: prevBill,
      attribution,
      anomalies,
      dataSourceMode: "hotel_demo",
    });

    expect(draft.portalUrl).toBe("");
    expect(draft.body).toContain("204, 207, 302, 305");
    expect(draft.body).toContain("00:00–05:00");
    expect(draft.body).toContain("do NOT confirm a broken appliance");
  });

  it("generates Hindi maintenance checklist preserving exact room numbers and rupee values", () => {
    const draftHi = buildComplaintDraft({
      recipient: "maintenance",
      discomId: "adani-mumbai",
      buildingName: dataset.building.name,
      currentBill: currBill,
      previousBill: prevBill,
      attribution,
      anomalies,
      dataSourceMode: "hotel_demo",
      lang: "hi",
    });

    expect(draftHi.body).toContain("आंतरिक निरीक्षण चेकलिस्ट");
    expect(draftHi.body).toContain("204, 207, 302, 305");
    expect(draftHi.body).toContain("00:00–05:00");
    expect(draftHi.body).toContain("₹12,000");
    expect(draftHi.body).toContain("₹6,000");
  });

  it("generates a CGRF / National Consumer Helpline escalation draft with ticket number and verified URL", () => {
    const draft = buildComplaintDraft({
      recipient: "cgrf_nch",
      discomId: "msedcl",
      buildingName: "My Hostel",
      consumerNumber: "987654321",
      priorTicketNumber: "SR-102938",
      currentBill: { ...currBill, consumerNumber: undefined, meterId: undefined },
      previousBill: prevBill,
      attribution,
      anomalies: [],
      dataSourceMode: "uploaded_csv",
    });

    expect(draft.portalUrl).toBe(NATIONAL_HELPLINE.portalUrl);
    expect(draft.body).toContain("987654321");
    expect(draft.body).toContain("SR-102938");
    expect(draft.body).not.toContain("SYNTHETIC DEMO DATA");
    expect(INDIA_DISCOMS.some((d) => d.id === "msedcl")).toBe(true);
  });
});
