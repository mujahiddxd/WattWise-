import type { SummaryLang } from "./summary-strings";
import type {
  MaintenanceStatus,
  PeriodChangeOption,
} from "@/types";

export interface PageStrings {
  dashboard: {
    sampleSubtitlePrefix: string;
    sampleEnteredSubtitle: string;
    uploadedSubtitlePrefix: string;
    uploadedSubtitleFallback: string;
    allReconciled: string;
    reconciledWarning: string;
    syntheticRoomBadge: string;
    roomsLabel: string;
    appliancesLabel: string;
    hourlyLabel: string;
    clickExhibitHint: string;
    sampleLoadedBanner: string;
    uploadedOnlyBanner: string;
    describeInvestigateLink: string;
    singlePeriodTitle: string;
    singlePeriodBody: string;
    addAnotherPeriod: string;
    deepAnalysisSummary: string;
  };
  quickAnswer: {
    header: string;
    previous: string;
    current: string;
    days: string;
    whereCameFrom: (amount: string) => string;
    accounted100: string;
    barDays: (pct: number) => string;
    barDailyUse: (pct: number) => string;
    barRate: (pct: number) => string;
    billingDaysLabel: string;
    extraDaysNormal: string;
    periodLengthImpact: string;
    dailyUseLabel: string;
    dailyUseHigher: (pct: string) => string;
    dailyUseSteady: string;
    rateChangeLabel: string;
    sameRate: string;
    rateShifted: string;
    cluesSpotted: string;
    nextPromptPrefix: string;
    nextPromptSuffix: string;
    draftSavingsPlan: string;
    describeAskAi: string;
    anomalyTitles: Record<string, string>;
  };
  investigation: {
    subtitle: string;
    clickExhibitBadge: string;
    quickAnswerTitle: string;
    wattageCheckTitle: string;
    explainedBadge: (pct: number) => string;
    connectedLabel: string;
    perUnitLabel: string;
    topActionsTitle: string;
    selectedForPlan: (count: number) => string;
    zeroCost: string;
    costPrefix: string;
    estPrefix: string;
    inSavingsPlan: string;
    addToSavingsPlan: string;
    inspect3d: string;
    readyPrompt: string;
    draftMyPlan: string;
    deepAnalysisSummary: string;
  };
  questionnaire: {
    headerTitle: string;
    stepOfTwo: (step: number) => string;
    userReportedBadge: string;
    tab1: string;
    tab2: (count: number) => string;
    businessLabel: string;
    businessPlaceholder: string;
    quickExamples: string[];
    unitsLabel: string;
    unitsPlaceholder: string;
    unitsHint: string;
    situationLabel: string;
    situationPlaceholder: string;
    quickTagsLabel: string;
    periodChanges: Record<PeriodChangeOption, string>;
    addEquipmentTitle: string;
    leaveBlankHint: string;
    appliancePlaceholder: string;
    qtyPlaceholder: string;
    wattsPlaceholder: string;
    hrsPlaceholder: string;
    quickChips: Record<string, string>;
    tableAppliance: string;
    tableQty: string;
    tableWatts: string;
    tableHrs: string;
    tableEstKwh: string;
    tableRemove: string;
    connectedSuffix: string;
    estWatts: string;
    yourWatts: string;
    emptyAppliances: string;
    liveBillCheckTitle: (unitCount: number) => string;
    yourAppliancesCard: string;
    actualBillCard: string;
    perFlatCard: string;
    estMonthlyCard: string;
    acSetpointLabel: string;
    maintenanceLabel: string;
    maintenanceOptions: Record<MaintenanceStatus, string>;
    noAcLabel: string;
    skipBtn: string;
    backBtn: string;
    nextBtn: string;
    submitBtn: string;
    submittingBtn: string;
  };
}

