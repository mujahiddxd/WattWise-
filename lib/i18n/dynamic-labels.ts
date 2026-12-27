import type { SummaryLang } from "./summary-strings";
import type { ConservationAction, DetectedAnomaly } from "@/types";
import type { BusinessLoadCheckResult } from "@/lib/calculations/business-load-check";
import type { RoomEnergyStatus } from "@/lib/simulation/hotel-sim";

const ANOMALY_TITLE_HI: Partial<Record<DetectedAnomaly["type"], string>> = {
  extended_billing_period: "लंबी बिल अवधि",
  elevated_daily_consumption: "दैनिक बिजली खपत में बढ़ोतरी",
  overnight_baseload_jump: "रात (00:00–05:00) की खपत में बढ़ोतरी",
  unoccupied_ac_operation: "खाली कमरों में AC चल रहा था",
};

const ANOMALY_TITLE_MR: Partial<Record<DetectedAnomaly["type"], string>> = {
  extended_billing_period: "वाढीव बिलिंग कालावधी",
  elevated_daily_consumption: "दैनिक वीज वापरात वाढ",
  overnight_baseload_jump: "रात्री (00:00–05:00) च्या वापरात वाढ",
  unoccupied_ac_operation: "रिकाम्या खोल्यांमध्ये AC चालू होता",
};

const ANOMALY_TITLE_TA: Partial<Record<DetectedAnomaly["type"], string>> = {
  extended_billing_period: "நீண்ட பில் காலம்",
  elevated_daily_consumption: "தினசரி மின் பயன்பாடு உயர்வு",
  overnight_baseload_jump: "இரவு (00:00–05:00) பயன்பாடு உயர்வு",
  unoccupied_ac_operation: "காலி அறைகளில் AC இயங்கியது",
};

export function translateAnomalyTitle(
  type: DetectedAnomaly["type"] | string,
  fallbackTitle: string,
  lang: SummaryLang
): string {
  if (lang === "hi") return ANOMALY_TITLE_HI[type as DetectedAnomaly["type"]] ?? fallbackTitle;
  if (lang === "mr") return ANOMALY_TITLE_MR[type as DetectedAnomaly["type"]] ?? fallbackTitle;
  if (lang === "ta") return ANOMALY_TITLE_TA[type as DetectedAnomaly["type"]] ?? fallbackTitle;
  return fallbackTitle;
}

