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
  mr: {
    savings: {
      activeUploadedRoom: "सक्रिय मॉडेल: अपलोड केलेली खोली CSV",
      activeCustomBuilding: "सक्रिय मॉडेल: कस्टम इमारत",
      activeCustomDevices: "सक्रिय मॉडेल: कस्टम उपकरणे",
      buildingLevelCsvMode: "इमारत-स्तरीय CSV मोड",
      addCustomDevice: "नवीन उपकरण जोडा",
      modelledLabel: "मूळ (30 दिवस",
      latestUploadedLabel: "ताजे अपलोड बिल",
      dailyAvgLabel: "दैनिक सरासरी",
      activeRateLabel: "सक्रिय दर",
      estimatorTitle: "त्वरित मासिक बचत अंदाज (तुमच्या अपलोड बिलावर आधारित)",
      estimatorDesc: (label, dailyKwh, rate) =>
        `तुमच्या ताज्या बिलात (${label}) सरासरी ${dailyKwh} kWh/दिवस व ₹${rate}/kWh दर आहे. दैनिक वापर कमी केल्यास संभाव्य मासिक बचत पहा किंवा खालील उपकरणे जोडा:`,
      dailyUseCut: (pct) => `-${pct}% दैनिक वापर`,
      savesKwh: (kwh) => `${kwh} kWh/महिना बचत`,
      addEquipmentOptional: "तुमची उपकरणे जोडा (ऐच्छिक)",
      switchToHotelDemo: "हॉटेल डेमोकडे परत",
      practicalWaysTitle: "वीज खर्च कमी करण्याचे व्यावहारिक उपाय",
      basedOnData: (label) => `${label} डेटावर आधारित`,
      zeroCost: "₹0 खर्च",
      costPrefix: "खर्च",
      estSavingsLabel: "अंदाजित बचत",
      applyBtn: "लागू करा",
      undoBtn: "काढा",
      advancedSummary:
        "प्रगत स्लायडर, बजेट योजना आणि उपकरण तुलना तक्ता पहा",
    },
    plan: {
      title: "तुमची बचत योजना तयार करा",
      selectZeroCost: "सर्व ₹0 खर्चाचे उपाय निवडा",
      exportMd: "योजना डाउनलोड (.MD)",
      monthlyGoal: "मासिक बचत ध्येय",
      ofTarget: (pct) => `ध्येयाच्या ${pct}%`,
      goalMetNote: (amount) =>
        `ध्येय पूर्ण! निवडलेले उपाय अंदाजे ${amount}/महिना वाचवू शकतात.`,
      goalPendingNote: (amount) =>
        `${amount}/महिना ध्येय गाठण्यासाठी खालील उपाय निवडा.`,
      current30d: "सध्याचे (30 दिवस)",
      afterPlanEst: "योजनेनंतर (अंदाज)",
      billReduction: (pct) => `-${pct}% बिल`,
      estSavings: "अंदाजित बचत",
      investmentPayback: "खर्च / परतावा कालावधी",
      selectActionsHint: "उपाय निवडा",
      selectedCount: (selected, total) => `${selected}/${total} निवडले`,
      addOwnAction: "योजनेत तुमचा स्वतःचा उपाय जोडा",
      finalizeReport: (count) => `ऑडिट अहवालात अंतिम करा (${count} निवडले)`,
      actionTitleLabel: "उपायाचे नाव *",
      actionTitlePlaceholder: "उदा. लॉबी साइनबोर्डवर टायमर लावा",
      costLabel: "खर्च (₹)",
      savingsLabel: "अंदाजित बचत (₹/महिना)",
      noteLabel: "नोंद (ऐच्छिक)",
      notePlaceholder: "उदा. रात्री 11–सकाळी 6 बंद",
      cancelBtn: "रद्द करा",
      addBtn: "योजनेत जोडा",
    },
    twin: {
      uploadedRoomBadge: "अपलोड केलेला खोली सब-मीटर डेटा",
      customModelBadge: "वापरकर्त्याने तयार केलेली इमारत (अंदाज)",
      syntheticBadge: "खोली-स्तरीय अंदाज (सिंथेटिक डेमो)",
      showingDemoRef: "हॉटेल डेमो 3D संदर्भ दिसत आहे — तुमची इमारत तयार करा →",
      roomsUnit: "खोल्या",
      floorsUnit: "मजले",
      addDevice: "उपकरण जोडा",
      roomsCount: (count) => `${count} खोल्या`,
      expectedGapTitle: (label) => `अंदाज विरुद्ध प्रत्यक्ष बिल फरक (${label}):`,
      modelledWord: "अंदाजित",
      actualBillWord: "विरुद्ध प्रत्यक्ष बिल",
      unexplainedWord: "अस्पष्ट फरक",
      restoreDemoHotel: "डेमो हॉटेल परत आणा",
      lowUsage: "कमी वापर",
      moderateUsage: "मध्यम वापर",
      highUsage: "उच्च वापर (हीट पीक)",
      simulatedReduction: "सिम्युलेटेड बचत",
      dragRotateZoom: "फिरवण्यासाठी ड्रॅग करा · झूमसाठी स्क्रॉल करा",
      csvNoModelBadge: "अपलोड बिल CSV · फक्त इमारत स्तर",
      csvNoModelTitle: "3D इमारत मॉडेलची गरज नाही",
      csvNoModelDesc:
        "तुम्ही संपूर्ण इमारतीची वीज बिले अपलोड केली आहेत. WattWise तुमच्या डेटावर कोणत्याही हॉटेलचा किंवा AC चा अंदाज बांधत नाही.",
      backToOverview: "सारांशाकडे परत",
      goToInvestigation: "AI तपासणीकडे जा",
      configureCustomOptional: "कस्टम इमारत तयार करा (ऐच्छिक)",
    },
    inspector: {
      emptyTitle: "तपासण्यासाठी खोली निवडा",
      emptyDesc:
        "कोणत्याही खोलीवर क्लिक करून तिचा वीज हीटमॅप पहा आणि वेळापत्रक बदलून तपासा.",
      floorLabel: "मजला",
      acDeluxe: "AC डीलक्स",
      nonAc: "सामान्य नॉन-AC",
      roomLabel: "खोली",
      occupancyLabel: "स्थिती",
      occupied: "पाहुणे आहेत",
      unoccupied: "रिकामी",
      statusLabel: "वीज स्तर",
      baselinePerDay: "सामान्य / दिवस",
      simulatedPerDay: "सिम्युलेटेड / दिवस",
      estSavingsPrefix: "अंदाजित बचत:",
      projectionSuffix: "(अंदाज)",
      wallClockNote: (wallHrs, effHrs) =>
        `अंदाजित AC चालू वेळ: ~${wallHrs} तास/दिवस (${effHrs} प्रभावी कॉम्प्रेसर तास)`,
      restoreAcBtn: "AC बंद आहे (पुन्हा चालू करा)",
      shutdownAcBtn: "AC बंद करून तपासा",
      compressorHrs: "AC कॉम्प्रेसर तास / दिवस",
      hrsUnit: "तास",
      setpointShift: "तापमान वाढवा (°C गरम)",
      beeNote: (pct) =>
        `BEE मार्गदर्शन: 24°C कडे प्रति +1°C ला ~${pct}% कूलिंग बचत (बदलता येणारा अंदाज).`,
      quickCompareAc: "AC अपग्रेड तुलना",
      existingOption: "सध्याचे",
      nonAcNote: "नॉन-AC खोली — फक्त पंखा, LED आणि TV.",
      ceilingFanUpgrade: "पंखा अपग्रेड (BLDC)",
      resetRoom: (roomNumber) => `खोली ${roomNumber} रीसेट करा`,
      footerNote:
        "खोली-स्तरीय अंदाज (सिंथेटिक डेमो). सर्व सिम्युलेशन AI कॉलशिवाय स्थानिक पातळीवर चालतात.",
    },
    reportExtra: {
      stepSubtitle: "टप्पा 5 · कार्यकारी सारांश आणि डाउनलोड करण्यायोग्य अहवाल",
    },
  },
  ta: {
    savings: {
      activeUploadedRoom: "செயலில் உள்ள மாதிரி: அறை CSV",
      activeCustomBuilding: "செயலில் உள்ள மாதிரி: தனிப்பயன் கட்டிடம்",
      activeCustomDevices: "செயலில் உள்ள மாதிரி: தனிப்பயன் உபகரணங்கள்",
      buildingLevelCsvMode: "கட்டிட அளவு CSV முறை",
      addCustomDevice: "புதிய உபகரணம் சேர்",
      modelledLabel: "அசல் (30 நாள்",
      latestUploadedLabel: "சமீபத்திய பில்",
      dailyAvgLabel: "தினசரி சராசரி",
      activeRateLabel: "செயலில் உள்ள விகிதம்",
      estimatorTitle: "விரைவு மாதாந்திர சேமிப்பு மதிப்பீடு (உங்கள் பில் அடிப்படையில்)",
      estimatorDesc: (label, dailyKwh, rate) =>
        `உங்கள் சமீபத்திய பில் (${label}) சராசரியாக ${dailyKwh} kWh/நாள் மற்றும் ₹${rate}/kWh விகிதம் கொண்டுள்ளது. தினசரி பயன்பாட்டைக் குறைத்தால் கிடைக்கும் சேமிப்பைப் பார்க்கவும்:`,
      dailyUseCut: (pct) => `-${pct}% தினசரி பயன்பாடு`,
      savesKwh: (kwh) => `${kwh} kWh/மாதம் சேமிப்பு`,
      addEquipmentOptional: "உபகரணங்களை சேர் (விருப்பம்)",
      switchToHotelDemo: "ஹோட்டல் டெமோவுக்கு மாறு",
      practicalWaysTitle: "பணம் சேமிக்கும் நடைமுறை வழிகள்",
      basedOnData: (label) => `${label} தரவின் அடிப்படையில்`,
      zeroCost: "₹0 செலவு",
      costPrefix: "செலவு",
      estSavingsLabel: "மதிப்பிடப்பட்ட சேமிப்பு",
      applyBtn: "பயன்படுத்து",
      undoBtn: "நீக்கு",
      advancedSummary:
        "மேம்பட்ட ஸ்லைடர்கள், பட்ஜெட் திட்டங்கள் & உபகரண ஒப்பீட்டு அட்டவணை",
    },
    plan: {
      title: "உங்கள் சேமிப்பு திட்டத்தை உருவாக்குங்கள்",
      selectZeroCost: "அனைத்து ₹0 செலவில்லா வழிகளையும் தேர்ந்தெடு",
      exportMd: "திட்டம் பதிவிறக்கு (.MD)",
      monthlyGoal: "மாதாந்திர சேமிப்பு இலக்கு",
      ofTarget: (pct) => `இலக்கில் ${pct}%`,
      goalMetNote: (amount) =>
        `இலக்கு எட்டப்பட்டது! தேர்ந்தெடுத்த நடவடிக்கைகள் மாதம் ~${amount} சேமிக்கலாம்.`,
      goalPendingNote: (amount) =>
        `மாதம் ${amount} இலக்கை அடைய கீழே நடவடிக்கைகளை தேர்ந்தெடுக்கவும்.`,
      current30d: "தற்போதைய (30 நாள்)",
      afterPlanEst: "திட்டத்திற்குப் பிறகு (மதிப்பீடு)",
      billReduction: (pct) => `-${pct}% பில்`,
      estSavings: "மதிப்பிடப்பட்ட சேமிப்பு",
      investmentPayback: "செலவு / மீட்பு காலம்",
      selectActionsHint: "நடவடிக்கைகளை தேர்ந்தெடு",
      selectedCount: (selected, total) => `${selected}/${total} தேர்ந்தெடுக்கப்பட்டது`,
      addOwnAction: "உங்கள் சொந்த நடவடிக்கையை சேர்",
      finalizeReport: (count) => `தணிக்கை அறிக்கையில் இறுதி செய் (${count} தேர்வு)`,
      actionTitleLabel: "நடவடிக்கை தலைப்பு *",
      actionTitlePlaceholder: "எ.கா. வரவேற்பறை பலகைக்கு டைமர் அமைக்கவும்",
      costLabel: "செலவு (₹)",
      savingsLabel: "மதிப்பிடப்பட்ட சேமிப்பு (₹/மாதம்)",
      noteLabel: "குறிப்பு (விருப்பம்)",
      notePlaceholder: "எ.கா. இரவு 11–காலை 6 அணை",
      cancelBtn: "ரத்து செய்",
      addBtn: "திட்டத்தில் சேர்",
    },
    twin: {
      uploadedRoomBadge: "பதிவேற்றிய அறை சப்-மீட்டர் தரவு",
      customModelBadge: "பயனர் அமைத்த கட்டிட மதிப்பீடு",
      syntheticBadge: "அறை அளவிலான மதிப்பீடு (செயற்கை டெமோ)",
      showingDemoRef: "ஹோட்டல் டெமோ 3D காட்சி — உங்களுடையதை உருவாக்கவும் →",
      roomsUnit: "அறைகள்",
      floorsUnit: "தளங்கள்",
      addDevice: "உபகரணம் சேர்",
      roomsCount: (count) => `${count} அறைகள்`,
      expectedGapTitle: (label) => `எதிர்பார்ப்பு vs உண்மையான பில் இடைவெளி (${label}):`,
      modelledWord: "மதிப்பீடு",
      actualBillWord: "vs உண்மையான பில்",
      unexplainedWord: "விளக்கப்படாதது",
      restoreDemoHotel: "டெமோ ஹோட்டலை மீட்டமை",
      lowUsage: "குறைந்த பயன்பாடு",
      moderateUsage: "மிதமான பயன்பாடு",
      highUsage: "அதிக பயன்பாடு (வெப்ப உச்சம்)",
      simulatedReduction: "சிமுலேட்டட் குறைப்பு",
      dragRotateZoom: "சுற்ற இழுக்கவும் · பெரிதாக்க ஸ்க்ரோல் செய்யவும்",
      csvNoModelBadge: "பதிவேற்றிய பில் CSV · கட்டிட அளவு மட்டும்",
      csvNoModelTitle: "3D கட்டிட மாதிரி தேவையில்லை",
      csvNoModelDesc:
        "நீங்கள் முழு கட்டிட மின் பில்களை பதிவேற்றியுள்ளீர்கள். WattWise உங்கள் தரவிற்கு எந்த ஹோட்டலையோ AC-யையோ தானாகக் கற்பனை செய்யாது.",
      backToOverview: "சுருக்கத்திற்கு திரும்பு",
      goToInvestigation: "AI ஆய்வுக்கு செல்",
      configureCustomOptional: "தனிப்பயன் கட்டிடம் அமை (விருப்பம்)",
    },
    inspector: {
      emptyTitle: "ஆய்வு செய்ய அறையை தேர்ந்தெடுக்கவும்",
      emptyDesc:
        "எந்த அறையையும் கிளிக் செய்து அதன் மின் வெப்ப வரைபடத்தைப் பார்த்து அட்டவணை மாற்றங்களை சோதிக்கவும்.",
      floorLabel: "தளம்",
      acDeluxe: "AC டீலக்ஸ்",
      nonAc: "சாதாரண Non-AC",
      roomLabel: "அறை",
      occupancyLabel: "நிலை",
      occupied: "பயன்பாட்டில் உள்ளது",
      unoccupied: "காலி",
      statusLabel: "மின் நிலை",
      baselinePerDay: "வழக்கம் / நாள்",
      simulatedPerDay: "சிமுலேட்டட் / நாள்",
      estSavingsPrefix: "மதிப்பிடப்பட்ட சேமிப்பு:",
      projectionSuffix: "(மதிப்பீடு)",
      wallClockNote: (wallHrs, effHrs) =>
        `AC இயங்கும் நேரம்: ~${wallHrs} மணி/நாள் (${effHrs} செயல்திறன் கம்ப்ரசர் மணி)`,
      restoreAcBtn: "AC அணைந்துள்ளது (மீண்டும் இயக்கு)",
      shutdownAcBtn: "AC அணைத்து சோதி",
      compressorHrs: "AC கம்ப்ரசர் மணி / நாள்",
      hrsUnit: "மணி",
      setpointShift: "வெப்பநிலை உயர்வு (°C)",
      beeNote: (pct) =>
        `BEE வழிகாட்டல்: 24°C நோக்கி +1°C-க்கு ~${pct}% குளிரூட்டல் சேமிப்பு (திருத்தக்கூடிய மதிப்பீடு).`,
      quickCompareAc: "AC மாற்று ஒப்பீடு",
      existingOption: "தற்போதையது",
      nonAcNote: "Non-AC அறை — மின்விசிறி, LED மற்றும் TV மட்டும்.",
      ceilingFanUpgrade: "மின்விசிறி மேம்பாடு (BLDC)",
      resetRoom: (roomNumber) => `அறை ${roomNumber} மீட்டமை`,
      footerNote:
        "அறை அளவிலான மதிப்பீடு (செயற்கை டெமோ). AI அழைப்புகள் இல்லாமல் உள்ளூரிலேயே இயங்குகிறது.",
    },
    reportExtra: {
      stepSubtitle: "படி 5 · செயல்முறை சுருக்கம் & பதிவிறக்க அறிக்கை",
    },
  },
};
