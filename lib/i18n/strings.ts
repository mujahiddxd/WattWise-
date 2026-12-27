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
  mr: {
    nav: {
      steps: {
        "/dashboard": "सारांश",
        "/investigation": "तपासणी",
        "/digital-twin": "3D मॉडेल",
        "/savings": "बचत लॅब",
        "/report": "अहवाल",
      },
      syntheticStamp: "डेमो डेटा (सिंथेटिक)",
      csvPrefix: "CSV",
    },
    presenter: {
      button: "प्रेझेंटर मोड",
      prev: "मागील",
      next: "पुढील",
      reset: "रीसेट",
      labels: {
        "/dashboard": "सारांश",
        "/investigation": "तपासणी",
        "/digital-twin": "3D मॉडेल",
        "/savings": "बचत लॅब",
        "/report": "अहवाल",
      },
    },
    evidence: {
      titleLabel: "पुरावा शीर्षक",
      valueLabel: "नोंदवलेले / मोजलेले मूल्य",
      formulaLabel: "गणना सूत्र",
      rawRefLabel: "मूळ डेटा संदर्भ",
      footerNote: "प्रत्येक आकडा आणि AI संदर्भ कायमस्वरूपी `[E#]` पुराव्याशी जोडलेला आहे.",
      syntheticBadge: "डेमो डेटा (सिंथेटिक)",
      periodPrefix: "कालावधी",
    },
    kpi: {
      currentBill: "सध्याचे बिल",
      previousBill: "मागील बिल",
      additionalSpend: "अतिरिक्त खर्च",
      billIncrease: "बिल वाढ",
      normalizedDailyChange: "दैनिक वापर बदल",
      billingDuration: "बिलिंग कालावधी",
      unnormalizedNote: "एकूण बिलातील बदल",
      noPriorPeriod: "मागील बिल नाही",
      uploadTwoBills: "तुलनेसाठी ≥2 बिले जोडा",
      reconciledMatch: "अचूक जुळणी",
      daysWord: "दिवस",
    },
    dashboard: {
      heading: "वीज बिल डॅशबोर्ड",
      uploadCsv: "CSV / बिल स्कॅन करा",
      resetHotelDemo: "डेमो हॉटेल रीसेट करा",
      investigateIncrease: "वाढीची तपासणी करा",
    },
    investigation: {
      heading: "बिल तपासणी",
      backToOverview: "सारांशाकडे परत",
      startNew: "नवीन तपासणी सुरू करा",
      summaryTitle: "आम्हाला काय आढळले (सारांश)",
      reportFinding: "तक्रार / तपासणी पाठवा",
      actionsTitle: "वीज बचतीचे सुचवलेले उपाय (अंदाज)",
      actionsSubtitle: "मासिक अंदाजित बचत पाहण्यासाठी खालील उपाय निवडा.",
      applyAction: "लागू करा",
      appliedUndo: "लागू · काढा",
    },
    digitalTwin: {
      buildOwn: "तुमची इमारत तयार करा",
      editCustom: "इमारत बदला",
      uploadRoomCsv: "खोली CSV अपलोड करा",
      inspectRoom204: "खोली 204 पहा",
      explode: "मजले उघडा",
      heatmap: "हीटमॅप",
      resetView: "दृश्य रीसेट",
      resetSim: "सिम्युलेशन रीसेट",
      flaggedLabel: "चिन्हांकित",
      monthlySavingsLabel: "अंदाजित मासिक बचत",
      annualLabel: "अंदाजित वार्षिक",
      floorLabel: "मजला",
      allFloors: "सर्व",
    },
    savings: {
      heading: "बचत लॅब",
      badge: "फक्त अंदाजित बचत · प्रत्यक्ष मोजलेली कपात नाही",
      original30d: "मूळ (30 दिवस)",
      simulated30d: "सिम्युलेटेड (30 दिवस)",
      estMonthlySavings: "अंदाजित मासिक बचत",
    },
    report: {
      heading: "ऑडिट अहवाल",
      printPdf: "प्रिंट / PDF जतन करा",
      downloadMd: ".MD डाउनलोड करा",
      evidenceJson: "पुरावा JSON",
    },
  },
  ta: {
    nav: {
      steps: {
        "/dashboard": "சுருக்கம்",
        "/investigation": "ஆய்வு",
        "/digital-twin": "3D மாதிரி",
        "/savings": "சேமிப்பு ஆய்வகம்",
        "/report": "அறிக்கை",
      },
      syntheticStamp: "மாதிரி தரவு (செயற்கை)",
      csvPrefix: "CSV",
    },
    presenter: {
      button: "வழங்கல் முறை",
      prev: "முந்தைய",
      next: "அடுத்த",
      reset: "மீட்டமை",
      labels: {
        "/dashboard": "சுருக்கம்",
        "/investigation": "ஆய்வு",
        "/digital-twin": "3D மாதிரி",
        "/savings": "சேமிப்பு ஆய்வகம்",
        "/report": "அறிக்கை",
      },
    },
    evidence: {
      titleLabel: "ஆதார தலைப்பு",
      valueLabel: "பதிவு / கணக்கிட்ட மதிப்பு",
      formulaLabel: "கணக்கீட்டு சூத்திரம்",
      rawRefLabel: "மூல தரவு குறிப்பு",
      footerNote: "ஒவ்வொரு எண்ணும் AI குறிப்பும் நிரந்தர `[E#]` ஆதாரத்துடன் இணைந்துள்ளது.",
      syntheticBadge: "மாதிரி தரவு (செயற்கை)",
      periodPrefix: "காலம்",
    },
    kpi: {
      currentBill: "தற்போதைய பில்",
      previousBill: "முந்தைய பில்",
      additionalSpend: "கூடுதல் செலவு",
      billIncrease: "பில் உயர்வு",
      normalizedDailyChange: "தினசரி பயன்பாட்டு மாற்றம்",
      billingDuration: "பில் காலம்",
      unnormalizedNote: "மொத்த பில் மாற்றம்",
      noPriorPeriod: "முந்தைய பில் இல்லை",
      uploadTwoBills: "ஒப்பிட ≥2 பில்களை சேர்க்கவும்",
      reconciledMatch: "துல்லிய பொருத்தம்",
      daysWord: "நாட்கள்",
    },
    dashboard: {
      heading: "மின் பில் முகப்புப்பலகை",
      uploadCsv: "CSV / பில் ஸ்கேன் செய்",
      resetHotelDemo: "ஹோட்டல் டெமோ மீட்டமை",
      investigateIncrease: "உயர்வை ஆய்வு செய்",
    },
    investigation: {
      heading: "பில் ஆய்வு",
      backToOverview: "சுருக்கத்திற்கு திரும்பு",
      startNew: "புதிய ஆய்வை தொடங்கு",
      summaryTitle: "கண்டறிந்தவற்றின் சுருக்கம்",
      reportFinding: "புகார் / ஆய்வு அனுப்பு",
      actionsTitle: "பணம் சேமிக்கும் வழிகள் (மதிப்பீடு)",
      actionsSubtitle: "மாதாந்திர சேமிப்பை அறிய கீழே நடவடிக்கைகளை தேர்ந்தெடுக்கவும்.",
      applyAction: "பயன்படுத்து",
      appliedUndo: "சேர்க்கப்பட்டது · நீக்கு",
    },
    digitalTwin: {
      buildOwn: "உங்கள் கட்டிடத்தை உருவாக்கவும்",
      editCustom: "கட்டிடத்தை திருத்து",
      uploadRoomCsv: "அறை CSV பதிவேற்று",
      inspectRoom204: "அறை 204 பார்",
      explode: "தளங்களை விரி",
      heatmap: "வெப்ப வரைபடம்",
      resetView: "காட்சி மீட்டமை",
      resetSim: "சிமுலேஷன் மீட்டமை",
      flaggedLabel: "குறிக்கப்பட்டது",
      monthlySavingsLabel: "மதிப்பிடப்பட்ட மாதாந்திர சேமிப்பு",
      annualLabel: "மதிப்பிடப்பட்ட ஆண்டு",
      floorLabel: "தளம்",
      allFloors: "அனைத்தும்",
    },
    savings: {
      heading: "சேமிப்பு ஆய்வகம்",
      badge: "மதிப்பீடுகள் மட்டுமே · அளவிடப்பட்ட குறைப்பு அல்ல",
      original30d: "அசல் (30 நாள்)",
      simulated30d: "சிமுலேட்டட் (30 நாள்)",
      estMonthlySavings: "மதிப்பிடப்பட்ட மாதாந்திர சேமிப்பு",
    },
    report: {
      heading: "தணிக்கை அறிக்கை",
      printPdf: "அச்சிடு / PDF சேமி",
      downloadMd: ".MD பதிவிறக்கு",
      evidenceJson: "ஆதார JSON",
    },
  },
};
