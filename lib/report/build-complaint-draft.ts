import discomData from "@/data/utilities/india-discoms.json";
import { formatInr, formatSignedPct } from "@/lib/calculations/format";
import type { SummaryLang } from "@/lib/i18n/summary-strings";
import type { AttributionResult, DetectedAnomaly, NormalizedBillRecord } from "@/types";

export type ComplaintRecipient = "discom" | "maintenance" | "cgrf_nch";

export interface DiscomInfo {
  id: string;
  name: string;
  region: string;
  portalUrl: string;
  helpline: string;
  email: string;
  whatsapp?: string;
}

export const INDIA_DISCOMS: DiscomInfo[] = discomData.discoms;
export const NATIONAL_HELPLINE = discomData.nationalHelpline;
export const STATE_REGULATOR = discomData.stateRegulator;

export interface BuildComplaintDraftInput {
  recipient: ComplaintRecipient;
  discomId: string;
  buildingName: string;
  consumerNumber?: string;
  meterId?: string;
  priorTicketNumber?: string;
  senderName?: string;
  currentBill: NormalizedBillRecord;
  previousBill?: NormalizedBillRecord;
  attribution: AttributionResult | null;
  anomalies: DetectedAnomaly[];
  dataSourceMode: "hotel_demo" | "uploaded_csv";
  lang?: SummaryLang;
}

export interface GeneratedComplaintDraft {
  recipient: ComplaintRecipient;
  subject: string;
  body: string;
  targetEmail: string;
  portalUrl: string;
  portalLabel: string;
  helpline: string;
}

