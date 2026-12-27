import type { SummaryLang } from "./summary-strings";

export interface SavingsTwinStrings {
  savings: {
    activeUploadedRoom: string;
    activeCustomBuilding: string;
    activeCustomDevices: string;
    buildingLevelCsvMode: string;
    addCustomDevice: string;
    modelledLabel: string;
    latestUploadedLabel: string;
    dailyAvgLabel: string;
    activeRateLabel: string;
    estimatorTitle: string;
    estimatorDesc: (label: string, dailyKwh: number, rate: number) => string;
    dailyUseCut: (pct: number) => string;
    savesKwh: (kwh: string) => string;
    addEquipmentOptional: string;
    switchToHotelDemo: string;
    practicalWaysTitle: string;
    basedOnData: (label: string) => string;
    zeroCost: string;
    costPrefix: string;
    estSavingsLabel: string;
    applyBtn: string;
    undoBtn: string;
    advancedSummary: string;
  };
  plan: {
    title: string;
    selectZeroCost: string;
    exportMd: string;
    monthlyGoal: string;
    ofTarget: (pct: number) => string;
    goalMetNote: (amount: string) => string;
    goalPendingNote: (amount: string) => string;
    current30d: string;
    afterPlanEst: string;
    billReduction: (pct: number) => string;
    estSavings: string;
    investmentPayback: string;
    selectActionsHint: string;
    selectedCount: (selected: number, total: number) => string;
    addOwnAction: string;
    finalizeReport: (count: number) => string;
    actionTitleLabel: string;
    actionTitlePlaceholder: string;
    costLabel: string;
    savingsLabel: string;
    noteLabel: string;
    notePlaceholder: string;
    cancelBtn: string;
    addBtn: string;
  };
  twin: {
    uploadedRoomBadge: string;
    customModelBadge: string;
    syntheticBadge: string;
    showingDemoRef: string;
    roomsUnit: string;
    floorsUnit: string;
    addDevice: string;
    roomsCount: (count: number) => string;
    expectedGapTitle: (label: string) => string;
    modelledWord: string;
    actualBillWord: string;
    unexplainedWord: string;
    restoreDemoHotel: string;
    lowUsage: string;
    moderateUsage: string;
    highUsage: string;
    simulatedReduction: string;
    dragRotateZoom: string;
    csvNoModelBadge: string;
    csvNoModelTitle: string;
    csvNoModelDesc: string;
    backToOverview: string;
    goToInvestigation: string;
    configureCustomOptional: string;
  };
  inspector: {
    emptyTitle: string;
    emptyDesc: string;
    floorLabel: string;
    acDeluxe: string;
    nonAc: string;
    roomLabel: string;
    occupancyLabel: string;
    occupied: string;
    unoccupied: string;
    statusLabel: string;
    baselinePerDay: string;
    simulatedPerDay: string;
    estSavingsPrefix: string;
    projectionSuffix: string;
    wallClockNote: (wallHrs: number, effHrs: number) => string;
    restoreAcBtn: string;
    shutdownAcBtn: string;
    compressorHrs: string;
    hrsUnit: string;
    setpointShift: string;
    beeNote: (pct: number) => string;
    quickCompareAc: string;
    existingOption: string;
    nonAcNote: string;
    ceilingFanUpgrade: string;
    resetRoom: (roomNumber: string) => string;
    footerNote: string;
  };
  reportExtra: {
    stepSubtitle: string;
  };
}