export function translateActionCopy(
  action: ConservationAction,
  lang: SummaryLang
): { title: string; explanation: string; assumptionNote: string } {
  if (lang === "en") {
    return {
      title: action.title,
      explanation: action.explanation,
      assumptionNote: action.assumptionNote,
    };
  }
  if (lang === "mr") {
    switch (action.id) {
      case "act-shutdown-unoccupied-acs":
        return {
          title: "रिकाम्या खोल्यांमधील अनावश्यक AC बंद करा",
          explanation: "चेक-आउटनंतर आणि साफसफाईच्या वेळी रिकाम्या खोल्यांतील AC बंद ठेवल्याने ₹0 खर्चात बचत होते.",
          assumptionNote: "प्रभावित रिकाम्या खोल्यांवर आधारित अंदाज (₹0 खर्च, त्वरित लागू).",
        };
      case "act-optimize-overnight-schedules":
        return {
          title: "रात्रीच्या लाइटिंग व कॉरिडोर पंख्यांचे वेळापत्रक ठरवा",
          explanation: "00:00–05:00 दरम्यान अनावश्यक लाइट व पंखे बंद किंवा डिम ठेवल्याने बेस-लोड कमी होतो.",
          assumptionNote: "अंदाजित बचत; सुरक्षेसाठी आवश्यक किमान लाइट चालू ठेवा.",
        };
      case "act-replace-10-fans-bldc":
        return {
          title: "जुने 75W पंखे बदलून 28W BLDC पंखे लावा",
          explanation: "सामान्य पंख्यांऐवजी 28W BLDC पंखे लावल्याने वीज वापर मोठ्या प्रमाणात कमी होतो.",
          assumptionNote: "चालण्याच्या तासांवर व सध्याच्या दरावर आधारित अंदाज.",
        };
      case "act-occupied-ac-24c":
      case "plan-raise-ac-setpoint-24c":
        return {
          title: "AC तापमान 24°C कडे वाढवा (पंख्यासोबत)",
          explanation: "पंख्यासोबत AC 24°C वर चालवल्याने कॉम्प्रेसरचा लोड कमी होतो.",
          assumptionNote: "BEE मार्गदर्शनावर आधारित अंदाज (~6% प्रति +1°C).",
        };
      case "act-geyser-timers":
        return {
          title: "गीझरवर बॅच-हीटिंग टायमर लावा (50–55°C)",
          explanation: "दिवसभर स्टँडबाय टाळण्यासाठी वापरापूर्वी गीझर सुरू करा.",
          assumptionNote: "अंदाजित ~14% स्टँडबाय बचत.",
        };
      default:
        return {
          title: action.title,
          explanation: action.explanation,
          assumptionNote: action.assumptionNote,
        };
    }
  }
  if (lang === "ta") {
    switch (action.id) {
      case "act-shutdown-unoccupied-acs":
        return {
          title: "காலி அறைகளில் தேவையற்ற AC-ஐ அணைக்கவும்",
          explanation: "வெளியேறிய பிறகு காலி அறைகளில் AC-ஐ அணைப்பதன் மூலம் ₹0 செலவில் சேமிக்கலாம்.",
          assumptionNote: "பாதிக்கப்பட்ட காலி அறைகளின் அடிப்படையிலான மதிப்பீடு.",
        };
      case "act-optimize-overnight-schedules":
        return {
          title: "இரவு விளக்குகள் & மின்விசிறி நேரத்தை சரிசெய்யவும்",
          explanation: "00:00–05:00 நேரத்தில் தேவையற்ற விளக்குகள் & மின்விசிறிகளை அணைக்கவும்.",
          assumptionNote: "மதிப்பிடப்பட்ட சேமிப்பு; பாதுகாப்பு விளக்குகளை இயக்கத்தில் வைக்கவும்.",
        };
      case "act-replace-10-fans-bldc":
        return {
          title: "பழைய 75W மின்விசிறிகளுக்கு பதிலாக 28W BLDC பொருத்தவும்",
          explanation: "சாதாரண மின்விசிறிகளுக்கு பதிலாக 28W BLDC மாற்றுவது மின்சாரத்தை சேமிக்கும்.",
          assumptionNote: "இயங்கும் நேரம் மற்றும் தற்போதைய கட்டண மதிப்பீடு.",
        };
      case "act-occupied-ac-24c":
      case "plan-raise-ac-setpoint-24c":
        return {
          title: "AC வெப்பநிலையை 24°C ஆக வைக்கவும் (மின்விசிறியுடன்)",
          explanation: "மின்விசிறியுடன் AC-ஐ 24°C-ல் இயக்குவதால் கம்ப்ரசர் சுமை குறையும்.",
          assumptionNote: "BEE வழிகாட்டல் அடிப்படையிலான மதிப்பீடு (~6% / +1°C).",
        };
      case "act-geyser-timers":
        return {
          title: "கீசருக்கு டைமர் அமைக்கவும் (50–55°C)",
          explanation: "நாள் முழுவதும் ஸ்டாண்ட்பை தவிர்த்து பயன்பாட்டிற்கு முன் மட்டும் இயக்கவும்.",
          assumptionNote: "மதிப்பிடப்பட்ட ~14% ஸ்டாண்ட்பை சேமிப்பு.",
        };
      default:
        return {
          title: action.title,
          explanation: action.explanation,
          assumptionNote: action.assumptionNote,
        };
    }
  }

  switch (action.id) {
    case "act-shutdown-unoccupied-acs":
      return {
        title: "खाली कमरों में अनावश्यक AC बंद करें",
        explanation:
          "चेक-आउट के बाद और सफाई के समय खाली कमरों में AC बंद रखने से बिना किसी खर्च के बिजली बचाई जा सकती है।",
        assumptionNote:
          "यह अनुमान केवल प्रभावित खाली कमरों के आधार पर है (₹0 खर्च, तुरंत लागू करने योग्य)।",
      };
    case "act-optimize-overnight-schedules":
      return {
        title: "रात की लाइटिंग और कॉरिडोर पंखों का समय तय करें",
        explanation:
          "00:00–05:00 के दौरान कॉरिडोर, रिसेप्शन और किचन में अनावश्यक लाइट व पंखे बंद या डिम रखने से बेस-लोड कम होगा।",
        assumptionNote:
          "ऑपरेटिंग शेड्यूल पर आधारित अनुमानित बचत; सुरक्षा के लिए आवश्यक न्यूनतम लाइटिंग चालू रखें।",
      };
    case "act-replace-10-fans-bldc": {
      const fanCountMatch = action.title.match(/Replace\s+(\d+)\s+/i);
      const count = fanCountMatch?.[1] ?? "10";
      const wattsMatch = action.title.match(/BLDC\s*\((\d+W)\)/i);
      const bldcW = wattsMatch?.[1] ?? "28W";
      return {
        title: `${count} पुराने पंखे (75W) बदलकर BLDC पंखे (${bldcW}) लगाएं`,
        explanation: `सामान्य 75W पंखों की जगह ${bldcW} के ऊर्जा-बचत वाले BLDC पंखे लगाने से बिजली खपत काफ़ी कम होने का अनुमान है।`,
        assumptionNote:
          "प्रतिदिन चलने के घंटों और वर्तमान बिजली दर पर आधारित अनुमान। वास्तविक बचत उपयोग के अनुसार अलग हो सकती है।",
      };
    }
    case "plan-cap-peak-demand":
      return {
        title: "स्वीकृत लोड सीमा के अंदर रहने के लिए भारी उपकरण बारी-बारी चलाएं",
        explanation:
          "अधिकतम डिमांड स्वीकृत लोड से ऊपर गई है। गीज़र, कंप्रेसर और AC एक साथ चालू करने से बचें।",
        assumptionNote:
          "अनुमानित डिमांड पेनल्टी बचत (~₹350/अतिरिक्त kW/माह)। सटीक दर अपने बिजली बिल पर जांचें।",
      };
    case "plan-raise-ac-setpoint-24c":
    case "act-occupied-ac-24c":
      return {
        title: "AC तापमान को 24°C की ओर बढ़ाएं (पंखे के साथ)",
        explanation:
          "पंखे के साथ AC को 24°C पर चलाने से कंप्रेसर का लोड और बिजली खपत दोनों कम होने का अनुमान है।",
        assumptionNote:
          "BEE मार्गदर्शन पर आधारित संपादन योग्य अनुमान (~6% प्रति +1°C)। यह गारंटीकृत बचत नहीं है।",
      };
    case "act-geyser-timers":
      return {
        title: "गीज़र पर बैच-हीटिंग टाइमर लगाएं (50–55°C)",
        explanation:
          "दिनभर स्टैंडबाय से बचने के लिए सुबह/शाम उपयोग से पहले गीज़र चलाएं और थर्मोस्टेट 50–55°C रखें।",
        assumptionNote:
          "₹350/टाइमर अनुमान और ~14% स्टैंडबाय हीट-लॉस बचत। वास्तविक बचत उपयोग पर निर्भर करती है।",
      };
    default: {
      // Handle user-entered questionnaire & building-level actions cleanly in Hindi
      if (action.id.startsWith("entered-fridge-maint-")) {
        return {
          title: `फ्रिज/फ़्रीज़र के कॉइल साफ़ करें और दरवाजे की सील जांचें`,
          explanation:
            "धूल भरे कॉइल या ढीली सील से कंप्रेसर ज़्यादा चलता है। यूनिट बंद न करें, हवा के लिए 5–6 सेमी जगह रखें।",
          assumptionNote: "अनुमानित ~6% कंप्रेसर राहत; वास्तविक बचत उपयोग पर निर्भर करती है।",
        };
      }
      if (action.id.startsWith("entered-geyser-timer-")) {
        return {
          title: "गीज़र बैच-हीटिंग में चलाएं और थर्मोस्टेट 50–55°C रखें",
          explanation:
            "दिनभर स्टैंडबाय से बचें और उपयोग से 20–30 मिनट पहले चालू करें।",
          assumptionNote: "अनुमानित ~14% स्टैंडबाय हीट-लॉस बचत।",
        };
      }
      if (action.id.startsWith("entered-bldc-fans-")) {
        return {
          title: "पुराने पंखे बदलकर 28W BLDC पंखे लगाएं",
          explanation: "अधिक चलने वाले पंखों को 28W BLDC मॉडल से बदलने से स्थायी बचत होती है।",
          assumptionNote: "₹3,200/पंखा और वर्तमान बिजली दर पर आधारित अनुमान।",
        };
      }
      if (action.id.startsWith("entered-peak-shift-")) {
        return {
          title: "भारी मोटर/पंप शाम 18:00–22:00 पीक समय के बाहर चलाएं",
          explanation: "पीक AC लोड के साथ भारी उपकरण चलाने से बचें और पूरे बैच में चलाएं।",
          assumptionNote: "अनुमानित ~8% अनावश्यक रनिंग बचत।",
        };
      }
      if (action.id.startsWith("entered-lighting-schedule-")) {
        return {
          title: "गैर-कार्य घंटों के लिए लाइटिंग टाइमर लगाएं",
          explanation: "सुरक्षा लाइट चालू रखें और दिन में सजावटी/साइनेज लाइट बंद करें।",
          assumptionNote: "अनुमानित ~15% लाइटिंग समय बचत।",
        };
      }
      if (action.id === "entered-investigate-unexplained-watts") {
        return {
          title: "अनजानी निरंतर बिजली खपत की जांच करें",
          explanation:
            "दर्ज उपकरणों के बाद भी कुछ खपत बची है — पानी की मोटर, गीज़र थर्मोस्टेट या कॉमन लाइट जांचें।",
          assumptionNote: "अस्पष्ट लोड का ~40% बंद घंटों में बच सकने का अनुमान।",
        };
      }
      if (action.id.startsWith("entered-trim-") && /24°C/i.test(action.title)) {
        return {
          title: "AC का तापमान 24°C रखें और पंखा साथ चलाएं",
          explanation: "AC ~2°C ऊपर चलाने से कंप्रेसर का लोड कम होता है और आराम भी बना रहता है।",
          assumptionNote: "संपादन योग्य ~12% कूलिंग बचत अनुमान (~6% प्रति +1°C)।",
        };
      }
      if (action.id.startsWith("entered-trim-")) {
        return {
          title: "अतिरिक्त/खाली समय में चलने वाला लोड (~12%) घटाएं",
          explanation: "उपयोग न होने पर भारी उपकरणों में स्लीप/स्टैंडबाय टाइमर या बंद करने की आदत अपनाएं।",
          assumptionNote: "अनुमानित ~12% आइडल-रनटाइम बचत।",
        };
      }
      if (/Off-Hours Shutoff Checklist|Enforce Closing/i.test(action.title)) {
        return {
          title: "बंद करते समय / गैर-कार्य घंटों की बंद चेकलिस्ट लागू करें (5% बेस-लोड कटौती)",
          explanation:
            "दिन के अंत में लाइट, AC, पंखे, साइनेज और गैर-ज़रूरी उपकरण बंद करने की रोज़ाना चेकलिस्ट से बिना खर्च के बिजली बचाएं।",
          assumptionNote: "कुल बिल का रूढ़िवादी ~5% बेस-लोड बचत अनुमान। वास्तविक बचत उपयोग पर निर्भर करती है।",
        };
      }
      if (/1-Week Circuit Check/i.test(action.title)) {
        return {
          title: "दैनिक बिजली उछाल की 1-सप्ताह सर्किट जांच करें",
          explanation:
            "सुबह और शाम मीटर रीडिंग नोट करें और अलग-अलग सर्किट की जांच करें ताकि असली कारण पहचाना जा सके।",
          assumptionNote: "जांच का कदम — केवल बिल से किसी उपकरण की खराबी पक्की नहीं मानी जाती।",
        };
      }
      if (/Raise AC Thermostat/i.test(action.title)) {
        return {
          title: "AC का तापमान 24°C पर सेट करें",
          explanation: action.explanation,
          assumptionNote: action.assumptionNote,
        };
      }
      if (/Overnight|Standby/i.test(action.title)) {
        return {
          title: "रात के समय स्टैंडबाय और गैर-ज़रूरी उपकरण बंद करें",
          explanation: action.explanation,
          assumptionNote: action.assumptionNote,
        };
      }
      if (/LED|Lighting/i.test(action.title)) {
        return {
          title: "पुरानी लाइटों की जगह LED लाइट और शेड्यूल का उपयोग करें",
          explanation: action.explanation,
          assumptionNote: action.assumptionNote,
        };
      }
      if (/Service|Filter|Maintenance/i.test(action.title)) {
        return {
          title: "AC फ़िल्टर और भारी उपकरणों की नियमित सर्विसिंग करें",
          explanation: action.explanation,
          assumptionNote: action.assumptionNote,
        };
      }
      return {
        title: action.title,
        explanation: action.explanation,
        assumptionNote: action.assumptionNote,
      };
    }
  }
}

