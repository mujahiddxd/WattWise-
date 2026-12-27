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
  mr: {
    dashboard: {
      sampleSubtitlePrefix: "नमुना ६-महिने हॉटेल बिले",
      sampleEnteredSubtitle: "नमुना ६-महिने हॉटेल बिले (डेमो डेटा)",
      uploadedSubtitlePrefix: "अपलोड केलेली वीज बिले",
      uploadedSubtitleFallback: "अपलोड केलेली वीज बिले",
      allReconciled: "सर्व ६ महिने अचूक जुळतात (0 kWh फरक)",
      reconciledWarning: "डेटा जुळणी इशारा",
      syntheticRoomBadge: "खोली-स्तरीय अंदाज (सिंथेटिक डेमो)",
      roomsLabel: "खोल्या",
      appliancesLabel: "उपकरणे",
      hourlyLabel: "तासनिहाय नोंदी",
      clickExhibitHint: "मूळ पुरावा पाहण्यासाठी कोणत्याही [E#] बॅजवर क्लिक करा",
      sampleLoadedBanner:
        "६ महिन्यांची नमुना हॉटेल बिले लोड झाली — पुढे तुमची इमारत व परिस्थिती AI ला सांगा",
      uploadedOnlyBanner:
        "फक्त इमारत-स्तरीय बिले — पुढे तुमची इमारत व उपकरणे AI ला सांगा",
      describeInvestigateLink: "इमारत सांगा आणि तपासणी करा →",
      singlePeriodTitle: "फक्त १ बिल कालावधी लोड आहे",
      singlePeriodBody:
        "दोन बिलांची तुलना आणि वाढीची कारणे पाहण्यासाठी दुसरे वीज बिल जोडा किंवा स्कॅन करा.",
      addAnotherPeriod: "दुसरे बिल जोडा",
      deepAnalysisSummary:
        "सविस्तर विश्लेषण पहा (६-महिने चार्ट, मुख्य आकडेवारी, टॅरिफ आणि बिल यादी)",
    },
    quickAnswer: {
      header: "थेट उत्तर · तुमचे बिल का वाढले",
      previous: "मागील बिल",
      current: "सध्याचे बिल",
      days: "दिवस",
      whereCameFrom: (amount) => `${amount} चा फरक कुठून आला`,
      accounted100: "100% हिशोब पूर्ण",
      barDays: (pct) => `${pct}% दिवस`,
      barDailyUse: (pct) => `${pct}% दैनिक वापर`,
      barRate: (pct) => `${pct}% दर`,
      billingDaysLabel: "बिलिंगचे दिवस",
      extraDaysNormal: "सामान्य — या बिलात जास्त दिवस समाविष्ट होते.",
      periodLengthImpact: "बिलिंग कालावधीचा परिणाम.",
      dailyUseLabel: "दैनिक वीज वापर",
      dailyUseHigher: (pct) => `दररोज ${pct} अधिक वीज वापर.`,
      dailyUseSteady: "दैनिक वापर स्थिर राहिला किंवा कमी झाला.",
      rateChangeLabel: "वीज दरातील बदल",
      sameRate: "मागील महिन्याइतकाच प्रति युनिट दर.",
      rateShifted: "प्रति युनिट वीज दर बदलला आहे.",
      cluesSpotted: "आढळलेले संकेत:",
      nextPromptPrefix:
        "पुढील पाऊल: तुमची इमारत व उपकरणांची माहिती द्या जेणेकरून AI सांगू शकेल की",
      nextPromptSuffix: "वाढ का झाली.",
      draftSavingsPlan: "बचत योजना तयार करा",
      describeAskAi: "इमारत सांगा आणि AI ला विचारा",
      anomalyTitles: {
        overnight_baseload_jump: "रात्री (00:00–05:00) च्या वापरात वाढ",
        unoccupied_ac_operation: "रिकाम्या खोल्यांमध्ये AC चालू होता",
        elevated_daily_consumption: "दैनिक वीज वापर वाढला",
        extended_billing_period: "बिलिंग कालावधी जास्त होता",
      },
    },
    investigation: {
      subtitle: "टप्पा २ · तुमची इमारत सांगा आणि सोप्या मराठीत उत्तर मिळवा",
      clickExhibitBadge:
        "अचूक बिल किंवा डेटा नोंद पाहण्यासाठी कोणत्याही [E#] बॅजवर क्लिक करा.",
      quickAnswerTitle: "थेट उत्तर",
      wattageCheckTitle: "तुमची उपकरणे आणि प्रति युनिट वॉट तपासणी",
      explainedBadge: (pct) => `बिलाचा ${pct}% भाग स्पष्ट`,
      connectedLabel: "एकूण जोडलेला लोड:",
      perUnitLabel: "प्रति युनिट / फ्लॅट सरासरी:",
      topActionsTitle: "बचत योजनेत समाविष्ट करण्यासाठी मुख्य उपाय",
      selectedForPlan: (count) => `${count} उपाय निवडले`,
      zeroCost: "₹0 खर्च",
      costPrefix: "खर्च",
      estPrefix: "अंदाज",
      inSavingsPlan: "बचत योजनेत जोडले",
      addToSavingsPlan: "बचत योजनेत जोडा",
      inspect3d: "इमारत 3D मध्ये पहा",
      readyPrompt: "या सूचनांची कृती चेकलिस्ट तयार करायची आहे का?",
      draftMyPlan: "माझी बचत योजना तयार करा",
      deepAnalysisSummary:
        "सविस्तर विश्लेषण पहा (4 AI तज्ञ, सारांश तक्ता, उपाय व पुरावा ग्राफ)",
    },
    questionnaire: {
      headerTitle: "तुमचा व्यवसाय आणि उपकरणे सांगा",
      stepOfTwo: (step) => `टप्पा ${step} / 2`,
      userReportedBadge: "वापरकर्ता माहिती ≠ मीटर पुरावा",
      tab1: "1. व्यवसाय / इमारतीबद्दल सांगा",
      tab2: (count) => `2. उपकरणे जोडा व वॉट तपासा (${count})`,
      businessLabel: "तुमचा व्यवसाय, घर किंवा इमारत काय आहे?",
      businessPlaceholder:
        "उदा. 6-फ्लॅट इमारत, 3BHK घर, 20-आसन कॅफे, डेंटल क्लिनिक...",
      quickExamples: [
        "2BHK / 3BHK घर किंवा फ्लॅट",
        "अनेक फ्लॅटची इमारत",
        "हॉटेल / हॉस्टेल / PG",
        "रेस्टॉरंट / कॅफे",
        "ऑफिस / क्लिनिक / दुकान",
      ],
      unitsLabel: "फ्लॅट / खोल्या / झोन (ऐच्छिक)",
      unitsPlaceholder: "उदा. घरासाठी 1, फ्लॅटसाठी 6",
      unitsHint: "प्रति फ्लॅट/युनिट सरासरी वॉट व kWh काढण्यासाठी उपयुक्त.",
      situationLabel: "या महिन्यात काय बदलले? तुमच्या शब्दांत सांगा",
      situationPlaceholder:
        "कामाचे तास, मजले/खोल्या, नवीन मशीन्स किंवा काही वेगळे घडले असल्यास लिहा...",
      quickTagsLabel: "ऐच्छिक त्वरित टॅग (काय बदलले?)",
      periodChanges: {
        increased_occupancy: "पाहुणे / लोक वाढले",
        longer_operating_hours: "जास्त वेळ चालू राहिले",
        seasonal_heat_ac: "उकाडा / AC चा अधिक वापर",
        new_appliances_added: "नवीन उपकरणे जोडली",
        tariff_rate_revision: "वीज दरात बदल",
        event_maintenance_activity: "कार्यक्रम / मेंटेनन्स काम",
        nothing_changed: "काहीही बदलले नाही",
        not_sure: "खात्री नाही",
      },
      addEquipmentTitle: "कोणतेही उपकरण जोडा",
      leaveBlankHint: "ऑटो-अंदाजासाठी वॉट व तास रिकामे सोडा",
      appliancePlaceholder: "उदा. Split AC, कॉफी मशीन, पाण्याची मोटर...",
      qtyPlaceholder: "संख्या",
      wattsPlaceholder: "वॉट (ऐच्छिक)",
      hrsPlaceholder: "तास/दिवस",
      quickChips: {
        "Split AC (1.5T)": "Split AC (1.5T)",
        "Geyser / Water Heater": "गीझर / वॉटर हीटर",
        Refrigerator: "फ्रिज",
        "Deep Freezer": "डीप फ्रीझर",
        "Ceiling Fan": "पंखा",
        "LED Lights": "LED लाइट्स",
        "Water Pump / Motor": "पाण्याची मोटर",
        "Washing Machine": "वॉशिंग मशीन",
        "Induction / Coffee Machine": "इंडक्शन / कॉफी मशीन",
        "TV / Computer": "TV / कॉम्प्युटर",
      },
      tableAppliance: "उपकरण",
      tableQty: "संख्या",
      tableWatts: "वॉट / युनिट",
      tableHrs: "तास / दिवस",
      tableEstKwh: "अंदाज kWh/दिवस",
      tableRemove: "काढा",
      connectedSuffix: "W जोडलेला लोड",
      estWatts: "अंदाजित वॉट",
      yourWatts: "तुमचे मूल्य",
      emptyAppliances:
        "अजून कोणतेही उपकरण जोडलेले नाही — वरील बटनावर क्लिक करा किंवा तुमचे उपकरण टाइप करा.",
      liveBillCheckTitle: (unitCount) =>
        `लाईव्ह बिल जुळणी (${unitCount > 1 ? `${unitCount} फ्लॅट/युनिट` : "संपूर्ण इमारत"})`,
      yourAppliancesCard: "तुमची उपकरणे",
      actualBillCard: "प्रत्यक्ष बिल",
      perFlatCard: "प्रति फ्लॅट सरासरी",
      estMonthlyCard: "अंदाजित मासिक खर्च",
      acSetpointLabel: "AC चे सामान्य तापमान (ऐच्छिक)",
      maintenanceLabel: "शेवटची उपकरण सर्व्हिसिंग (ऐच्छिक)",
      maintenanceOptions: {
        serviced_recently: "अलीकडेच सर्व्हिस झाली",
        not_serviced_6m_plus: "6 महिन्यांहून अधिक सर्व्हिस नाही",
        unknown: "माहीत नाही",
      },
      noAcLabel: "AC नाही",
      skipBtn: "वगळा व फक्त बिल तपासा",
      backBtn: "मागे",
      nextBtn: "पुढे: उपकरणे जोडा",
      submitBtn: "बिल तपासा व AI विश्लेषण सुरू करा",
      submittingBtn: "बिल व उपकरणांची तपासणी सुरू आहे...",
    },
  },
  ta: {
    dashboard: {
      sampleSubtitlePrefix: "மாதிரி 6-மாத ஹோட்டல் பில்கள்",
      sampleEnteredSubtitle: "மாதிரி 6-மாத ஹோட்டல் பில்கள் (டெமோ தரவு)",
      uploadedSubtitlePrefix: "பதிவேற்றிய மின் பில்கள்",
      uploadedSubtitleFallback: "பதிவேற்றிய மின் பில்கள்",
      allReconciled: "6 மாதங்களும் துல்லியமாக பொருந்துகின்றன (0 kWh வித்தியாசம்)",
      reconciledWarning: "தரவு பொருத்த எச்சரிக்கை",
      syntheticRoomBadge: "அறை அளவிலான மதிப்பீடு (செயற்கை டெமோ)",
      roomsLabel: "அறைகள்",
      appliancesLabel: "உபகரணங்கள்",
      hourlyLabel: "மணிநேர பதிவுகள்",
      clickExhibitHint: "மூல ஆதாரத்தைப் பார்க்க எந்த [E#] பேட்ஜையும் கிளிக் செய்யவும்",
      sampleLoadedBanner:
        "6 மாத மாதிரி ஹோட்டல் பில்கள் ஏற்றப்பட்டன — அடுத்து உங்கள் கட்டிடம் பற்றி AI-யிடம் சொல்லுங்கள்",
      uploadedOnlyBanner:
        "கட்டிட அளவிலான பில்கள் மட்டும் — அடுத்து உங்கள் கட்டிடம் மற்றும் உபகரணங்கள் பற்றி AI-யிடம் சொல்லுங்கள்",
      describeInvestigateLink: "கட்டிடம் சொல்லி ஆய்வு செய் →",
      singlePeriodTitle: "ஒரே ஒரு பில் காலம் மட்டுமே உள்ளது",
      singlePeriodBody:
        "இரண்டு பில்களை ஒப்பிட்டு உயர்வின் காரணத்தை அறிய இரண்டாவது மின் பில்லை சேர்க்கவும்.",
      addAnotherPeriod: "மற்றொரு பில் சேர்",
      deepAnalysisSummary:
        "விரிவான ஆய்வைப் பார்க்க (6-மாத வரைபடம், KPIகள், கட்டணம் & பில் பட்டியல்)",
    },
    quickAnswer: {
      header: "விரைவு பதில் · உங்கள் பில் ஏன் உயர்ந்தது",
      previous: "முந்தைய பில்",
      current: "தற்போதைய பில்",
      days: "நாட்கள்",
      whereCameFrom: (amount) => `${amount} வித்தியாசம் எங்கிருந்து வந்தது`,
      accounted100: "100% கணக்கிடப்பட்டது",
      barDays: (pct) => `${pct}% நாட்கள்`,
      barDailyUse: (pct) => `${pct}% தினசரி பயன்பாடு`,
      barRate: (pct) => `${pct}% கட்டண விகிதம்`,
      billingDaysLabel: "பில் நாட்கள்",
      extraDaysNormal: "சாதாரணம் — இந்த பில் அதிக நாட்களை உள்ளடக்கியது.",
      periodLengthImpact: "பில் கால அளவின் தாக்கம்.",
      dailyUseLabel: "தினசரி மின் பயன்பாடு",
      dailyUseHigher: (pct) => `தினமும் ${pct} அதிக மின்சாரம் பயன்படுத்தப்பட்டது.`,
      dailyUseSteady: "தினசரி பயன்பாடு சீராக அல்லது குறைவாக இருந்தது.",
      rateChangeLabel: "மின் கட்டண விகித மாற்றம்",
      sameRate: "கடந்த மாதத்தைப் போலவே ஒரு யூனிட் கட்டணம்.",
      rateShifted: "ஒரு யூனிட் மின் கட்டணம் மாறியுள்ளது.",
      cluesSpotted: "கண்டறியப்பட்ட குறிப்புகள்:",
      nextPromptPrefix:
        "அடுத்து: உங்கள் கட்டிடம் மற்றும் உபகரணங்களின் தகவலைச் சொல்லி",
      nextPromptSuffix: "உயர்வு ஏன் ஏற்பட்டது என்பதை AI-யிடம் கேளுங்கள்.",
      draftSavingsPlan: "சேமிப்பு திட்டம் உருவாக்கு",
      describeAskAi: "கட்டிடம் சொல்லி AI கேட்க",
      anomalyTitles: {
        overnight_baseload_jump: "இரவு (00:00–05:00) மின் பயன்பாடு உயர்வு",
        unoccupied_ac_operation: "காலி அறைகளில் AC இயங்கியது",
        elevated_daily_consumption: "தினசரி மின் பயன்பாடு உயர்வு",
        extended_billing_period: "பில் காலம் நீண்டதாக இருந்தது",
      },
    },
    investigation: {
      subtitle: "படி 2 · உங்கள் கட்டிடம் பற்றி சொல்லி எளிய தமிழில் பதில் பெறுங்கள்",
      clickExhibitBadge:
        "துல்லிய பில் அல்லது தரவு பதிவைப் பார்க்க எந்த [E#] பேட்ஜையும் கிளிக் செய்யவும்.",
      quickAnswerTitle: "விரைவு பதில்",
      wattageCheckTitle: "உங்கள் உபகரணங்கள் & ஒரு யூனிட் வாட் சோதனை",
      explainedBadge: (pct) => `பில்லின் ${pct}% பகுதி விளக்கப்பட்டது`,
      connectedLabel: "மொத்த இணைக்கப்பட்ட லோடு:",
      perUnitLabel: "ஒரு யூனிட் / வீடு சராசரி:",
      topActionsTitle: "சேமிப்பு திட்டத்தில் சேர்க்க முக்கிய நடவடிக்கைகள்",
      selectedForPlan: (count) => `${count} தேர்ந்தெடுக்கப்பட்டது`,
      zeroCost: "₹0 செலவு",
      costPrefix: "செலவு",
      estPrefix: "மதிப்பீடு",
      inSavingsPlan: "திட்டத்தில் சேர்க்கப்பட்டது",
      addToSavingsPlan: "சேமிப்பு திட்டத்தில் சேர்",
      inspect3d: "கட்டிடத்தை 3D-யில் பார்",
      readyPrompt: "இந்தப் பரிந்துரைகளை செயல் பட்டியலாக மாற்றத் தயாரா?",
      draftMyPlan: "என் சேமிப்பு திட்டத்தை உருவாக்கு",
      deepAnalysisSummary:
        "விரிவான ஆய்வைப் பார்க்க (4 AI ஆய்வாளர்கள், சுருக்க அட்டவணை, நடவடிக்கைகள் & வரைபடம்)",
    },
    questionnaire: {
      headerTitle: "உங்கள் வணிகம் & உபகரணங்களைச் சொல்லுங்கள்",
      stepOfTwo: (step) => `படி ${step} / 2`,
      userReportedBadge: "பயனர் தகவல் ≠ மீட்டர் ஆதாரம்",
      tab1: "1. வணிகம் / கட்டிடம் பற்றி சொல்லுங்கள்",
      tab2: (count) => `2. உபகரணங்கள் சேர் & வாட் பார் (${count})`,
      businessLabel: "உங்கள் வணிகம், வீடு அல்லது கட்டிடம் என்ன?",
      businessPlaceholder:
        "எ.கா. 6-வீடு அடுக்குமாடி, 3BHK வீடு, 20-இருக்கை கஃபே, கிளினிக்...",
      quickExamples: [
        "2BHK / 3BHK வீடு",
        "அடுக்குமாடி கட்டிடம்",
        "ஹோட்டல் / விடுதி / PG",
        "உணவகம் / கஃபே",
        "அலுவலகம் / கிளினிக் / கடை",
      ],
      unitsLabel: "வீடுகள் / அறைகள் / பகுதிகள் (விருப்பம்)",
      unitsPlaceholder: "எ.கா. வீட்டிற்கு 1, அறைகளுக்கு 6",
      unitsHint: "ஒரு வீடு/யூனிட் சராசரி வாட் & kWh கணக்கிட உதவும்.",
      situationLabel: "இந்த மாதம் என்ன மாறியது? உங்கள் வார்த்தைகளில் எழுதுங்கள்",
      situationPlaceholder:
        "இயங்கும் நேரம், தளங்கள்/அறைகள், புதிய இயந்திரங்கள் அல்லது அசாதாரண மாற்றங்களை எழுதுங்கள்...",
      quickTagsLabel: "விருப்பக் குறிச்சொற்கள் (என்ன மாறியது?)",
      periodChanges: {
        increased_occupancy: "விருந்தினர்கள் / ஆட்கள் அதிகரிப்பு",
        longer_operating_hours: "அதிக நேரம் இயக்கப்பட்டது",
        seasonal_heat_ac: "வெயில் / அதிக AC பயன்பாடு",
        new_appliances_added: "புதிய உபகரணங்கள் சேர்க்கப்பட்டன",
        tariff_rate_revision: "மின் கட்டண விகித மாற்றம்",
        event_maintenance_activity: "நிகழ்வு / பராமரிப்பு பணி",
        nothing_changed: "எதுவும் மாறவில்லை",
        not_sure: "உறுதியாக தெரியவில்லை",
      },
      addEquipmentTitle: "எந்த உபகரணத்தையும் சேர்க்கவும்",
      leaveBlankHint: "தானியங்கி மதிப்பீட்டிற்கு வாட் & மணிநேரத்தை காலியாக விடவும்",
      appliancePlaceholder: "எ.கா. Split AC, காபி மெஷின், தண்ணீர் பம்ப்...",
      qtyPlaceholder: "எண்ணிக்கை",
      wattsPlaceholder: "வாட் (விருப்பம்)",
      hrsPlaceholder: "மணி/நாள்",
      quickChips: {
        "Split AC (1.5T)": "Split AC (1.5T)",
        "Geyser / Water Heater": "கீசர் / வாட்டர் ஹீட்டர்",
        Refrigerator: "பிரிட்ஜ்",
        "Deep Freezer": "டீப் ஃப்ரீசர்",
        "Ceiling Fan": "மின்விசிறி",
        "LED Lights": "LED விளக்குகள்",
        "Water Pump / Motor": "தண்ணீர் பம்ப்",
        "Washing Machine": "வாஷிங் மெஷின்",
        "Induction / Coffee Machine": "இண்டக்ஷன் / காபி மெஷின்",
        "TV / Computer": "TV / கணினி",
      },
      tableAppliance: "உபகரணம்",
      tableQty: "எண்ணிக்கை",
      tableWatts: "வாட் / யூனிட்",
      tableHrs: "மணி / நாள்",
      tableEstKwh: "மதிப்பீடு kWh/நாள்",
      tableRemove: "நீக்கு",
      connectedSuffix: "W இணைக்கப்பட்ட லோடு",
      estWatts: "மதிப்பிடப்பட்ட வாட்",
      yourWatts: "உங்கள் மதிப்பு",
      emptyAppliances:
        "இன்னும் உபகரணம் சேர்க்கவில்லை — மேலுள்ள பொத்தானைத் தட்டவும் அல்லது உங்கள் உபகரணத்தை உள்ளிடவும்.",
      liveBillCheckTitle: (unitCount) =>
        `நேரடி பில் ஒப்பீடு (${unitCount > 1 ? `${unitCount} வீடு/யூனிட்` : "முழு கட்டிடம்"})`,
      yourAppliancesCard: "உங்கள் உபகரணங்கள்",
      actualBillCard: "உண்மையான பில்",
      perFlatCard: "ஒரு யூனிட் சராசரி",
      estMonthlyCard: "மதிப்பிடப்பட்ட மாதாந்திர செலவு",
      acSetpointLabel: "சாதாரண AC வெப்பநிலை (விருப்பம்)",
      maintenanceLabel: "கடைசி பராமரிப்பு (விருப்பம்)",
      maintenanceOptions: {
        serviced_recently: "சமீபத்தில் சர்வீஸ் செய்யப்பட்டது",
        not_serviced_6m_plus: "6 மாதத்திற்கு மேல் சர்வீஸ் இல்லை",
        unknown: "தெரியவில்லை",
      },
      noAcLabel: "AC இல்லை",
      skipBtn: "தவிர்த்து பில்லை மட்டும் பார்",
      backBtn: "பின்",
      nextBtn: "அடுத்து: உபகரணங்கள் சேர்",
      submitBtn: "பில் சரிபார்த்து AI ஆய்வு இயக்கு",
      submittingBtn: "பில் & உபகரணங்கள் சரிபார்க்கப்படுகிறது...",
    },
  },
};