export const SAVINGS_TWIN_STRINGS: Record<SummaryLang, SavingsTwinStrings> = {
  en: {
    savings: {
      activeUploadedRoom: "Active Model: Uploaded Room CSV",
      activeCustomBuilding: "Active Model: Custom Building",
      activeCustomDevices: "Active Model: Custom Devices",
      buildingLevelCsvMode: "Building-Level CSV Mode",
      addCustomDevice: "Add Custom Device",
      modelledLabel: "Modelled (30d",
      latestUploadedLabel: "Latest Uploaded Bill",
      dailyAvgLabel: "Daily Avg",
      activeRateLabel: "Active Rate",
      estimatorTitle: "Quick Monthly Savings Estimator (Based on Your Uploaded Bills)",
      estimatorDesc: (label, dailyKwh, rate) =>
        `Your latest bill (${label}) averages ${dailyKwh} kWh/day at ₹${rate}/kWh. Test how much a realistic daily usage cut saves you per month, or add specific equipment below:`,
      dailyUseCut: (pct) => `-${pct}% Daily Use`,
      savesKwh: (kwh) => `Saves ${kwh} kWh/mo`,
      addEquipmentOptional: "Add Your Equipment (Optional)",
      switchToHotelDemo: "Switch to Hotel Demo",
      practicalWaysTitle: "Practical Ways to Save Money",
      basedOnData: (label) => `Based on Your ${label} Data`,
      zeroCost: "₹0 Cost",
      costPrefix: "Cost",
      estSavingsLabel: "Est. Savings",
      applyBtn: "Apply",
      undoBtn: "Undo",
      advancedSummary: "Advanced What-If Sliders, Budget Tiers & Appliance Upgrade Table",
    },
    plan: {
      title: "Draft Your Savings Plan",
      selectZeroCost: "Select All ₹0 Quick Wins",
      exportMd: "Export Plan (.MD)",
      monthlyGoal: "Monthly Savings Goal",
      ofTarget: (pct) => `${pct}% of target`,
      goalMetNote: (amount) =>
        `Goal met! Selected actions save an estimated ${amount}/mo.`,
      goalPendingNote: (amount) =>
        `Check off actions below to reach your ${amount}/mo target.`,
      current30d: "Current (30d)",
      afterPlanEst: "After Plan (Est.)",
      billReduction: (pct) => `-${pct}% bill`,
      estSavings: "Est. Savings",
      investmentPayback: "Investment / Payback",
      selectActionsHint: "Select actions",
      selectedCount: (selected, total) => `${selected}/${total} SELECTED`,
      addOwnAction: "Add Your Own Action to Plan",
      finalizeReport: (count) => `Finalize in Audit Report (${count} Selected)`,
      actionTitleLabel: "Action Title *",
      actionTitlePlaceholder: "e.g. Put timer on lobby signboard",
      costLabel: "Cost (₹)",
      savingsLabel: "Est. Savings (₹/mo)",
      noteLabel: "Note (Opt)",
      notePlaceholder: "e.g. Off 11pm–6am",
      cancelBtn: "Cancel",
      addBtn: "Add to Plan",
    },
    twin: {
      uploadedRoomBadge: "Uploaded Room Submeter Data",
      customModelBadge: "User-Configured Modelled Estimate",
      syntheticBadge: "Modelled Room-Level Estimates (Synthetic)",
      showingDemoRef: "Showing Hotel Demo 3D Reference — Build Yours →",
      roomsUnit: "Rooms",
      floorsUnit: "Floors",
      addDevice: "Add Device",
      roomsCount: (count) => `${count} rooms`,
      expectedGapTitle: (label) => `Expected vs Actual Gap (${label}):`,
      modelledWord: "Modelled",
      actualBillWord: "vs Actual Bill",
      unexplainedWord: "unexplained",
      restoreDemoHotel: "Restore Demo Hotel",
      lowUsage: "Low Usage",
      moderateUsage: "Moderate Usage",
      highUsage: "High Usage (Heat Peak)",
      simulatedReduction: "Simulated Reduction",
      dragRotateZoom: "Drag to rotate · Scroll to zoom",
      csvNoModelBadge: "Uploaded Bill CSV · Building-Level Only",
      csvNoModelTitle: "No 3D Building Model Needed",
      csvNoModelDesc:
        "You uploaded whole-building electricity bills (for example, a restaurant, office, retail shop, or hostel). WattWise does not assume a 3D hotel or predefined ACs for your data.",
      backToOverview: "Back to Overview",
      goToInvestigation: "Go to AI Investigation",
      configureCustomOptional: "Configure Custom Building (Optional)",
    },
    inspector: {
      emptyTitle: "Select a Room to Inspect",
      emptyDesc:
        "Click any room block in 3D/2D to view its electricity heat map level and test schedule changes.",
      floorLabel: "Floor",
      acDeluxe: "AC Deluxe",
      nonAc: "Standard Non-AC",
      roomLabel: "Room",
      occupancyLabel: "Occupancy",
      occupied: "Occupied",
      unoccupied: "Unoccupied",
      statusLabel: "Status",
      baselinePerDay: "Baseline / Day",
      simulatedPerDay: "Simulated / Day",
      estSavingsPrefix: "Est. Savings:",
      projectionSuffix: "(projection)",
      wallClockNote: (wallHrs, effHrs) =>
        `Modelled wall-clock ON: ~${wallHrs} hrs/day (${effHrs} effective compressor hrs)`,
      restoreAcBtn: "AC Shut Down (Restore AC)",
      shutdownAcBtn: "Simulate AC Shutdown",
      compressorHrs: "AC Compressor Hrs / Day",
      hrsUnit: "hrs",
      setpointShift: "Setpoint Shift (°C warmer)",
      beeNote: (pct) =>
        `BEE guidance: ~${pct}% cooling reduction per +1°C toward 24°C (editable assumption).`,
      quickCompareAc: "Quick Compare AC Replacement",
      existingOption: "Existing",
      nonAcNote: "Non-AC room — fan, LEDs, and TV only.",
      ceilingFanUpgrade: "Ceiling Fan Upgrade",
      resetRoom: (roomNumber) => `Reset Room ${roomNumber}`,
      footerNote:
        "Modelled Room-Level Estimates (Synthetic). Simulation updates run locally with zero AI calls.",
    },
    reportExtra: {
      stepSubtitle: "Step 5 · Executive Summary & Exportable Report",
    },
  },
  hi: {
    savings: {
      activeUploadedRoom: "सक्रिय मॉडल: अपलोड किया गया कमरा CSV",
      activeCustomBuilding: "सक्रिय मॉडल: कस्टम बिल्डिंग",
      activeCustomDevices: "सक्रिय मॉडल: कस्टम उपकरण",
      buildingLevelCsvMode: "बिल्डिंग स्तर CSV मोड",
      addCustomDevice: "नया उपकरण जोड़ें",
      modelledLabel: "मूल (30 दिन",
      latestUploadedLabel: "ताज़ा अपलोड बिल",
      dailyAvgLabel: "दैनिक औसत",
      activeRateLabel: "सक्रिय दर",
      estimatorTitle: "त्वरित मासिक बचत अनुमान (आपके अपलोड बिल के आधार पर)",
      estimatorDesc: (label, dailyKwh, rate) =>
        `आपके ताज़ा बिल (${label}) में औसत ${dailyKwh} kWh/दिन और ₹${rate}/kWh दर है। रोज़ाना खपत कम करने से संभावित मासिक बचत देखें या नीचे अपने उपकरण जोड़ें:`,
      dailyUseCut: (pct) => `-${pct}% दैनिक खपत`,
      savesKwh: (kwh) => `${kwh} kWh/माह बचत`,
      addEquipmentOptional: "अपने उपकरण जोड़ें (वैकल्पिक)",
      switchToHotelDemo: "होटल डेमो पर लौटें",
      practicalWaysTitle: "बिजली खर्च कम करने के व्यावहारिक उपाय",
      basedOnData: (label) => `${label} डेटा पर आधारित`,
      zeroCost: "₹0 खर्च",
      costPrefix: "लागत",
      estSavingsLabel: "अनुमानित बचत",
      applyBtn: "लागू करें",
      undoBtn: "हटाएं",
      advancedSummary:
        "एडवांस स्लाइडर, बजट योजनाएं और उपकरण तुलना तालिका देखें",
    },
    plan: {
      title: "अपनी बचत योजना बनाएं",
      selectZeroCost: "सभी ₹0 खर्च वाले उपाय चुनें",
      exportMd: "योजना डाउनलोड (.MD)",
      monthlyGoal: "मासिक बचत लक्ष्य",
      ofTarget: (pct) => `लक्ष्य का ${pct}%`,
      goalMetNote: (amount) =>
        `लक्ष्य पूरा हुआ! चुने गए उपाय अनुमानतः ${amount}/माह बचा सकते हैं।`,
      goalPendingNote: (amount) =>
        `${amount}/माह का लक्ष्य पाने के लिए नीचे उपाय चुनें।`,
      current30d: "वर्तमान (30 दिन)",
      afterPlanEst: "योजना के बाद (अनुमान)",
      billReduction: (pct) => `-${pct}% बिल`,
      estSavings: "अनुमानित बचत",
      investmentPayback: "लागत / वसूली समय",
      selectActionsHint: "उपाय चुनें",
      selectedCount: (selected, total) => `${selected}/${total} चयनित`,
      addOwnAction: "योजना में अपना उपाय जोड़ें",
      finalizeReport: (count) => `ऑडिट रिपोर्ट में अंतिम रूप दें (${count} चयनित)`,
      actionTitleLabel: "उपाय का नाम *",
      actionTitlePlaceholder: "जैसे: लॉबी साइनबोर्ड पर टाइमर लगाएं",
      costLabel: "लागत (₹)",
      savingsLabel: "अनुमानित बचत (₹/माह)",
      noteLabel: "नोट (वैकल्पिक)",
      notePlaceholder: "जैसे: रात 11–सुबह 6 बंद",
      cancelBtn: "रद्द करें",
      addBtn: "योजना में जोड़ें",
    },
    twin: {
      uploadedRoomBadge: "अपलोड किया गया कमरा सब-मीटर डेटा",
      customModelBadge: "उपयोगकर्ता द्वारा बनाई गई बिल्डिंग (अनुमान)",
      syntheticBadge: "कमरा-स्तरीय अनुमान (सिंथेटिक डेमो)",
      showingDemoRef: "होटल डेमो 3D संदर्भ दिख रहा है — अपनी बिल्डिंग बनाएं →",
      roomsUnit: "कमरे",
      floorsUnit: "मंज़िलें",
      addDevice: "उपकरण जोड़ें",
      roomsCount: (count) => `${count} कमरे`,
      expectedGapTitle: (label) => `अनुमान बनाम असली बिल अंतर (${label}):`,
      modelledWord: "अनुमानित",
      actualBillWord: "बनाम असली बिल",
      unexplainedWord: "अस्पष्ट अंतर",
      restoreDemoHotel: "डेमो होटल वापस लाएं",
      lowUsage: "कम उपयोग",
      moderateUsage: "मध्यम उपयोग",
      highUsage: "उच्च उपयोग (हीट पीक)",
      simulatedReduction: "सिम्युलेटेड बचत",
      dragRotateZoom: "घुमाने के लिए खींचें · ज़ूम के लिए स्क्रॉल करें",
      csvNoModelBadge: "अपलोड बिल CSV · केवल बिल्डिंग स्तर",
      csvNoModelTitle: "3D बिल्डिंग मॉडल आवश्यक नहीं है",
      csvNoModelDesc:
        "आपने पूरी बिल्डिंग के बिजली बिल अपलोड किए हैं। WattWise आपके डेटा पर किसी होटल या पहले से तय AC का अनुमान नहीं लगाता।",
      backToOverview: "सारांश पर वापस जाएं",
      goToInvestigation: "AI जांच पर जाएं",
      configureCustomOptional: "कस्टम बिल्डिंग बनाएं (वैकल्पिक)",
    },
    inspector: {
      emptyTitle: "जांचने के लिए कमरा चुनें",
      emptyDesc:
        "किसी भी कमरे पर क्लिक करके उसकी बिजली हीटमैप स्थिति देखें और शेड्यूल बदलाव आज़माएं।",
      floorLabel: "मंज़िल",
      acDeluxe: "AC डीलक्स",
      nonAc: "सामान्य नॉन-AC",
      roomLabel: "कमरा",
      occupancyLabel: "स्थिति (उपस्थिति)",
      occupied: "मेहमान हैं (भरा)",
      unoccupied: "खाली",
      statusLabel: "बिजली स्तर",
      baselinePerDay: "सामान्य / दिन",
      simulatedPerDay: "सिम्युलेटेड / दिन",
      estSavingsPrefix: "अनुमानित बचत:",
      projectionSuffix: "(अनुमान)",
      wallClockNote: (wallHrs, effHrs) =>
        `अनुमानित AC चालू समय: ~${wallHrs} घंटे/दिन (${effHrs} प्रभावी कंप्रेसर घंटे)`,
      restoreAcBtn: "AC बंद है (दोबारा चालू करें)",
      shutdownAcBtn: "AC बंद करके जांचें",
      compressorHrs: "AC कंप्रेसर घंटे / दिन",
      hrsUnit: "घंटे",
      setpointShift: "तापमान बढ़ाएं (°C गर्म)",
      beeNote: (pct) =>
        `BEE मार्गदर्शन: 24°C की ओर प्रति +1°C पर ~${pct}% कूलिंग बचत (संपादन योग्य अनुमान)।`,
      quickCompareAc: "AC अपग्रेड तुलना",
      existingOption: "वर्तमान",
      nonAcNote: "नॉन-AC कमरा — केवल पंखा, LED और TV।",
      ceilingFanUpgrade: "पंखा अपग्रेड (BLDC)",
      resetRoom: (roomNumber) => `कमरा ${roomNumber} रीसेट करें`,
      footerNote:
        "कमरा-स्तरीय अनुमान (सिंथेटिक डेमो)। सभी सिम्युलेशन बिना AI कॉल के स्थानीय रूप से चलते हैं।",
    },
    reportExtra: {
      stepSubtitle: "चरण 5 · कार्यकारी सारांश और डाउनलोड योग्य रिपोर्ट",
    },
  },
};
