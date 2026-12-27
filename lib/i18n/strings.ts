import type { SummaryLang } from "./summary-strings";

export interface AppStrings {
  nav: {
    steps: Record<string, string>;
    syntheticStamp: string;
    csvPrefix: string;
  };
  presenter: {
    button: string;
    prev: string;
    next: string;
    reset: string;
    labels: Record<string, string>;
  };
  evidence: {
    titleLabel: string;
    valueLabel: string;
    formulaLabel: string;
    rawRefLabel: string;
    footerNote: string;
    syntheticBadge: string;
    periodPrefix: string;
  };
  kpi: {
    currentBill: string;
    previousBill: string;
    additionalSpend: string;
    billIncrease: string;
    normalizedDailyChange: string;
    billingDuration: string;
    unnormalizedNote: string;
    noPriorPeriod: string;
    uploadTwoBills: string;
    reconciledMatch: string;
    daysWord: string;
  };
  dashboard: {
    heading: string;
    uploadCsv: string;
    resetHotelDemo: string;
    investigateIncrease: string;
  };
  investigation: {
    heading: string;
    backToOverview: string;
    startNew: string;
    summaryTitle: string;
    reportFinding: string;
    actionsTitle: string;
    actionsSubtitle: string;
    applyAction: string;
    appliedUndo: string;
  };
  digitalTwin: {
    buildOwn: string;
    editCustom: string;
    uploadRoomCsv: string;
    inspectRoom204: string;
    explode: string;
    heatmap: string;
    resetView: string;
    resetSim: string;
    flaggedLabel: string;
    monthlySavingsLabel: string;
    annualLabel: string;
    floorLabel: string;
    allFloors: string;
  };
  savings: {
    heading: string;
    badge: string;
    original30d: string;
    simulated30d: string;
    estMonthlySavings: string;
  };
  report: {
    heading: string;
    printPdf: string;
    downloadMd: string;
    evidenceJson: string;
  };
}