export const PAGE_STRINGS: Record<SummaryLang, PageStrings> = {
  en: {
    dashboard: {
      sampleSubtitlePrefix: "Sample 6-Month Hotel Bills",
      sampleEnteredSubtitle: "Sample 6-Month Hotel Bills (Assumed Entered)",
      uploadedSubtitlePrefix: "Uploaded Electricity Bills",
      uploadedSubtitleFallback: "Uploaded Electricity Bills",
      allReconciled: "All 6 Months Reconciled (0 kWh drift)",
      reconciledWarning: "Reconciliation Check Warning",
      syntheticRoomBadge: "Modelled Room-Level Estimates (Synthetic)",
      roomsLabel: "rooms",
      appliancesLabel: "appliances",
      hourlyLabel: "hourly records",
      clickExhibitHint: "Click any [E#] badge to inspect raw evidence",
      sampleLoadedBanner:
        "6 Months of Sample Hotel Bills Loaded — Next, describe your building & situation to our AI",
      uploadedOnlyBanner:
        "Building-Level Bills Only — Next, tell our AI about your building & equipment",
      describeInvestigateLink: "Describe Building & Investigate →",
      singlePeriodTitle: "Single Billing Period Loaded",
      singlePeriodBody:
        "Scan or upload a second billing period to unlock period-over-period Rupee Attribution and anomaly detection.",
      addAnotherPeriod: "Add Another Period",
      deepAnalysisSummary:
        "View Deep Analysis (6-Month Charts, KPIs, Tariff & Bill Ledger)",
    },
    quickAnswer: {
      header: "Quick Answer · Why Your Bill Changed",
      previous: "Previous",
      current: "Current",
      days: "days",
      whereCameFrom: (amount) => `Where the ${amount} difference came from`,
      accounted100: "100% Accounted",
      barDays: (pct) => `${pct}% Days`,
      barDailyUse: (pct) => `${pct}% Daily Use`,
      barRate: (pct) => `${pct}% Rate`,
      billingDaysLabel: "Billing Days",
      extraDaysNormal: "Normal — bill covered more days.",
      periodLengthImpact: "Bill period length impact.",
      dailyUseLabel: "Daily Electricity Use",
      dailyUseHigher: (pct) => `Using ${pct} more per day.`,
      dailyUseSteady: "Daily usage stayed steady or dropped.",
      rateChangeLabel: "Electricity Rate Change",
      sameRate: "Same rate per unit as last month.",
      rateShifted: "Per-unit tariff rate shifted.",
      cluesSpotted: "Clues Spotted:",
      nextPromptPrefix:
        "Next: Tell our AI about your building & equipment to pinpoint what caused the",
      nextPromptSuffix: "jump.",
      draftSavingsPlan: "Draft Savings Plan",
      describeAskAi: "Describe Building & Ask AI",
      anomalyTitles: {},
    },
    investigation: {
      subtitle: "Step 2 · Tell Us About Your Building & Get Plain-English Answers",
      clickExhibitBadge:
        "Click any [E#] badge to inspect the exact bill or data record.",
      quickAnswerTitle: "Quick Answer",
      wattageCheckTitle: "Your Equipment & Per-Unit Wattage Check",
      explainedBadge: (pct) => `${pct}% OF BILL EXPLAINED`,
      connectedLabel: "Connected:",
      perUnitLabel: "Per Unit/Flat Avg:",
      topActionsTitle: "Top Actions to Include in Your Savings Plan",
      selectedForPlan: (count) => `${count} selected for plan`,
      zeroCost: "₹0 Cost",
      costPrefix: "Cost",
      estPrefix: "Est.",
      inSavingsPlan: "In Savings Plan",
      addToSavingsPlan: "Add to Savings Plan",
      inspect3d: "Inspect Building in 3D",
      readyPrompt: "Ready to turn these findings into an action checklist?",
      draftMyPlan: "Draft My Savings Plan",
      deepAnalysisSummary:
        "View Deep Analysis (4 AI Reviewers, Summary Table, Actions & Evidence Graph)",
    },
    questionnaire: {
      headerTitle: "Explain Your Business & Appliances",
      stepOfTwo: (step) => `Step ${step} of 2`,
      userReportedBadge: "USER REPORTED ≠ METER EVIDENCE",
      tab1: "1. Explain Your Business / Building",
      tab2: (count) => `2. Enter Appliances & Check Watts (${count})`,
      businessLabel: "What is your business, house, or building?",
      businessPlaceholder:
        "e.g. 6-flat apartment building, 3BHK house, 20-seat cafe, dental clinic...",
      quickExamples: [
        "2BHK / 3BHK House or Flat",
        "Multi-Flat Apartment Building",
        "Hotel / Hostel / PG",
        "Restaurant / Cafe",
        "Office / Clinic / Retail Shop",
      ],
      unitsLabel: "Flats / Rooms / Zones (Opt)",
      unitsPlaceholder: "e.g. 1 for house, 6 for flats",
      unitsHint: "Used to calculate average watts & kWh per flat/unit.",
      situationLabel: "Explain your business & what happened this month",
      situationPlaceholder:
        "Tell us in your own words: operating hours, number of floors/flats, any new machines/events, or what felt unusual...",
      quickTagsLabel: "Optional Quick Tags (What changed?)",
      periodChanges: {
        increased_occupancy: "Increased occupancy",
        longer_operating_hours: "Longer operating hours",
        seasonal_heat_ac: "Seasonal heat/AC use",
        new_appliances_added: "New appliances added",
        tariff_rate_revision: "Tariff rate revision",
        event_maintenance_activity: "Event/maintenance activity",
        nothing_changed: "Nothing changed",
        not_sure: "Not sure",
      },
      addEquipmentTitle: "Add Any Equipment or Appliance",
      leaveBlankHint: "Leave Watts & Hrs blank to auto-estimate",
      appliancePlaceholder: "e.g. Split AC, Espresso Machine, Water Pump...",
      qtyPlaceholder: "Qty",
      wattsPlaceholder: "Watts (opt)",
      hrsPlaceholder: "Hrs/d (opt)",
      quickChips: {},
      tableAppliance: "Appliance",
      tableQty: "Quantity",
      tableWatts: "Watts / Unit",
      tableHrs: "Hrs / Day",
      tableEstKwh: "Est. kWh/Day",
      tableRemove: "Remove",
      connectedSuffix: "W connected",
      estWatts: "est. watts",
      yourWatts: "your watts",
      emptyAppliances:
        "No appliances added yet — tap any quick chip above or type your own equipment to see how many watts & kWh each flat/unit consumes against your bill.",
      liveBillCheckTitle: (unitCount) =>
        `Live Bill Check (${unitCount > 1 ? `${unitCount} Flats/Units` : "Whole Building"})`,
      yourAppliancesCard: "Your Appliances",
      actualBillCard: "Actual Bill",
      perFlatCard: "Per Flat / Unit Avg",
      estMonthlyCard: "Est. Monthly Cost",
      acSetpointLabel: "Typical AC Temperature (Optional)",
      maintenanceLabel: "Last Equipment Servicing (Optional)",
      maintenanceOptions: {
        serviced_recently: "Serviced recently",
        not_serviced_6m_plus: "Not serviced in >6 months",
        unknown: "Unknown",
      },
      noAcLabel: "No AC",
      skipBtn: "Skip & Check Bill Only",
      backBtn: "Back",
      nextBtn: "Next: Enter Appliances",
      submitBtn: "Check Bill & Run AI Analysis",
      submittingBtn: "Checking Your Bill & Appliances...",
    },
  },
  hi: {
    dashboard: {
      sampleSubtitlePrefix: "सैंपल 6-माह होटल बिल",
      sampleEnteredSubtitle: "सैंपल 6-माह होटल बिल (डेमो डेटा)",
      uploadedSubtitlePrefix: "अपलोड किए गए बिजली बिल",
      uploadedSubtitleFallback: "अपलोड किए गए बिजली बिल",
      allReconciled: "सभी 6 महीने सटीक मेल खाते हैं (0 kWh अंतर)",
      reconciledWarning: "डेटा मिलान चेतावनी",
      syntheticRoomBadge: "कमरा-स्तरीय अनुमान (सिंथेटिक डेमो)",
      roomsLabel: "कमरे",
      appliancesLabel: "उपकरण",
      hourlyLabel: "घंटेवार रिकॉर्ड",
      clickExhibitHint: "मूल प्रमाण देखने के लिए किसी भी [E#] बैज पर क्लिक करें",
      sampleLoadedBanner:
        "6 महीने के सैंपल होटल बिल लोड हो गए — अब अपनी बिल्डिंग और स्थिति के बारे में AI को बताएं",
      uploadedOnlyBanner:
        "केवल बिल्डिंग स्तर के बिल — अब अपनी बिल्डिंग और उपकरणों के बारे में AI को बताएं",
      describeInvestigateLink: "बिल्डिंग बताएं और जांच करें →",
      singlePeriodTitle: "केवल 1 बिल अवधि लोड है",
      singlePeriodBody:
        "दो बिलों की तुलना और बढ़ोतरी के कारण देखने के लिए दूसरा बिजली बिल जोड़ें या स्कैन करें।",
      addAnotherPeriod: "दूसरा बिल जोड़ें",
      deepAnalysisSummary:
        "विस्तृत विश्लेषण देखें (6-माह चार्ट, मुख्य आंकड़े, टैरिफ और बिल लेजर)",
    },
    quickAnswer: {
      header: "सीधा जवाब · आपका बिल क्यों बढ़ा",
      previous: "पिछला बिल",
      current: "वर्तमान बिल",
      days: "दिन",
      whereCameFrom: (amount) => `${amount} का अंतर कहाँ से आया`,
      accounted100: "100% हिसाब पूरा",
      barDays: (pct) => `${pct}% दिन`,
      barDailyUse: (pct) => `${pct}% दैनिक खपत`,
      barRate: (pct) => `${pct}% दर`,
      billingDaysLabel: "बिल अवधि के दिन",
      extraDaysNormal: "सामान्य — इस बिल में ज़्यादा दिन शामिल थे।",
      periodLengthImpact: "बिल अवधि की लंबाई का असर।",
      dailyUseLabel: "दैनिक बिजली खपत",
      dailyUseHigher: (pct) => `रोज़ाना ${pct} अधिक बिजली उपयोग।`,
      dailyUseSteady: "दैनिक खपत स्थिर रही या कम हुई।",
      rateChangeLabel: "बिजली दर में बदलाव",
      sameRate: "पिछले महीने जितनी ही प्रति यूनिट दर।",
      rateShifted: "प्रति यूनिट बिजली दर बदली है।",
      cluesSpotted: "मिले हुए संकेत:",
      nextPromptPrefix:
        "अगला कदम: अपनी बिल्डिंग और उपकरणों की जानकारी दें ताकि AI बता सके कि",
      nextPromptSuffix: "की बढ़ोतरी क्यों हुई।",
      draftSavingsPlan: "बचत योजना बनाएं",
      describeAskAi: "बिल्डिंग बताएं और AI से पूछें",
      anomalyTitles: {
        overnight_baseload_jump: "रात (00:00–05:00) की खपत में बढ़ोतरी",
        unoccupied_ac_operation: "खाली कमरों में AC चल रहा था",
        elevated_daily_consumption: "दैनिक बिजली खपत बढ़ी",
        extended_billing_period: "बिल अवधि लंबी थी",
      },
    },
    investigation: {
      subtitle: "चरण 2 · अपनी बिल्डिंग बताएं और सरल हिंदी में जवाब पाएं",
      clickExhibitBadge:
        "सटीक बिल या डेटा रिकॉर्ड देखने के लिए किसी भी [E#] बैज पर क्लिक करें।",
      quickAnswerTitle: "सीधा जवाब",
      wattageCheckTitle: "आपके उपकरण और प्रति यूनिट वॉट जांच",
      explainedBadge: (pct) => `बिल का ${pct}% हिस्सा स्पष्ट`,
      connectedLabel: "कुल जुड़ा लोड:",
      perUnitLabel: "प्रति यूनिट / फ्लैट औसत:",
      topActionsTitle: "बचत योजना में शामिल करने के मुख्य उपाय",
      selectedForPlan: (count) => `${count} उपाय चुने गए`,
      zeroCost: "₹0 खर्च",
      costPrefix: "खर्च",
      estPrefix: "अनुमान",
      inSavingsPlan: "बचत योजना में जुड़ा",
      addToSavingsPlan: "बचत योजना में जोड़ें",
      inspect3d: "बिल्डिंग को 3D में देखें",
      readyPrompt: "क्या आप इन सुझावों की एक्शन चेकलिस्ट बनाना चाहते हैं?",
      draftMyPlan: "मेरी बचत योजना बनाएं",
      deepAnalysisSummary:
        "विस्तृत विश्लेषण देखें (4 AI विशेषज्ञ, सारांश तालिका, उपाय और प्रमाण ग्राफ़)",
    },
    questionnaire: {
      headerTitle: "अपना व्यवसाय और उपकरण बताएं",
      stepOfTwo: (step) => `चरण ${step} / 2`,
      userReportedBadge: "उपयोगकर्ता जानकारी ≠ मीटर प्रमाण",
      tab1: "1. व्यवसाय / बिल्डिंग के बारे में बताएं",
      tab2: (count) => `2. उपकरण जोड़ें और वॉट जांचें (${count})`,
      businessLabel: "आपका व्यवसाय, घर या बिल्डिंग क्या है?",
      businessPlaceholder:
        "जैसे: 6-फ्लैट बिल्डिंग, 3BHK घर, 20-सीट कैफे, डेंटल क्लिनिक...",
      quickExamples: [
        "2BHK / 3BHK घर या फ्लैट",
        "कई फ्लैट वाली बिल्डिंग",
        "होटल / हॉस्टल / PG",
        "रेस्टोरेंट / कैफे",
        "ऑफिस / क्लिनिक / दुकान",
      ],
      unitsLabel: "फ्लैट / कमरे / ज़ोन (वैकल्पिक)",
      unitsPlaceholder: "जैसे: घर के लिए 1, फ्लैट्स के लिए 6",
      unitsHint: "प्रति फ्लैट/यूनिट औसत वॉट और kWh निकालने के लिए उपयोगी।",
      situationLabel: "इस महीने क्या बदला? अपने शब्दों में बताएं",
      situationPlaceholder:
        "खुलने का समय, मंज़िलें/कमरे, नई मशीनें/इवेंट, या कोई असामान्य बात लिखें...",
      quickTagsLabel: "वैकल्पिक त्वरित टैग (क्या बदला?)",
      periodChanges: {
        increased_occupancy: "मेहमान / लोग बढ़े",
        longer_operating_hours: "ज्यादा समय तक चालू रहा",
        seasonal_heat_ac: "गर्मी / AC का अधिक उपयोग",
        new_appliances_added: "नए उपकरण जोड़े गए",
        tariff_rate_revision: "बिजली दर में बदलाव",
        event_maintenance_activity: "इवेंट या मेंटेनेंस कार्य",
        nothing_changed: "कुछ नहीं बदला",
        not_sure: "पक्का नहीं पता",
      },
      addEquipmentTitle: "कोई भी उपकरण जोड़ें",
      leaveBlankHint: "ऑटो-अनुमान के लिए वॉट और घंटे खाली छोड़ें",
      appliancePlaceholder: "जैसे: Split AC, कॉफी मशीन, पानी की मोटर...",
      qtyPlaceholder: "संख्या",
      wattsPlaceholder: "वॉट (वैकल्पिक)",
      hrsPlaceholder: "घंटे/दिन",
      quickChips: {
        "Split AC (1.5T)": "Split AC (1.5T)",
        "Geyser / Water Heater": "गीज़र / वाटर हीटर",
        Refrigerator: "फ्रिज",
        "Deep Freezer": "डीप फ्रीज़र",
        "Ceiling Fan": "पंखा",
        "LED Lights": "LED लाइट्स",
        "Water Pump / Motor": "पानी की मोटर",
        "Washing Machine": "वॉशिंग मशीन",
        "Induction / Coffee Machine": "इंडक्शन / कॉफी मशीन",
        "TV / Computer": "TV / कंप्यूटर",
      },
      tableAppliance: "उपकरण",
      tableQty: "संख्या",
      tableWatts: "वॉट / यूनिट",
      tableHrs: "घंटे / दिन",
      tableEstKwh: "अनुमान kWh/दिन",
      tableRemove: "हटाएं",
      connectedSuffix: "W जुड़ा लोड",
      estWatts: "अनुमानित वॉट",
      yourWatts: "आपका मान",
      emptyAppliances:
        "अभी कोई उपकरण नहीं जोड़ा गया — ऊपर दिए किसी बटन को दबाएं या अपना उपकरण लिखें ताकि प्रति फ्लैट वॉट और बिल मिलान देख सकें।",
      liveBillCheckTitle: (unitCount) =>
        `लाइव बिल मिलान (${unitCount > 1 ? `${unitCount} फ्लैट/यूनिट` : "पूरी बिल्डिंग"})`,
      yourAppliancesCard: "आपके उपकरण",
      actualBillCard: "असली बिल",
      perFlatCard: "प्रति फ्लैट औसत",
      estMonthlyCard: "अनुमानित मासिक खर्च",
      acSetpointLabel: "AC का सामान्य तापमान (वैकल्पिक)",
      maintenanceLabel: "पिछली उपकरण सर्विसिंग (वैकल्पिक)",
      maintenanceOptions: {
        serviced_recently: "हाल ही में सर्विस हुई",
        not_serviced_6m_plus: "6 महीने से अधिक से सर्विस नहीं",
        unknown: "पता नहीं",
      },
      noAcLabel: "AC नहीं है",
      skipBtn: "छोड़ें और केवल बिल जांचें",
      backBtn: "पीछे",
      nextBtn: "अगला: उपकरण जोड़ें",
      submitBtn: "बिल जांचें और AI विश्लेषण चलाएं",
      submittingBtn: "बिल और उपकरणों की जांच हो रही है...",
    },
  },
};
