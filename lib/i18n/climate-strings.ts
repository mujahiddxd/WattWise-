import type { SupportedLanguage } from "./translations";
import type { ConservationTagKey } from "@/lib/calculations/climate";

export interface ClimateCopy {
  sectionTitle: string;
  proxyBadge: string;
  factorLabel: string;
  resetFactor: string;
  monthlyAvoided: string;
  annualAvoided: string;
  carKmEquiv: (km: number) => string;
  treesEquiv: (trees: number) => string;
  zeroStateTitle: string;
  zeroStateBody: (exampleKwh: number, kgMo: number, treesYr: number, kmMo: number) => string;
  moreUsedLabel: string;
  lessUsedLabel: string;
  sameUsedLabel: string;
  clickToConnectHint: string;
  noPlanTargetVerdict: string;
  gridFactorSummary: (factor: number) => string;
  editFactor: string;
  doneFactor: string;
  sourceNote: string;
  disclaimer: string;
  tags: Record<ConservationTagKey, string>;
  beeTitle: string;
  beeBody: (setpointPct: number) => string;
  beeLinkLabel: string;
  verifyTitle: string;
  verifyBadge: string;
  steps: [string, string, string, string];
  baselineSelect: string;
  nextBillSelect: string;
  billingDaysDiffHint: (baseLabel: string, baseDays: number, nextLabel: string, nextDays: number) => string;
  projectedLabel: string;
  measuredLabel: string;
  verdictReducedMet: (actualDaily: number, targetDaily: number) => string;
  verdictReducedPartial: (actualDaily: number, targetDaily: number) => string;
  verdictIncreased: (actualDaily: number, targetDaily: number) => string;
  verdictUnchanged: (targetDaily: number) => string;
  statusReduced: string;
  statusIncreased: string;
  statusUnchanged: string;
  monthlyEqLabel: string;
  co2ProxyLabel: string;
  caveat: string;
  needTwoBills: string;
  dashboardExcessCo2: (kgCo2: number, excessKwh: number, factor: number) => string;
  reportCo2Line: (kgPerMo: number, tonnesPerYr: number, factor: number) => string;
  reportVerifiedLine: (baseLabel: string, nextLabel: string, deltaPct: number) => string;
  reportBeePrefix: string;
  whyLabel: string;
  effortLabels: Record<"five_min" | "routine" | "technician" | "upgrade", string>;
  co2PerMonthShort: (kg: number) => string;
}