export function buildComplaintDraft(input: BuildComplaintDraftInput): GeneratedComplaintDraft {
  const discom =
    INDIA_DISCOMS.find((d) => d.id === input.discomId) ?? INDIA_DISCOMS[INDIA_DISCOMS.length - 1];
  const { currentBill, previousBill, attribution, anomalies } = input;
  const consumerNo = input.consumerNumber?.trim() || currentBill.consumerNumber || "[Enter Consumer No.]";
  const meterNo = input.meterId?.trim() || currentBill.meterId || "[Enter Meter ID]";
  const sender = input.senderName?.trim() || "[Your Name / Designation]";
  const ticketNo = input.priorTicketNumber?.trim() || "[Prior DISCOM Ticket / SR Number]";

  const syntheticNotice =
    input.dataSourceMode === "hotel_demo"
      ? "\n[NOTE: Generated from SYNTHETIC DEMO DATA for preview — replace with actual bill records before submitting.]\n"
      : "";

  const billSummaryLines = [
    `- Current Period: ${currentBill.billLabel} (${currentBill.startDate} to ${currentBill.endDate}, ${currentBill.billingDays} days)`,
    `- Billed Consumption: ${currentBill.totalKwh.toLocaleString("en-IN")} kWh (${currentBill.dailyKwh} kWh/day normalized)`,
    `- Total Bill Amount: ${formatInr(currentBill.totalBillInr)}`,
  ];
  if (previousBill) {
    billSummaryLines.push(
      `- Previous Period: ${previousBill.billLabel} (${previousBill.billingDays} days, ${previousBill.totalKwh.toLocaleString("en-IN")} kWh, ${previousBill.dailyKwh} kWh/day, ${formatInr(previousBill.totalBillInr)})`
    );
  }
  if (attribution) {
    billSummaryLines.push(
      `- Bill Increase Breakdown: ${formatInr(attribution.totalBillDifferenceInr)} (${formatSignedPct(attribution.totalBillPctChange)}) = ${formatInr(attribution.billingPeriodImpactInr)} (billing-period difference) + ${formatInr(attribution.usageIncreaseImpactInr)} (higher daily usage) + ${formatInr(attribution.tariffVarianceImpactInr)} (tariff variance)`
    );
  }

  if (input.recipient === "maintenance") {
    const isHi = input.lang === "hi";
    const syntheticNoticeLocalized =
      input.dataSourceMode === "hotel_demo"
        ? isHi
          ? "[नोट: यह ड्राफ्ट सिंथेटिक डेमो डेटा से बनाया गया है — भेजने से पहले असली बिल रिकॉर्ड जोड़ें।]"
          : "[NOTE: Generated from SYNTHETIC DEMO DATA for preview — replace with actual bill records before submitting.]"
        : "";
    const billSummaryLocalized = isHi
      ? [
          `- वर्तमान अवधि: ${currentBill.billLabel} (${currentBill.startDate} से ${currentBill.endDate}, ${currentBill.billingDays} दिन)`,
          `- बिल खपत: ${currentBill.totalKwh.toLocaleString("en-IN")} kWh (${currentBill.dailyKwh} kWh/दिन औसत)`,
          `- कुल बिल राशि: ${formatInr(currentBill.totalBillInr)}`,
          ...(previousBill
            ? [
                `- पिछली अवधि: ${previousBill.billLabel} (${previousBill.billingDays} दिन, ${previousBill.totalKwh.toLocaleString("en-IN")} kWh, ${previousBill.dailyKwh} kWh/दिन, ${formatInr(previousBill.totalBillInr)})`,
              ]
            : []),
          ...(attribution
            ? [
                `- बिल वृद्धि का बंटवारा: ${formatInr(attribution.totalBillDifferenceInr)} (${formatSignedPct(attribution.totalBillPctChange)}) = ${formatInr(attribution.billingPeriodImpactInr)} (अतिरिक्त दिन) + ${formatInr(attribution.usageIncreaseImpactInr)} (अधिक दैनिक उपयोग) + ${formatInr(attribution.tariffVarianceImpactInr)} (दर अंतर)`,
              ]
            : []),
        ]
      : billSummaryLines;

    const unocc = anomalies.find((a) => a.type === "unoccupied_ac_operation");
    const overnight = anomalies.find((a) => a.type === "overnight_baseload_jump");
    const checklist: string[] = [];

    if (unocc && unocc.affectedRoomNumbers && unocc.affectedRoomNumbers.length > 0) {
      checklist.push(
        isHi
          ? `[ ] खाली कमरों में AC स्विच/रिमोट की जांच करें: ${unocc.affectedRoomNumbers.join(", ")} (मॉडल डेटा में ${unocc.measuredValue} kWh/दिन)`
          : `[ ] Inspect AC switches/remotes in unoccupied rooms: ${unocc.affectedRoomNumbers.join(", ")} (flagged at ${unocc.measuredValue} kWh/day in modelled records)`
      );
    } else {
      checklist.push(
        isHi
          ? "[ ] खाली कमरों/क्षेत्रों में जाकर जांचें कि AC, गीज़र और लाइट बंद हैं"
          : "[ ] Walk through unoccupied rooms/zones to confirm ACs, geysers, and lights are switched off"
      );
    }
    if (overnight) {
      checklist.push(
        isHi
          ? `[ ] रात के समय (00:00–05:00) चलने वाले उपकरण जांचें (${overnight.baselineValue} से बढ़कर ${overnight.measuredValue} kWh/दिन): कॉरिडोर लाइट, पंखे, फ्रिज सील, पानी की मोटर, गीज़र`
          : `[ ] Check overnight base-load equipment (00:00–05:00 jumped from ${overnight.baselineValue} to ${overnight.measuredValue} kWh/day): corridor LEDs, fans, refrigeration seals, water pumps, heaters`
      );
    } else {
      checklist.push(
        isHi
          ? "[ ] कॉरिडोर लाइट, साइनबोर्ड, पंखे और गीज़र के रात के टाइमर जांचें"
          : "[ ] Check overnight timers for corridor lights, signage, fans, and water heaters"
      );
    }
    checklist.push(
      isHi
        ? "[ ] AC फ़िल्टर, तापमान सेटिंग (लक्ष्य 24°C), और दरवाजे/खिड़की ठीक से बंद होने की जांच करें"
        : "[ ] Inspect AC filters, thermostat setpoints (target 24°C), and door/window closure"
    );
    checklist.push(
      isHi
        ? "[ ] अगले 7 दिन सुबह और शाम की मीटर रीडिंग नोट करें ताकि उपयोग की पुष्टि हो सके"
        : "[ ] Log daily meter readings at opening and closing for 7 days to verify whether consumption stabilizes"
    );

    const body = (
      isHi
        ? [
            `आंतरिक निरीक्षण चेकलिस्ट — ${input.buildingName}`,
            syntheticNoticeLocalized,
            `प्राप्तकर्ता: फ़ैसिलिटी मैनेजर / मेंटेनेंस स्टाफ़ / लाइसेंसधारी इलेक्ट्रीशियन`,
            `दिनांक: ${new Date().toISOString().slice(0, 10)}`,
            "",
            "बिल सारांश:",
            ...billSummaryLocalized,
            "",
            "जांच के लिए आवश्यक कदम:",
            ...checklist,
            "",
            "महत्वपूर्ण नोट:",
            "ये संकेत बिल/शेड्यूल डेटा पर आधारित जांच के बिंदु हैं — इनसे किसी मशीन की खराबी पक्की नहीं मानी जाती। मरम्मत या नया उपकरण खरीदने से पहले मौके पर जांच करें।",
            "",
            `अनुरोधकर्ता: ${sender}`,
          ]
        : [
            `INTERNAL INSPECTION CHECKLIST — ${input.buildingName}`,
            syntheticNoticeLocalized,
            `Prepared for: Facility Manager / Maintenance Staff / Licensed Electrician`,
            `Date: ${new Date().toISOString().slice(0, 10)}`,
            "",
            "Bill Snapshot:",
            ...billSummaryLocalized,
            "",
            "Recommended Physical Inspection Steps:",
            ...checklist,
            "",
            "Important Note:",
            "These flags are investigation leads based on bill/schedule data — they do NOT confirm a broken appliance. Please inspect physically before ordering repairs or replacements.",
            "",
            `Requested by: ${sender}`,
          ]
    )
      .filter((l, idx, arr) => !(l === "" && arr[idx - 1] === ""))
      .join("\n");

    return {
      recipient: "maintenance",
      subject: isHi
        ? `आंतरिक बिजली निरीक्षण चेकलिस्ट — ${input.buildingName} (${currentBill.billLabel})`
        : `Internal Energy Inspection Checklist — ${input.buildingName} (${currentBill.billLabel})`,
      body,
      targetEmail: "",
      portalUrl: "",
      portalLabel: isHi
        ? "आंतरिक टीम हैंडऑफ़ (बाहरी पोर्टल नहीं)"
        : "Internal Team Handoff (No External Submission)",
      helpline: isHi ? "WhatsApp / Email / प्रिंट से साझा करें" : "Share via WhatsApp / Email / Print",
    };
  }

  if (input.recipient === "cgrf_nch") {
    const body = [
      `To: Consumer Grievance Redressal Forum (CGRF) / National Consumer Helpline (1915)`,
      `Utility Provider: ${discom.name}`,
      syntheticNotice.trim(),
      `Consumer / Account Number: ${consumerNo}`,
      `Meter ID: ${meterNo}`,
      `Prior Utility Complaint / SR No.: ${ticketNo}`,
      `Building / Business Name: ${input.buildingName}`,
      "",
      "Subject: Escalation Request — Unresolved Electricity Bill Verification",
      "",
      "Dear Sir/Madam,",
      "",
      `I am escalating an unresolved electricity bill verification request for Consumer No. ${consumerNo} regarding the ${currentBill.billLabel} bill. I previously raised a service request with ${discom.name} under reference ${ticketNo}.`,
      "",
      "Summary of Bill Evidence:",
      ...billSummaryLines,
      "",
      "Request:",
      "1. Provide a detailed itemized calculation sheet (energy charge, fixed charge, FAC, duty, and billing-period proration).",
      "2. Confirm whether the meter reading covering the billing cycle is accurate and arrange a meter accuracy check if applicable.",
      "3. Issue a written resolution and revised bill only if any billing discrepancy is confirmed.",
      "",
      "Note: This request asks for objective verification and does not assert meter tampering or confirmed equipment failure prior to inspection.",
      "",
      "Sincerely,",
      sender,
    ]
      .filter((l, idx, arr) => !(l === "" && arr[idx - 1] === ""))
      .join("\n");

    return {
      recipient: "cgrf_nch",
      subject: `Escalation — Electricity Bill Verification (${consumerNo}, ${currentBill.billLabel})`,
      body,
      targetEmail: "",
      portalUrl: NATIONAL_HELPLINE.portalUrl,
      portalLabel: "Open National Consumer Helpline (1915)",
      helpline: NATIONAL_HELPLINE.helpline,
    };
  }

  // Default: DISCOM billing clarification / meter check request
  const body = [
    `To: Customer Care / Billing Grievance Desk — ${discom.name}`,
    syntheticNotice.trim(),
    `Consumer / Account Number: ${consumerNo}`,
    `Meter ID: ${meterNo}`,
    `Building / Business Name: ${input.buildingName}`,
    "",
    `Subject: Request for Bill Clarification & Meter Reading Verification — ${currentBill.billLabel}`,
    "",
    "Dear Customer Care Team,",
    "",
    `I would like to request clarification and meter-reading verification for my ${currentBill.billLabel} electricity bill under Consumer No. ${consumerNo}.`,
    "",
    "Observed Billing Summary:",
    ...billSummaryLines,
    "",
    ...(currentBill.previousReadingKwh !== undefined && currentBill.currentReadingKwh !== undefined
      ? [
          `Meter Readings Printed on Bill: ${currentBill.previousReadingKwh} → ${currentBill.currentReadingKwh} kWh`,
          "",
        ]
      : []),
    "Clarification Requested:",
    `1. Confirm the meter reading dates and why this bill covers ${currentBill.billingDays} billing days.`,
    "2. Provide the itemized tariff breakup (energy charge, slab rates, fixed charges, FAC, and electricity duty).",
    "3. Advise whether a meter re-reading or standard meter accuracy test is recommended.",
    "",
    "Note: This is a polite verification request based on normalized bill records and does not claim a confirmed fault prior to physical inspection.",
    "",
    "Thank you,",
    sender,
  ]
    .filter((l, idx, arr) => !(l === "" && arr[idx - 1] === ""))
    .join("\n");

  return {
    recipient: "discom",
    subject: `Bill Clarification & Meter Check Request — ${consumerNo} (${currentBill.billLabel})`,
    body,
    targetEmail: discom.email,
    portalUrl: discom.portalUrl,
    portalLabel: `Open ${discom.name} Portal`,
    helpline: discom.helpline,
  };
}