export function translatePhaseCopy(
  phaseId: "phase_1_zero_cost" | "phase_2_quick_win" | "phase_3_capital",
  fallbackTitle: string,
  fallbackSubtitle: string,
  lang: SummaryLang
): { title: string; subtitle: string } {
  if (lang === "mr") {
    if (phaseId === "phase_1_zero_cost")
      return { title: "टप्पा 1 · ₹0 खर्च (त्वरित उपाय)", subtitle: "वेळापत्रक व सवयीत बदल — नवीन खरेदी नाही" };
    if (phaseId === "phase_2_quick_win")
      return { title: "टप्पा 2 · कमी गुंतवणूक, जलद परतावा", subtitle: "कमी खर्चाचे अपग्रेड" };
    return { title: "टप्पा 3 · दीर्घकालीन उपकरण अपग्रेड", subtitle: "जास्त बचतीचे मोठे बदल" };
  }
  if (lang === "ta") {
    if (phaseId === "phase_1_zero_cost")
      return { title: "கட்டம் 1 · ₹0 செலவு (உடனடி சேமிப்பு)", subtitle: "நேர அட்டவணை மாற்றங்கள் — புதிய செலவு இல்லை" };
    if (phaseId === "phase_2_quick_win")
      return { title: "கட்டம் 2 · குறைந்த செலவு, விரைவு மீட்பு", subtitle: "குறைந்த முதலீட்டு மேம்பாடுகள்" };
    return { title: "கட்டம் 3 · நீண்ட கால உபகரண மேம்பாடு", subtitle: "அதிக சேமிப்பு கொண்ட மாற்றங்கள்" };
  }
  if (lang !== "hi") {
    return { title: fallbackTitle, subtitle: fallbackSubtitle };
  }
  switch (phaseId) {
    case "phase_1_zero_cost":
      return {
        title: "चरण 1 · ₹0 लागत (तुरंत अपनाने योग्य)",
        subtitle: "शेड्यूल और संचालन में बदलाव — कोई नई खरीद नहीं",
      };
    case "phase_2_quick_win":
      return {
        title: "चरण 2 · कम निवेश, तेज़ वसूली",
        subtitle: "कम लागत वाले अपग्रेड जो जल्दी लागत वापस निकालते हैं",
      };
    case "phase_3_capital":
      return {
        title: "चरण 3 · दीर्घकालिक उपकरण अपग्रेड",
        subtitle: "अधिक बचत वाले बड़े बदलाव (निवेश आवश्यक)",
      };
  }
}

