import type { SupportedLanguage } from "./translations";
import type { ConservationTagKey } from "@/lib/calculations/climate";

export interface ClimateCopy {
  sectionTitle: string;
  proxyBadge: string;
  factorLabel: string;
  resetFactor: string;
  monthlyAvoided: string;
  annualAvoided: string;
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
  projectedLabel: string;
  measuredLabel: string;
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
    proxyBadge: "Scope 2 Proxy · Not Verified Offsets",
    factorLabel: "Grid Factor (kg CO₂ / kWh)",
    resetFactor: "Reset (0.675)",
    monthlyAvoided: "Est. CO₂ Avoided / Month",
    annualAvoided: "Est. CO₂ Avoided / Year",
    sourceNote: "Default: CEA CO₂ Baseline Database v22.0 (FY 2025–26 All-India weighted avg: 0.675 kg/kWh; FY 2024–25: 0.710). Editable.",
    disclaimer: "Estimated avoided grid emissions only — never claimed as certified carbon offsets until subsequent meter bills confirm the kWh reduction.",
    tags: {
      zero_cost_habit: "₹0 Habit",
      schedule_fix: "Schedule Fix",
      bee_upgrade: "BEE / BLDC Upgrade",
      peak_shift: "Peak Shift",
    },
    beeTitle: "Research Anchor: BEE Energy Efficiency in Buildings",
    beeBody: (pct) =>
      `Bureau of Energy Efficiency (Ministry of Power, Govt. of India) provides building-sector efficiency context. The ~${pct}% per +1°C AC setpoint factor used in simulations is an editable modelling assumption — not a guaranteed saving.`,
    beeLinkLabel: "Open Official BEE Page",
    verifyTitle: "Next-Bill Verification (Projected vs Measured)",
    verifyBadge: "Billing-Day Normalized",
    steps: ["1. Baseline", "2. Action", "3. Next Bill", "4. Measured"],
    baselineSelect: "Baseline Period",
    nextBillSelect: "Comparison / Next Bill",
    projectedLabel: "Projected Cut (Plan)",
    measuredLabel: "Measured Daily Change",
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
    sourceNote: "डिफ़ॉल्ट: CEA CO₂ डेटाबेस v22.0 (FY 2025–26 भारत औसत: 0.675 kg/kWh; FY 2024–25: 0.710)। संपादन योग्य।",
    disclaimer: "यह केवल अनुमानित ग्रिड उत्सर्जन कमी है — अगले बिल से पुष्टि होने तक इसे सत्यापित कार्बन बचत नहीं माना जाएगा।",
    tags: {
      zero_cost_habit: "₹0 आदत बदलाव",
      schedule_fix: "शेड्यूल सुधार",
      bee_upgrade: "BEE / BLDC अपग्रेड",
      peak_shift: "पीक लोड शिफ्ट",
    },
    beeTitle: "शोध आधार: BEE भवन ऊर्जा दक्षता",
    beeBody: (pct) =>
      `भारत सरकार का ऊर्जा दक्षता ब्यूरो (BEE) भवन ऊर्जा बचत का मार्गदर्शन देता है। सिम्युलेशन में प्रयुक्त ~${pct}% प्रति +1°C AC अनुमान संपादन योग्य है — गारंटीकृत बचत नहीं।`,
    beeLinkLabel: "आधिकारिक BEE पेज खोलें",
    verifyTitle: "अगले बिल से सत्यापन (अनुमान बनाम वास्तविक)",
    verifyBadge: "बिल दिनों के अनुसार समान तुलना",
    steps: ["1. बेसलाइन", "2. उपाय", "3. अगला बिल", "4. वास्तविक माप"],
    baselineSelect: "बेसलाइन अवधि",
    nextBillSelect: "तुलना / अगला बिल",
    projectedLabel: "अनुमानित कटौती (योजना)",
    measuredLabel: "वास्तविक दैनिक बदलाव",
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
    sourceNote: "डीफॉल्ट: CEA CO₂ डेटाबेस v22.0 (FY 2025–26 भारत सरासरी: 0.675 kg/kWh). बदलता येते.",
    disclaimer: "हे केवळ अंदाजित ग्रिड उत्सर्जन आहे — पुढील बिलाने पुष्टी होईपर्यंत प्रत्यक्ष बचत मानली जाणार नाही.",
    tags: {
      zero_cost_habit: "₹0 सवय बदल",
      schedule_fix: "वेळापत्रक सुधारणा",
      bee_upgrade: "BEE / BLDC अपग्रेड",
      peak_shift: "पीक लोड शिफ्ट",
    },
    beeTitle: "संशोधन आधार: BEE इमारत ऊर्जा कार्यक्षमता",
    beeBody: (pct) =>
      `भारत सरकारचा BEE इमारत ऊर्जा कार्यक्षमतेचा संदर्भ देतो. सिम्युलेशनमधील ~${pct}% प्रति +1°C AC घटक हे संपादित करता येणारे गृहीतक आहे — हमी दिलेली बचत नाही.`,
    beeLinkLabel: "अधिकृत BEE पृष्ठ उघडा",
    verifyTitle: "पुढील बिल पडताळणी (अंदाज विरुद्ध प्रत्यक्ष)",
    verifyBadge: "बिल दिवसांनुसार तुलना",
    steps: ["1. मूळ बेसलाइन", "2. उपाय", "3. पुढील बिल", "4. प्रत्यक्ष मोजमाप"],
    baselineSelect: "बेसलाइन कालावधी",
    nextBillSelect: "तुलना / पुढील बिल",
    projectedLabel: "अंदाजित कपात (योजना)",
    measuredLabel: "प्रत्यक्ष दैनंदिन बदल",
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
    sourceNote: "இயல்புநிலை: CEA CO₂ தரவுத்தளம் v22.0 (FY 2025–26 இந்திய சராசரி: 0.675 kg/kWh). திருத்தக்கூடியது.",
    disclaimer: "இது மதிப்பிடப்பட்ட மின் கட்டமைப்பு உமிழ்வு மட்டுமே — அடுத்த மாத பில் உறுதிப்படுத்தும் வரை அளவிடப்பட்ட சேமிப்பாக கருதப்படாது.",
    tags: {
      zero_cost_habit: "₹0 பழக்க மாற்றம்",
      schedule_fix: "அட்டவணை திருத்தம்",
      bee_upgrade: "BEE / BLDC மேம்பாடு",
      peak_shift: "உச்ச நேர மாற்றம்",
    },
    beeTitle: "ஆராய்ச்சி அடிப்படை: BEE கட்டிட ஆற்றல் திறன்",
    beeBody: (pct) =>
      `இந்திய அரசின் BEE கட்டிட ஆற்றல் திறன் வழிகாட்டுதலை வழங்குகிறது. உருவகப்படுத்துதலில் உள்ள ~${pct}% (+1°C AC) என்பது திருத்தக்கூடிய அனுமானம் — உத்தரவாத சேமிப்பு அல்ல.`,
    beeLinkLabel: "அதிகாரப்பூர்வ BEE பக்கம்",
    verifyTitle: "அடுத்த பில் சரிபார்ப்பு (மதிப்பீடு vs அளவிடப்பட்டது)",
    verifyBadge: "பில் நாட்கள் அடிப்படையில்",
    steps: ["1. அடிப்படை", "2. நடவடிக்கை", "3. அடுத்த பில்", "4. அளவிடப்பட்டது"],
    baselineSelect: "அடிப்படை காலம்",
    nextBillSelect: "ஒப்பீடு / அடுத்த பில்",
    projectedLabel: "மதிப்பிடப்பட்ட குறைப்பு",
    measuredLabel: "அளவிடப்பட்ட தினசரி மாற்றம்",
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
