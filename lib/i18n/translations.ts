export type SupportedLanguage = "en" | "hi" | "mr" | "ta";

export const LANGUAGE_OPTIONS: ReadonlyArray<{
  code: SupportedLanguage;
  short: string;
  label: string;
  aiName: string;
}> = [
  { code: "en", short: "EN", label: "English", aiName: "English" },
  { code: "hi", short: "हिं", label: "हिंदी", aiName: "Hindi (Devanagari script)" },
  { code: "mr", short: "मर", label: "मराठी", aiName: "Marathi (Devanagari script)" },
  { code: "ta", short: "தமி", label: "தமிழ்", aiName: "Tamil (Tamil script)" },
];

export const UI_COPY: Record<
  SupportedLanguage,
  {
    badge: string;
    audiencePill: string;
    heroTitle: string;
    heroSubtitle: string;
    tryDemo: string;
    uploadScan: string;
    samplePreview: string;
    sixMonthCheck: string;
    lastBill: string;
    currentBill: string;
    extraDaysTag: string;
    dailySpikeTag: string;
    howItWorks: string;
    step1Title: string;
    step1Body: string;
    step2Title: string;
    step2Body: string;
    step3Title: string;
    step3Body: string;
    quickAnswerTitle: string;
    billingDaysLabel: string;
    dailyUseLabel: string;
    rateChangeLabel: string;
    askAiCta: string;
    navOverview: string;
    navInvestigate: string;
    navTwin: string;
    navSavings: string;
    navReport: string;
    invTitle: string;
    invQuickAnswer: string;
    invWhatHappened: string;
    invRealityCheck: string;
    invWhatToDo: string;
    invBack: string;
    invNew: string;
  }