export function translatePaybackLabel(
  paybackMonths: number | null,
  lang: SummaryLang,
  zeroVariant: "immediate" | "instant" = "immediate"
): string {
  if (paybackMonths === 0) {
    if (lang === "hi") return "तुरंत";
    if (lang === "mr") return "त्वरित";
    if (lang === "ta") return "உடனடி";
    return zeroVariant === "instant" ? "Instant Payback" : "Immediate";
  }
  if (paybackMonths !== null && paybackMonths > 0) {
    if (lang === "hi") return `${paybackMonths} माह वसूली`;
    if (lang === "mr") return `${paybackMonths} महिने परतावा`;
    if (lang === "ta") return `${paybackMonths} மாத மீட்பு`;
    return `${paybackMonths} mo payback`;
  }
  if (lang === "hi") return "लागत वसूल नहीं";
  if (lang === "mr") return "परतावा नाही";
  if (lang === "ta") return "மீட்பு இல்லை";
  return "Does not recover";
}

export function translateRoomStatusLabel(
  status: RoomEnergyStatus,
  fallback: string,
  lang: SummaryLang
): string {
  if (lang === "mr") {
    if (status === "normal") return "कमी / सामान्य वापर";
    if (status === "elevated") return "मध्यम ते जास्त वापर";
    if (status === "anomaly") return "उच्च वापर (तपासणी आवश्यक)";
    if (status === "reduced") return "सिम्युलेटेड बचत";
    if (status === "insufficient") return "अपुरा डेटा";
    return fallback;
  }
  if (lang === "ta") {
    if (status === "normal") return "குறைந்த / சாதாரண பயன்பாடு";
    if (status === "elevated") return "மிதமான உயர்வு";
    if (status === "anomaly") return "அதிக பயன்பாடு (ஆய்வு தேவை)";
    if (status === "reduced") return "சிமுலேட்டட் சேமிப்பு";
    if (status === "insufficient") return "தரவு போதவில்லை";
    return fallback;
  }
  if (lang !== "hi") return fallback;
  switch (status) {
    case "normal":
      return "कम / सामान्य उपयोग";
    case "elevated":
      return "मध्यम से अधिक उपयोग";
    case "anomaly":
      return "उच्च उपयोग (जांच आवश्यक)";
    case "reduced":
      return "सिम्युलेटेड बचत";
    case "insufficient":
      return "पर्याप्त डेटा नहीं";
    default:
      return fallback;
  }
}