export const CLIMATE_STRINGS: Record<SupportedLanguage, ClimateCopy> = {
  en: {
    sectionTitle: "Climate Impact & Verification",
    proxyBadge: "Estimate Only · Not Certified Credits",
    factorLabel: "Grid Factor (kg CO₂ / kWh)",
    resetFactor: "Reset (0.675)",
    monthlyAvoided: "Est. CO₂ Avoided / Month",
    annualAvoided: "Est. CO₂ Avoided / Year",
    carKmEquiv: (km) => `≈ ${km.toLocaleString("en-IN")} km of car driving avoided`,
    treesEquiv: (trees) => `≈ ${trees.toLocaleString("en-IN")} trees' yearly absorption`,
    zeroStateTitle: "Example Impact (No Savings Action Selected Yet)",
    zeroStateBody: (exampleKwh, kgMo, treesYr, kmMo) =>
      `Saving ${exampleKwh} kWh/mo avoids ${kgMo} kg CO₂/mo (≈ ${treesYr} trees/year or ${kmMo.toLocaleString("en-IN")} km of driving). Toggle a savings action above to calculate your real impact.`,
    moreUsedLabel: "MORE USED",
    lessUsedLabel: "LESS USED",
    sameUsedLabel: "NO CHANGE",
    clickToConnectHint: "Click any month on the left & right to connect the comparison wire.",
    noPlanTargetVerdict: "Tip: Toggle a savings action above to compare your plan target against this measured bill change.",
    gridFactorSummary: (factor) => `Grid Factor: ${factor} kg CO₂/kWh (CEA India FY 2025–26)`,
    editFactor: "Edit",
    doneFactor: "Done",
    sourceNote: "Default: CEA CO₂ Baseline Database v22.0 (FY 2025–26 All-India weighted avg: 0.675 kg/kWh; FY 2024–25: 0.710). Editable.",
    disclaimer: "Estimate only — real savings are confirmed only after your next electricity bill arrives.",
    tags: {
      zero_cost_habit: "₹0 Habit",
      schedule_fix: "Schedule Fix",
      bee_upgrade: "BEE / BLDC Upgrade",
      peak_shift: "Peak Shift",
    },
    beeTitle: "Govt. Benchmark: BEE Energy Efficiency",
    beeBody: (pct) =>
      `Based on India's Bureau of Energy Efficiency (BEE): raising AC temp by +1°C typically saves ~${pct}% cooling energy (editable assumption).`,
    beeLinkLabel: "Open Official BEE Page",
    verifyTitle: "Next-Bill Verification (Projected vs Measured)",
    verifyBadge: "Fair Daily Comparison",
    steps: ["1. Baseline", "2. Action", "3. Next Bill", "4. Measured"],
    baselineSelect: "Baseline Period",
    nextBillSelect: "Comparison / Next Bill",
    billingDaysDiffHint: (baseLabel, baseDays, nextLabel, nextDays) => {
      const diff = Math.abs(nextDays - baseDays);
      const relation = nextDays > baseDays ? "longer" : "shorter";
      return `${nextLabel} (${nextDays}d) is ${diff} day${diff === 1 ? "" : "s"} ${relation} than ${baseLabel} (${baseDays}d), so we compare daily averages.`;
    },
    projectedLabel: "Projected Cut (Plan)",
    measuredLabel: "Measured Daily Change",
    verdictReducedMet: (actualDaily, targetDaily) =>
      `Verdict: Goal met — daily usage dropped by ${actualDaily} kWh/day (target was -${targetDaily} kWh/day).`,
    verdictReducedPartial: (actualDaily, targetDaily) =>
      `Verdict: Usage dropped by ${actualDaily} kWh/day, partially meeting your -${targetDaily} kWh/day target.`,
    verdictIncreased: (actualDaily, targetDaily) =>
      `Verdict: Target was -${targetDaily} kWh/day, but usage rose +${actualDaily} kWh/day — check weather or occupancy.`,
    verdictUnchanged: (targetDaily) =>
      `Verdict: Target was -${targetDaily} kWh/day, and usage stayed flat — check if actions were applied.`,
    statusReduced: "Measured drop vs baseline",
    statusIncreased: "Usage rose vs baseline",
    statusUnchanged: "Virtually unchanged",
    monthlyEqLabel: "30-day equivalent:",
    co2ProxyLabel: "Proxy CO₂ change:",
    caveat: "Normalized by billing days only. Weather, occupancy, and events are not automatically adjusted — review context before claiming action impact.",
    needTwoBills: "Upload at least 2 billing periods (or scan next month's bill via OCR) to compare projected vs measured consumption.",
    dashboardExcessCo2: (kg, kwh, f) =>
      `Est. avoidable emissions from excess daily usage (${kwh} kWh × ${f} CEA): ~${kg} kg CO₂ (extra billing days excluded).`,
    reportCo2Line: (kg, t, f) =>
      `Est. CO₂ avoided (proxy @ ${f} kg/kWh CEA v22.0): ${kg} kg/mo · ${t} tCO₂/yr`,
    reportVerifiedLine: (b, n, pct) =>
      `Normalized comparison (${b} → ${n}): ${pct > 0 ? "+" : ""}${pct}% kWh/day`,
    reportBeePrefix: "BEE Research Anchor (editable assumption):",
    whyLabel: "Why:",
    effortLabels: {
      five_min: "5 min fix",
      routine: "Staff routine",
      technician: "Technician",
      upgrade: "Upgrade",
    },
    co2PerMonthShort: (kg) => `~${kg} kg CO₂/mo`,
  },
  hi: {
    sectionTitle: "जलवायु प्रभाव और सत्यापन",
    proxyBadge: "अनुमानित उत्सर्जन · सत्यापित ऑफ़सेट नहीं",
    factorLabel: "ग्रिड कारक (kg CO₂ / kWh)",
    resetFactor: "रीसेट (0.675)",
    monthlyAvoided: "अनुमानित CO₂ बचत / माह",
    annualAvoided: "अनुमानित CO₂ बचत / वर्ष",
    carKmEquiv: (km) => `≈ ${km.toLocaleString("en-IN")} किमी कार ड्राइविंग के बराबर`,
    treesEquiv: (trees) => `≈ ${trees.toLocaleString("en-IN")} पेड़ों का वार्षिक अवशोषण`,
    zeroStateTitle: "उदाहरण प्रभाव (अभी कोई बचत उपाय नहीं चुना गया)",
    zeroStateBody: (exampleKwh, kgMo, treesYr, kmMo) =>
      `${exampleKwh} kWh/माह बचाने से ${kgMo} kg CO₂/माह कम होता है (≈ ${treesYr} पेड़/वर्ष या ${kmMo.toLocaleString("en-IN")} किमी ड्राइविंग)। अपना प्रभाव देखने के लिए ऊपर कोई बचत उपाय चुनें।`,
    moreUsedLabel: "ज़्यादा उपयोग",
    lessUsedLabel: "कम उपयोग",
    sameUsedLabel: "कोई बदलाव नहीं",
    clickToConnectHint: "तुलना वायर जोड़ने के लिए बाईं और दाईं ओर किसी भी महीने पर क्लिक करें।",
    noPlanTargetVerdict: "सुझाव: इस बिल बदलाव से अपनी योजना की तुलना करने के लिए ऊपर कोई बचत उपाय चुनें।",
    gridFactorSummary: (factor) => `ग्रिड कारक: ${factor} kg CO₂/kWh (CEA भारत FY 2025–26)`,
    editFactor: "बदलें",
    doneFactor: "हो गया",
    sourceNote: "डिफ़ॉल्ट: CEA CO₂ डेटाबेस v22.0 (FY 2025–26 भारत औसत: 0.675 kg/kWh; FY 2024–25: 0.710)। संपादन योग्य।",
    disclaimer: "केवल अनुमान — वास्तविक बचत की पुष्टि अगले बिजली बिल के आने पर ही होती है।",
    tags: {
      zero_cost_habit: "₹0 आदत बदलाव",
      schedule_fix: "शेड्यूल सुधार",
      bee_upgrade: "BEE / BLDC अपग्रेड",
      peak_shift: "पीक लोड शिफ्ट",
    },
    beeTitle: "सरकारी मानक: BEE ऊर्जा दक्षता",
    beeBody: (pct) =>
      `भारत के ऊर्जा दक्षता ब्यूरो (BEE) के अनुसार: AC तापमान +1°C बढ़ाने से लगभग ~${pct}% कूलिंग ऊर्जा बचती है (संपादन योग्य अनुमान)।`,
    beeLinkLabel: "आधिकारिक BEE पेज खोलें",
    verifyTitle: "अगले बिल से सत्यापन (अनुमान बनाम वास्तविक)",
    verifyBadge: "समान दैनिक तुलना",
    steps: ["1. बेसलाइन", "2. उपाय", "3. अगला बिल", "4. वास्तविक माप"],
    baselineSelect: "बेसलाइन अवधि",
    nextBillSelect: "तुलना / अगला बिल",
    billingDaysDiffHint: (baseLabel, baseDays, nextLabel, nextDays) =>
      `${nextLabel} (${nextDays} दिन) और ${baseLabel} (${baseDays} दिन) की अवधि अलग है, इसलिए दैनिक औसत की तुलना की गई है।`,
    projectedLabel: "अनुमानित कटौती (योजना)",
    measuredLabel: "वास्तविक दैनिक बदलाव",
    verdictReducedMet: (actualDaily, targetDaily) =>
      `निष्कर्ष: लक्ष्य पूरा हुआ — दैनिक खपत ${actualDaily} kWh/दिन घटी (लक्ष्य -${targetDaily} kWh/दिन)।`,
    verdictReducedPartial: (actualDaily, targetDaily) =>
      `निष्कर्ष: खपत ${actualDaily} kWh/दिन घटी (लक्ष्य -${targetDaily} kWh/दिन का आंशिक हिस्सा)।`,
    verdictIncreased: (actualDaily, targetDaily) =>
      `निष्कर्ष: लक्ष्य -${targetDaily} kWh/दिन था, पर खपत +${actualDaily} kWh/दिन बढ़ी — मौसम या उपयोग जांचें।`,
    verdictUnchanged: (targetDaily) =>
      `निष्कर्ष: लक्ष्य -${targetDaily} kWh/दिन था, पर खपत स्थिर रही।`,
    statusReduced: "बेसलाइन से वास्तविक कमी",
    statusIncreased: "बेसलाइन से उपयोग बढ़ा",
    statusUnchanged: "लगभग अपरिवर्तित",
    monthlyEqLabel: "30-दिन के बराबर:",
    co2ProxyLabel: "अनुमानित CO₂ अंतर:",
    caveat: "केवल बिल दिनों के अनुसार सामान्यीकृत। मौसम, मेहमान संख्या और इवेंट्स अपने आप समायोजित नहीं होते।",
    needTwoBills: "अनुमान बनाम वास्तविक तुलना के लिए कम से कम 2 बिल अवधि अपलोड या स्कैन करें।",
    dashboardExcessCo2: (kg, kwh, f) =>
      `अतिरिक्त दैनिक खपत से अनुमानित उत्सर्जन (${kwh} kWh × ${f} CEA): ~${kg} kg CO₂ (अतिरिक्त दिन शामिल नहीं)।`,
    reportCo2Line: (kg, t, f) =>
      `अनुमानित CO₂ बचत (${f} kg/kWh CEA v22.0): ${kg} kg/माह · ${t} tCO₂/वर्ष`,
    reportVerifiedLine: (b, n, pct) =>
      `सामान्यीकृत तुलना (${b} → ${n}): ${pct > 0 ? "+" : ""}${pct}% kWh/दिन`,
    reportBeePrefix: "BEE शोध आधार (संपादन योग्य अनुमान):",
    whyLabel: "क्यों:",
    effortLabels: {
      five_min: "5 मिनट उपाय",
      routine: "स्टाफ़ रूटीन",
      technician: "टेक्नीशियन",
      upgrade: "अपग्रेड",
    },
    co2PerMonthShort: (kg) => `~${kg} kg CO₂/माह`,
  },
  mr: {
    sectionTitle: "हवामान परिणाम आणि पडताळणी",
    proxyBadge: "अंदाजित उत्सर्जन · प्रमाणित ऑफसेट नाही",
    factorLabel: "ग्रिड घटक (kg CO₂ / kWh)",
    resetFactor: "रीसेट (0.675)",
    monthlyAvoided: "अंदाजित CO₂ बचत / महिना",
    annualAvoided: "अंदाजित CO₂ बचत / वर्ष",
    carKmEquiv: (km) => `≈ ${km.toLocaleString("en-IN")} किमी कार प्रवासाएवढी बचत`,
    treesEquiv: (trees) => `≈ ${trees.toLocaleString("en-IN")} झाडांचे वार्षिक शोषण`,
    zeroStateTitle: "उदाहरण परिणाम (अद्याप कोणताही बचत उपाय निवडलेला नाही)",
    zeroStateBody: (exampleKwh, kgMo, treesYr, kmMo) =>
      `${exampleKwh} kWh/महिना वाचवल्यास ${kgMo} kg CO₂/महिना वाचतो (≈ ${treesYr} झाडे/वर्ष किंवा ${kmMo.toLocaleString("en-IN")} किमी प्रवास). तुमचा प्रत्यक्ष परिणाम पाहण्यासाठी वरील बचत उपाय निवडा.`,
    moreUsedLabel: "जास्त वापर",
    lessUsedLabel: "कमी वापर",
    sameUsedLabel: "बदल नाही",
    clickToConnectHint: "तुलना वायर जोडण्यासाठी डावीकडील आणि उजवीकडील कोणत्याही महिन्यावर क्लिक करा.",
    noPlanTargetVerdict: "टीप: या बिलातील बदलाशी तुमच्या योजनेची तुलना करण्यासाठी वरील बचत उपाय निवडा.",
    gridFactorSummary: (factor) => `ग्रिड घटक: ${factor} kg CO₂/kWh (CEA भारत FY 2025–26)`,
    editFactor: "बदला",
    doneFactor: "पूर्ण",
    sourceNote: "डीफॉल्ट: CEA CO₂ डेटाबेस v22.0 (FY 2025–26 भारत सरासरी: 0.675 kg/kWh). बदलता येते.",
    disclaimer: "फक्त अंदाज — पुढील वीज बिल आल्यानंतरच खरी बचत निश्चित होते.",
    tags: {
      zero_cost_habit: "₹0 सवय बदल",
      schedule_fix: "वेळापत्रक सुधारणा",
      bee_upgrade: "BEE / BLDC अपग्रेड",
      peak_shift: "पीक लोड शिफ्ट",
    },
    beeTitle: "सरकारी मानक: BEE ऊर्जा कार्यक्षमता",
    beeBody: (pct) =>
      `भारताच्या BEE नुसार: AC तापमान +1°C वाढवल्यास साधारण ~${pct}% कूलिंग ऊर्जा वाचते (संपादनयोग्य गृहीतक).`,
    beeLinkLabel: "अधिकृत BEE पृष्ठ उघडा",
    verifyTitle: "पुढील बिल पडताळणी (अंदाज विरुद्ध प्रत्यक्ष)",
    verifyBadge: "समान दैनंदिन तुलना",
    steps: ["1. मूळ बेसलाइन", "2. उपाय", "3. पुढील बिल", "4. प्रत्यक्ष मोजमाप"],
    baselineSelect: "बेसलाइन कालावधी",
    nextBillSelect: "तुलना / पुढील बिल",
    billingDaysDiffHint: (baseLabel, baseDays, nextLabel, nextDays) =>
      `${nextLabel} (${nextDays} दिवस) आणि ${baseLabel} (${baseDays} दिवस) चा कालावधी वेगळा असल्याने दैनंदिन सरासरीची तुलना केली आहे.`,
    projectedLabel: "अंदाजित कपात (योजना)",
    measuredLabel: "प्रत्यक्ष दैनंदिन बदल",
    verdictReducedMet: (actualDaily, targetDaily) =>
      `निष्कर्ष: लक्ष्य पूर्ण — दैनंदिन वापर ${actualDaily} kWh/दिवस कमी झाला (लक्ष्य -${targetDaily} kWh/दिवस).`,
    verdictReducedPartial: (actualDaily, targetDaily) =>
      `निष्कर्ष: वापर ${actualDaily} kWh/दिवस कमी झाला (लक्ष्य -${targetDaily} kWh/दिवस चा काही भाग).`,
    verdictIncreased: (actualDaily, targetDaily) =>
      `निष्कर्ष: लक्ष्य -${targetDaily} kWh/दिवस होते, पण वापर +${actualDaily} kWh/दिवस वाढला — हवामान किंवा वापर तपासा.`,
    verdictUnchanged: (targetDaily) =>
      `निष्कर्ष: लक्ष्य -${targetDaily} kWh/दिवस होते, पण वापर स्थिर राहिला.`,
    statusReduced: "बेसलाइनपेक्षा प्रत्यक्ष घट",
    statusIncreased: "बेसलाइनपेक्षा वापर वाढला",
    statusUnchanged: "जवळपास स्थिर",
    monthlyEqLabel: "30 दिवसांनुसार:",
    co2ProxyLabel: "अंदाजित CO₂ बदल:",
    caveat: "फक्त बिल दिवसांनुसार सामान्यीकरण. हवामान, पाहुण्यांची संख्या आणि कार्यक्रम आपोआप समायोजित केले जात नाहीत.",
    needTwoBills: "अंदाज आणि प्रत्यक्ष वापराची तुलना करण्यासाठी किमान 2 बिल कालावधी अपलोड करा.",
    dashboardExcessCo2: (kg, kwh, f) =>
      `वाढीव दैनंदिन वापरातील अंदाजित उत्सर्जन (${kwh} kWh × ${f} CEA): ~${kg} kg CO₂ (जादा दिवस वगळले).`,
    reportCo2Line: (kg, t, f) =>
      `अंदाजित CO₂ बचत (${f} kg/kWh CEA v22.0): ${kg} kg/महिना · ${t} tCO₂/वर्ष`,
    reportVerifiedLine: (b, n, pct) =>
      `सामान्यीकृत तुलना (${b} → ${n}): ${pct > 0 ? "+" : ""}${pct}% kWh/दिवस`,
    reportBeePrefix: "BEE संशोधन आधार (संपादनयोग्य गृहीतक):",
    whyLabel: "कारण:",
    effortLabels: {
      five_min: "5 मिनिटे उपाय",
      routine: "कर्मचारी दिनक्रम",
      technician: "तंत्रज्ञ",
      upgrade: "अपग्रेड",
    },
    co2PerMonthShort: (kg) => `~${kg} kg CO₂/महिना`,
  },
  ta: {
    sectionTitle: "காலநிலை தாக்கம் மற்றும் சரிபார்ப்பு",
    proxyBadge: "மதிப்பிடப்பட்ட உமிழ்வு · சான்றளிக்கப்பட்ட ஆஃப்செட் அல்ல",
    factorLabel: "மின் கட்டமைப்பு காரணி (kg CO₂ / kWh)",
    resetFactor: "மீட்டமை (0.675)",
    monthlyAvoided: "மதிப்பிடப்பட்ட CO₂ சேமிப்பு / மாதம்",
    annualAvoided: "மதிப்பிடப்பட்ட CO₂ சேமிப்பு / ஆண்டு",
    carKmEquiv: (km) => `≈ ${km.toLocaleString("en-IN")} கி.மீ கார் பயணத்திற்கு சமம்`,
    treesEquiv: (trees) => `≈ ${trees.toLocaleString("en-IN")} மரங்களின் வருடாந்திர உறிஞ்சுதல்`,
    zeroStateTitle: "எடுத்துக்காட்டு தாக்கம் (சேமிப்பு நடவடிக்கை இன்னும் தேர்ந்தெடுக்கப்படவில்லை)",
    zeroStateBody: (exampleKwh, kgMo, treesYr, kmMo) =>
      `மாதம் ${exampleKwh} kWh சேமித்தால் ${kgMo} kg CO₂/மாதம் தவிர்க்கப்படும் (≈ ${treesYr} மரங்கள்/ஆண்டு அல்லது ${kmMo.toLocaleString("en-IN")} கி.மீ பயணம்). உங்கள் உண்மையான தாக்கத்தைக் கணக்கிட மேலே ஒரு சேமிப்பு நடவடிக்கையைத் தேர்ந்தெடுக்கவும்.`,
    moreUsedLabel: "அதிக பயன்பாடு",
    lessUsedLabel: "குறைந்த பயன்பாடு",
    sameUsedLabel: "மாற்றம் இல்லை",
    clickToConnectHint: "ஒப்பீட்டு வயரை இணைக்க இடது மற்றும் வலது பக்கத்தில் உள்ள மாதங்களை கிளிக் செய்யவும்.",
    noPlanTargetVerdict: "குறிப்பு: உங்கள் திட்ட இலக்கை இந்த பில் மாற்றத்துடன் ஒப்பிட மேலே ஒரு சேமிப்பு நடவடிக்கையைத் தேர்ந்தெடுக்கவும்.",
    gridFactorSummary: (factor) => `மின் காரணி: ${factor} kg CO₂/kWh (CEA இந்தியா FY 2025–26)`,
    editFactor: "திருத்து",
    doneFactor: "முடிந்தது",
    sourceNote: "இயல்புநிலை: CEA CO₂ தரவுத்தளம் v22.0 (FY 2025–26 இந்திய சராசரி: 0.675 kg/kWh). திருத்தக்கூடியது.",
    disclaimer: "மதிப்பீடு மட்டுமே — அடுத்த மின்சார பில் வந்த பிறகே உண்மையான சேமிப்பு உறுதி செய்யப்படும்.",
    tags: {
      zero_cost_habit: "₹0 பழக்க மாற்றம்",
      schedule_fix: "அட்டவணை திருத்தம்",
      bee_upgrade: "BEE / BLDC மேம்பாடு",
      peak_shift: "உச்ச நேர மாற்றம்",
    },
    beeTitle: "அரசு அளவுகோல்: BEE ஆற்றல் திறன்",
    beeBody: (pct) =>
      `இந்திய BEE தரவுப்படி: AC வெப்பநிலையை +1°C உயர்த்துவது ~${pct}% குளிரூட்டும் ஆற்றலை சேமிக்கும் (திருத்தக்கூடிய அனுமானம்).`,
    beeLinkLabel: "அதிகாரப்பூர்வ BEE பக்கம்",
    verifyTitle: "அடுத்த பில் சரிபார்ப்பு (மதிப்பீடு vs அளவிடப்பட்டது)",
    verifyBadge: "சமமான தினசரி ஒப்பீடு",
    steps: ["1. அடிப்படை", "2. நடவடிக்கை", "3. அடுத்த பில்", "4. அளவிடப்பட்டது"],
    baselineSelect: "அடிப்படை காலம்",
    nextBillSelect: "ஒப்பீடு / அடுத்த பில்",
    billingDaysDiffHint: (baseLabel, baseDays, nextLabel, nextDays) =>
      `${nextLabel} (${nextDays} நாட்கள்) மற்றும் ${baseLabel} (${baseDays} நாட்கள்) வேறுபடுவதால் தினசரி சராசரி ஒப்பிடப்படுகிறது.`,
    projectedLabel: "மதிப்பிடப்பட்ட குறைப்பு",
    measuredLabel: "அளவிடப்பட்ட தினசரி மாற்றம்",
    verdictReducedMet: (actualDaily, targetDaily) =>
      `முடிவு: இலக்கு எட்டப்பட்டது — தினசரி பயன்பாடு ${actualDaily} kWh/நாள் குறைந்துள்ளது (இலக்கு -${targetDaily} kWh/நாள்).`,
    verdictReducedPartial: (actualDaily, targetDaily) =>
      `முடிவு: பயன்பாடு ${actualDaily} kWh/நாள் குறைந்துள்ளது (இலக்கு -${targetDaily} kWh/நாளின் ஒரு பகுதி).`,
    verdictIncreased: (actualDaily, targetDaily) =>
      `முடிவு: இலக்கு -${targetDaily} kWh/நாள், ஆனால் பயன்பாடு +${actualDaily} kWh/நாள் உயர்ந்துள்ளது.`,
    verdictUnchanged: (targetDaily) =>
      `முடிவு: இலக்கு -${targetDaily} kWh/நாள், ஆனால் பயன்பாடு மாறாமல் உள்ளது.`,
    statusReduced: "அடிப்படையை விட குறைந்துள்ளது",
    statusIncreased: "அடிப்படையை விட அதிகரித்துள்ளது",
    statusUnchanged: "பெரிதும் மாறவில்லை",
    monthlyEqLabel: "30-நாள் சமம்:",
    co2ProxyLabel: "மதிப்பிடப்பட்ட CO₂ மாற்றம்:",
    caveat: "பில் நாட்களால் மட்டுமே சமப்படுத்தப்பட்டுள்ளது. வானிலை மற்றும் விருந்தினர் எண்ணிக்கை தானாக சரிசெய்யப்படவில்லை.",
    needTwoBills: "மதிப்பீட்டையும் அளவீட்டையும் ஒப்பிட குறைந்தது 2 பில் காலங்களைப் பதிவேற்றவும்.",
    dashboardExcessCo2: (kg, kwh, f) =>
      `கூடுதல் தினசரி பயன்பாட்டின் மதிப்பிடப்பட்ட உமிழ்வு (${kwh} kWh × ${f} CEA): ~${kg} kg CO₂ (கூடுதல் நாட்கள் நீக்கப்பட்டது).`,
    reportCo2Line: (kg, t, f) =>
      `மதிப்பிடப்பட்ட CO₂ சேமிப்பு (${f} kg/kWh CEA v22.0): ${kg} kg/மாதம் · ${t} tCO₂/ஆண்டு`,
    reportVerifiedLine: (b, n, pct) =>
      `சமப்படுத்தப்பட்ட ஒப்பீடு (${b} → ${n}): ${pct > 0 ? "+" : ""}${pct}% kWh/நாள்`,
    reportBeePrefix: "BEE ஆராய்ச்சி அடிப்படை (திருத்தக்கூடிய அனுமானம்):",
    whyLabel: "ஏன்:",
    effortLabels: {
      five_min: "5 நிமிட தீர்வு",
      routine: "பணியாளர் வழக்கம்",
      technician: "தொழில்நுட்பர்",
      upgrade: "மேம்பாடு",
    },
    co2PerMonthShort: (kg) => `~${kg} kg CO₂/மாதம்`,
  },
};