> = {
  en: {
    badge: "Electricity Bill Anomaly Finder",
    audiencePill: "For Hotels, Restaurants, Offices & Shops",
    heroTitle: "Know why your electricity bill jumped.",
    heroSubtitle:
      "Upload your monthly bills or try the 6-month sample. WattWise separates extra billing days from real usage spikes, checks meter math, and explains what to fix in plain English.",
    tryDemo: "Try 6-Month Bill Demo",
    uploadScan: "Upload / Scan Bill",
    samplePreview: "Sample Diagnosis Preview",
    sixMonthCheck: "6-Month Check",
    lastBill: "Last Bill",
    currentBill: "Current",
    extraDaysTag: "+6 Extra Billing Days",
    dailySpikeTag: "Daily Use",
    howItWorks: "How It Works",
    step1Title: "Add Your Bills",
    step1Body: "Upload a CSV, scan a bill photo/PDF (in any language), or test our 6-month sample.",
    step2Title: "Spot What Changed",
    step2Body: "See if the jump came from extra billing days, higher daily use, or meter/demand issues.",
    step3Title: "Get Plain Answers",
    step3Body: "4 AI reviewers check your situation and suggest practical, low-cost fixes first.",
    quickAnswerTitle: "Quick Answer · Why Your Bill Changed",
    billingDaysLabel: "Billing Days",
    dailyUseLabel: "Daily Electricity Use",
    rateChangeLabel: "Electricity Rate Change",
    askAiCta: "Describe Building & Ask AI",
    navOverview: "Overview",
    navInvestigate: "Investigate",
    navTwin: "3D Twin",
    navSavings: "Savings",
    navReport: "Report",
    invTitle: "Bill Investigation",
    invQuickAnswer: "Quick Answer",
    invWhatHappened: "What Happened",
    invRealityCheck: "Reality Check",
    invWhatToDo: "What to Do First",
    invBack: "Back to Overview",
    invNew: "Start New Investigation",
  },
  hi: {
    badge: "बिजली बिल जांच सहायक",
    audiencePill: "होटल, रेस्तरां, ऑफिस और दुकानों के लिए",
    heroTitle: "जानें आपका बिजली बिल क्यों बढ़ा।",
    heroSubtitle:
      "अपने मासिक बिल अपलोड करें या 6-महीने का सैंपल देखें। WattWise अतिरिक्त बिलिंग दिनों को असली बिजली खपत से अलग करता है और आसान भाषा में समाधान बताता है।",
    tryDemo: "6-महीने का डेमो देखें",
    uploadScan: "बिल अपलोड / स्कैन करें",
    samplePreview: "सैंपल जांच झलक",
    sixMonthCheck: "6-महीने की जांच",
    lastBill: "पिछला बिल",
    currentBill: "मौजूदा बिल",
    extraDaysTag: "+6 अतिरिक्त दिन",
    dailySpikeTag: "दैनिक खपत",
    howItWorks: "यह कैसे काम करता है",
    step1Title: "अपने बिल जोड़ें",
    step1Body: "CSV अपलोड करें, किसी भी भाषा का बिल फोटो/PDF स्कैन करें, या 6-महीने का डेमो देखें।",
    step2Title: "बदलाव पहचानें",
    step2Body: "देखें कि बिल ज्यादा दिनों से बढ़ा, दैनिक खपत बढ़ने से, या मीटर/लोड गड़बड़ी से।",
    step3Title: "सरल जवाब पाएं",
    step3Body: "4 AI समीक्षक आपकी स्थिति समझकर पहले बिना खर्च वाले आसान उपाय बताते हैं।",
    quickAnswerTitle: "त्वरित उत्तर · बिल क्यों बदला",
    billingDaysLabel: "बिलिंग के दिन",
    dailyUseLabel: "दैनिक बिजली खपत",
    rateChangeLabel: "बिजली दर में बदलाव",
    askAiCta: "भवन बताएं और AI से पूछें",
    navOverview: "सारांश",
    navInvestigate: "जांच",
    navTwin: "3D मॉडल",
    navSavings: "बचत",
    navReport: "रिपोर्ट",
    invTitle: "बिजली बिल जांच",
    invQuickAnswer: "त्वरित उत्तर",
    invWhatHappened: "क्या हुआ",
    invRealityCheck: "मुख्य ध्यान देने योग्य बात",
    invWhatToDo: "सबसे पहले क्या करें",
    invBack: "सारांश पर वापस",
    invNew: "नई जांच शुरू करें",
  },
  mr: {
    badge: "वीज बिल तपासणी सहाय्यक",
    audiencePill: "हॉटेल, रेस्टॉरंट, ऑफिस आणि दुकानांसाठी",
    heroTitle: "तुमचे वीज बिल का वाढले ते जाणून घ्या.",
    heroSubtitle:
      "तुमची मासिक बिले अपलोड करा किंवा ६ महिन्यांचा नमुना पहा. WattWise वाढीव बिलिंग दिवस आणि प्रत्यक्ष वीज वापर वेगळे करून सोप्या मराठीत उपाय सांगते.",
    tryDemo: "६-महिन्यांचा डेमो पहा",
    uploadScan: "बिल अपलोड / स्कॅन करा",
    samplePreview: "नमुना तपासणी",
    sixMonthCheck: "६-महिन्यांची तपासणी",
    lastBill: "मागील बिल",
    currentBill: "सध्याचे बिल",
    extraDaysTag: "+६ वाढीव दिवस",
    dailySpikeTag: "दैनिक वापर",
    howItWorks: "हे कसे काम करते",
    step1Title: "तुमची बिले जोडा",
    step1Body: "CSV अपलोड करा, कोणत्याही भाषेतील बिलाचा फोटो/PDF स्कॅन करा, किंवा डेमो पहा.",
    step2Title: "फरक ओळखा",
    step2Body: "बिल जास्त दिवसांमुळे, दैनिक वापरामुळे की मीटर/लोड त्रुटीमुळे वाढले ते पहा.",
    step3Title: "सोपे उत्तर मिळवा",
    step3Body: "४ AI समीक्षक तुमची परिस्थिती तपासून प्रथम कमी खर्चाचे उपाय सुचवतात.",
    quickAnswerTitle: "त्वरित उत्तर · बिल का बदलले",
    billingDaysLabel: "बिलिंगचे दिवस",
    dailyUseLabel: "दैनिक वीज वापर",
    rateChangeLabel: "वीज दरातील बदल",
    askAiCta: "इमारत सांगा आणि AI ला विचारा",
    navOverview: "सारांश",
    navInvestigate: "तपासणी",
    navTwin: "3D मॉडेल",
    navSavings: "बचत",
    navReport: "अहवाल",
    invTitle: "वीज बिल तपासणी",
    invQuickAnswer: "त्वरित उत्तर",
    invWhatHappened: "काय घडले",
    invRealityCheck: "महत्त्वाची नोंद",
    invWhatToDo: "प्रथम काय करावे",
    invBack: "सारांशाकडे परत",
    invNew: "नवीन तपासणी सुरू करा",
  },
  ta: {
    badge: "மின் கட்டண ஆய்வு உதவியாளர்",
    audiencePill: "ஹோட்டல், உணவகம், அலுவலகம் & கடைகளுக்கு",
    heroTitle: "உங்கள் மின் கட்டணம் ஏன் உயர்ந்தது என அறியுங்கள்.",
    heroSubtitle:
      "உங்கள் மாதாந்திர பில்களை பதிவேற்றவும் அல்லது 6-மாத மாதிரியை பார்க்கவும். கூடுதல் பில் நாட்களையும் உண்மையான மின் பயன்பாட்டையும் பிரித்து எளிய தமிழில் விளக்குகிறது.",
    tryDemo: "6-மாத டெமோ பார்க்க",
    uploadScan: "பில் பதிவேற்ற / ஸ்கேன்",
    samplePreview: "மாதிரி ஆய்வு",
    sixMonthCheck: "6-மாத சோதனை",
    lastBill: "முந்தைய பில்",
    currentBill: "தற்போதைய பில்",
    extraDaysTag: "+6 கூடுதல் நாட்கள்",
    dailySpikeTag: "தினசரி பயன்பாடு",
    howItWorks: "எப்படி வேலை செய்கிறது",
    step1Title: "பில்களை சேர்க்கவும்",
    step1Body: "CSV பதிவேற்றவும், எந்த மொழி பில் படம்/PDF-ஐயும் ஸ்கேன் செய்யவும், அல்லது டெமோ பார்க்கவும்.",
    step2Title: "மாற்றத்தை கண்டறியவும்",
    step2Body: "கூடுதல் நாட்கள், அதிக தினசரி பயன்பாடு அல்லது மீட்டர் பிழையா என பார்க்கவும்.",
    step3Title: "எளிய பதில் பெறுங்கள்",
    step3Body: "4 AI ஆய்வாளர்கள் உங்கள் சூழலை பார்த்து செலவில்லா தீர்வுகளை முதலில் சொல்வார்கள்.",
    quickAnswerTitle: "விரைவு பதில் · பில் மாற்றத்திற்கான காரணம்",
    billingDaysLabel: "பில் நாட்கள்",
    dailyUseLabel: "தினசரி மின் பயன்பாடு",
    rateChangeLabel: "மின் கட்டண விகித மாற்றம்",
    askAiCta: "கட்டிட விபரம் சொல்லி AI கேட்க",
    navOverview: "சுருக்கம்",
    navInvestigate: "ஆய்வு",
    navTwin: "3D மாதிரி",
    navSavings: "சேமிப்பு",
    navReport: "அறிக்கை",
    invTitle: "மின் கட்டண ஆய்வு",
    invQuickAnswer: "விரைவு பதில்",
    invWhatHappened: "என்ன நடந்தது",
    invRealityCheck: "கவனிக்க வேண்டியது",
    invWhatToDo: "முதலில் என்ன செய்ய வேண்டும்",
    invBack: "சுருக்கத்திற்கு திரும்பு",
    invNew: "புதிய ஆய்வை தொடங்கு",
  },
};