export function translateBusinessLoadSummary(
  check: BusinessLoadCheckResult,
  lang: SummaryLang
): string {
  if (lang === "mr") {
    if (check.status === "under_explained") {
      return `नोंदवलेली उपकरणे बिलाचा ${check.explainedPct}% (${check.modeledDailyKwh} kWh/दिवस) भाग स्पष्ट करतात. ${check.unexplainedDailyKwh} kWh/दिवस (~${check.unexplainedContinuousWatts} W सतत) अजून अस्पष्ट आहे — इतर उपकरणे किंवा रात्रीचा वापर तपासा.`;
    }
    if (check.status === "over_estimated") {
      return `नोंदवलेली उपकरणे ${check.modeledDailyKwh} kWh/दिवस (प्रत्यक्ष ${check.actualBilledDailyKwh} kWh/दिवसाच्या ${check.explainedPct}%) अंदाजित करतात — प्रत्यक्ष चालू तास कदाचित कमी असावेत.`;
    }
    return `नोंदवलेली उपकरणे तुमच्या बिलाचा सुमारे ${check.explainedPct}% (${check.modeledDailyKwh} विरुद्ध ${check.actualBilledDailyKwh} kWh/दिवस) भाग स्पष्ट करतात.`;
  }
  if (lang === "ta") {
    if (check.status === "under_explained") {
      return `உள்ளிட்ட உபகரணங்கள் பில்லின் ${check.explainedPct}% (${check.modeledDailyKwh} kWh/நாள்) பகுதியை விளக்குகின்றன. ${check.unexplainedDailyKwh} kWh/நாள் (~${check.unexplainedContinuousWatts} W தொடர் லோடு) இன்னும் விளக்கப்படவில்லை.`;
    }
    if (check.status === "over_estimated") {
      return `உள்ளிட்ட உபகரணங்கள் ${check.modeledDailyKwh} kWh/நாள் (உண்மையான ${check.actualBilledDailyKwh} kWh/நாளின் ${check.explainedPct}%) என மதிப்பிடுகின்றன — உண்மையான பயன்பாட்டு நேரம் குறைவாக இருக்கலாம்.`;
    }
    return `உள்ளிட்ட உபகரணங்கள் உங்கள் பில்லின் சுமார் ${check.explainedPct}% (${check.modeledDailyKwh} vs ${check.actualBilledDailyKwh} kWh/நாள்) பகுதியை விளக்குகின்றன.`;
  }
  if (lang !== "hi") return check.checkSummary;

  if (check.status === "under_explained") {
    return `दर्ज उपकरण बिल का ${check.explainedPct}% (${check.modeledDailyKwh} kWh/दिन) समझाते हैं। ${check.unexplainedDailyKwh} kWh/दिन (~${check.unexplainedContinuousWatts} W निरंतर) का कारण अभी स्पष्ट नहीं है — अन्य उपकरण, लंबे घंटे या रात की स्टैंडबाय खपत जांचें।`;
  }
  if (check.status === "over_estimated") {
    return `दर्ज उपकरण ${check.modeledDailyKwh} kWh/दिन (वास्तविक ${check.actualBilledDailyKwh} kWh/दिन का ${check.explainedPct}%) अनुमानित करते हैं — वास्तविक कंप्रेसर ड्यूटी या दैनिक घंटे संभवतः कम हैं।`;
  }
  return `दर्ज उपकरण आपके बिल का लगभग ${check.explainedPct}% (${check.modeledDailyKwh} बनाम ${check.actualBilledDailyKwh} kWh/दिन) समझाते हैं।`;
}