export const APP_STRINGS: Record<SummaryLang, AppStrings> = {
  en: {
    nav: {
      steps: {
        "/dashboard": "OVERVIEW",
        "/investigation": "INVESTIGATION",
        "/digital-twin": "DIGITAL TWIN",
        "/savings": "SAVINGS LAB",
        "/report": "REPORT",
      },
      syntheticStamp: "SYNTHETIC DEMO DATA",
      csvPrefix: "CSV",
    },
    presenter: {
      button: "Presenter Mode",
      prev: "PREV",
      next: "NEXT",
      reset: "RESET",
      labels: {
        "/dashboard": "Overview",
        "/investigation": "Investigation",
        "/digital-twin": "Digital Twin",
        "/savings": "Savings Lab",
        "/report": "Report",
      },
    },
    evidence: {
      titleLabel: "Exhibit Title",
      valueLabel: "Recorded / Computed Value",
      formulaLabel: "Deterministic Formula",
      rawRefLabel: "Underlying Raw Reference",
      footerNote: "Every metric and AI citation maps to a permanent `[E#]` exhibit.",
      syntheticBadge: "SYNTHETIC DEMO DATA",
      periodPrefix: "Period",
    },
    kpi: {
      currentBill: "Current Bill",
      previousBill: "Previous Bill",
      additionalSpend: "Additional Spend",
      billIncrease: "Bill Increase",
      normalizedDailyChange: "Normalized Daily Change",
      billingDuration: "Billing Duration",
      unnormalizedNote: "Unnormalized total change",
      noPriorPeriod: "No prior period",
      uploadTwoBills: "Upload ≥2 bills to compare",
      reconciledMatch: "Exact match",
      daysWord: "days",
    },
    dashboard: {
      heading: "Overview Dashboard",
      uploadCsv: "Upload CSV / Scan Bill",
      resetHotelDemo: "Reset Hotel Demo",
      investigateIncrease: "Investigate Increase",
    },
    investigation: {
      heading: "Bill Investigation",
      backToOverview: "Back to Overview",
      startNew: "Start New Investigation",
      summaryTitle: "Summary of What We Found",
      reportFinding: "Report / Send Finding",
      actionsTitle: "Suggested Ways to Save Money (Estimates)",
      actionsSubtitle: "Select actions below to estimate your monthly savings.",
      applyAction: "Apply Action",
      appliedUndo: "Applied · Undo",
    },
    digitalTwin: {
      buildOwn: "Build Your Own Building",
      editCustom: "Edit Custom Building",
      uploadRoomCsv: "Upload Room CSV",
      inspectRoom204: "Inspect Room 204",
      explode: "Explode",
      heatmap: "Heatmap",
      resetView: "Reset View",
      resetSim: "Reset Sim",
      flaggedLabel: "Flagged",
      monthlySavingsLabel: "Est. Monthly Savings",
      annualLabel: "Est. Annual",
      floorLabel: "Floor",
      allFloors: "All",
    },
    savings: {
      heading: "Savings Lab",
      badge: "Projected Estimates Only · Not Measured Reductions",
      original30d: "Original (30d)",
      simulated30d: "Simulated (30d)",
      estMonthlySavings: "Est. Monthly Savings",
    },
    report: {
      heading: "Audit Report",
      printPdf: "Print / Save PDF",
      downloadMd: "Download .MD",
      evidenceJson: "Evidence JSON",
    },
  },
  hi: {
    nav: {
      steps: {
        "/dashboard": "सारांश",
        "/investigation": "जांच",
        "/digital-twin": "3D मॉडल",
        "/savings": "बचत लैब",
        "/report": "रिपोर्ट",
      },
      syntheticStamp: "डेमो डेटा (सिंथेटिक)",
      csvPrefix: "CSV",
    },
    presenter: {
      button: "प्रेज़ेंटर मोड",
      prev: "पिछला",
      next: "अगला",
      reset: "रीसेट",
      labels: {
        "/dashboard": "सारांश",
        "/investigation": "जांच",
        "/digital-twin": "3D मॉडल",
        "/savings": "बचत लैब",
        "/report": "रिपोर्ट",
      },
    },
    evidence: {
      titleLabel: "प्रमाण शीर्षक",
      valueLabel: "दर्ज / गणना किया गया मान",
      formulaLabel: "गणना फ़ॉर्मूला",
      rawRefLabel: "मूल डेटा रिकॉर्ड",
      footerNote: "हर आंकड़ा और AI संदर्भ एक स्थायी `[E#]` प्रमाण से जुड़ा है।",
      syntheticBadge: "डेमो डेटा (सिंथेटिक)",
      periodPrefix: "अवधि",
    },
    kpi: {
      currentBill: "वर्तमान बिल",
      previousBill: "पिछला बिल",
      additionalSpend: "अतिरिक्त खर्च",
      billIncrease: "बिल वृद्धि",
      normalizedDailyChange: "दैनिक उपयोग बदलाव",
      billingDuration: "बिल अवधि",
      unnormalizedNote: "कुल बिल में बदलाव",
      noPriorPeriod: "पिछला बिल नहीं है",
      uploadTwoBills: "तुलना के लिए ≥2 बिल जोड़ें",
      reconciledMatch: "सटीक मिलान",
      daysWord: "दिन",
    },
    dashboard: {
      heading: "बिजली बिल डैशबोर्ड",
      uploadCsv: "CSV / बिल स्कैन करें",
      resetHotelDemo: "डेमो होटल रीसेट करें",
      investigateIncrease: "बढ़ोतरी की जांच करें",
    },
    investigation: {
      heading: "बिल जांच",
      backToOverview: "सारांश पर वापस जाएं",
      startNew: "नई जांच शुरू करें",
      summaryTitle: "हमने क्या पाया (सारांश)",
      reportFinding: "शिकायत / जांच भेजें",
      actionsTitle: "बिजली बचत के सुझाए गए उपाय (अनुमान)",
      actionsSubtitle: "मासिक अनुमानित बचत देखने के लिए नीचे उपाय चुनें।",
      applyAction: "लागू करें",
      appliedUndo: "लागू · हटाएं",
    },
    digitalTwin: {
      buildOwn: "अपनी बिल्डिंग बनाएं",
      editCustom: "बिल्डिंग बदलें",
      uploadRoomCsv: "कमरा CSV अपलोड करें",
      inspectRoom204: "कमरा 204 देखें",
      explode: "मंज़िलें खोलें",
      heatmap: "हीटमैप",
      resetView: "व्यू रीसेट",
      resetSim: "सिम्युलेशन रीसेट",
      flaggedLabel: "चिह्नित",
      monthlySavingsLabel: "अनुमानित मासिक बचत",
      annualLabel: "अनुमानित वार्षिक",
      floorLabel: "मंज़िल",
      allFloors: "सभी",
    },
    savings: {
      heading: "बचत लैब",
      badge: "केवल अनुमानित बचत · मापी गई कटौती नहीं",
      original30d: "मूल (30 दिन)",
      simulated30d: "सिम्युलेटेड (30 दिन)",
      estMonthlySavings: "अनुमानित मासिक बचत",
    },
    report: {
      heading: "ऑडिट रिपोर्ट",
      printPdf: "प्रिंट / PDF सहेजें",
      downloadMd: ".MD डाउनलोड करें",
      evidenceJson: "प्रमाण JSON",
    },
  },
};
