export type SummaryLang = "en" | "hi" | "mr" | "ta";

export interface ExecutiveSummaryStrings {
  title: string;
  disclaimer: string;
  exhibitsLabel: string;
  card1Title: string;
  daysLabel: string;
  usageLabel: string;
  singlePeriod: string;
  card2Title: string;
  noSecondPeriod: string;
  card3Title: string;
  perMonthEst: string;
  actionsInPlan: string;
  costLabel: string;
  paybackLabel: string;
  noActionsSelected: string;
  openSavingsLab: string;
  selectedActionsTitle: string;
  topActionsTitle: string;
  runAiCheck: string;
  editSavingsPlan: string;
  toggleDossier: string;
  reportFindingBtn: string;
  billChangeExplained: (periodAmt: string, usageAmt: string) => string;
  enteredAppliancesExplain: (pct: number, watts: number) => string;
}

export const SUMMARY_STRINGS: Record<SummaryLang, ExecutiveSummaryStrings> = {
  en: {
    title: "1-Page Executive Summary",
    disclaimer:
      "This report contains simulated energy conservation projections. Actual electricity reductions have not been measured or independently verified.",
    exhibitsLabel: "Exhibits",
    card1Title: "1. Bill Change",
    daysLabel: "Days",
    usageLabel: "Usage",
    singlePeriod: "Single period loaded.",
    card2Title: "2. Key Findings",
    noSecondPeriod: "Add a second billing period to compare month-over-month changes.",
    card3Title: "3. Draft Savings Plan",
    perMonthEst: "/mo est.",
    actionsInPlan: "action(s) in plan",
    costLabel: "Cost",
    paybackLabel: "Payback",
    noActionsSelected: "No actions selected yet — pick actions in",
    openSavingsLab: "Savings Lab",
    selectedActionsTitle: "Your Selected Savings Actions",
    topActionsTitle: "Top Recommended Actions (Preview)",
    runAiCheck: "Run AI Check →",
    editSavingsPlan: "Edit Savings Plan →",
    toggleDossier:
      "View Full 13-Section Forensic Dossier (Bill Ledger, AI Council, Comparisons & Exhibits)",
    reportFindingBtn: "Report / Send Finding",
    billChangeExplained: (periodAmt, usageAmt) =>
      `${periodAmt} came from extra billing days and ${usageAmt} from higher daily usage.`,
    enteredAppliancesExplain: (pct, watts) =>
      `Entered appliances explain ${pct}% of bill (${watts} W avg/unit).`,
  },
  hi: {
    title: "1-पृष्ठ कार्यकारी सारांश",
    disclaimer:
      "इस रिपोर्ट में बिजली बचत के अनुमानित (सिम्युलेटेड) आंकड़े हैं। वास्तविक बिजली बचत को अभी मापा या स्वतंत्र रूप से सत्यापित नहीं किया गया है।",
    exhibitsLabel: "प्रमाण",
    card1Title: "1. बिल में बदलाव",
    daysLabel: "बिल दिन",
    usageLabel: "दैनिक उपयोग",
    singlePeriod: "केवल एक बिल अवधि लोड है।",
    card2Title: "2. मुख्य निष्कर्ष",
    noSecondPeriod: "महीना-दर-महीना तुलना करने के लिए दूसरा बिल जोड़ें।",
    card3Title: "3. बचत योजना (अनुमान)",
    perMonthEst: "/माह अनुमान",
    actionsInPlan: "चयनित कार्य",
    costLabel: "लागत",
    paybackLabel: "वसूली समय",
    noActionsSelected: "अभी कोई कार्य नहीं चुना गया — कार्य चुनें:",
    openSavingsLab: "बचत लैब",
    selectedActionsTitle: "आपके चुने हुए बचत कार्य",
    topActionsTitle: "प्रमुख सुझाए गए कार्य (झलक)",
    runAiCheck: "AI जांच चलाएं →",
    editSavingsPlan: "बचत योजना बदलें →",
    toggleDossier:
      "पूरी 13-खंड फ़ॉरेंसिक रिपोर्ट देखें (बिल सूची, AI काउंसिल, तुलना और प्रमाण)",
    reportFindingBtn: "शिकायत / जांच भेजें",
    billChangeExplained: (periodAmt, usageAmt) =>
      `${periodAmt} अतिरिक्त बिल दिनों के कारण और ${usageAmt} अधिक दैनिक बिजली उपयोग के कारण बढ़ा।`,
    enteredAppliancesExplain: (pct, watts) =>
      `दर्ज किए गए उपकरण बिल का ${pct}% भाग समझाते हैं (औसत ${watts} W/यूनिट)।`,
  },
  mr: {
    title: "१-पान कार्यकारी सारांश",
    disclaimer:
      "या अहवालात वीज बचतीचे अंदाजित (सिम्युलेटेड) आकडे आहेत. प्रत्यक्ष वीज कपात अद्याप मोजलेली किंवा स्वतंत्रपणे प्रमाणित केलेली नाही.",
    exhibitsLabel: "पुरावे",
    card1Title: "१. बिलातील बदल",
    daysLabel: "बिलिंग दिवस",
    usageLabel: "दैनिक वापर",
    singlePeriod: "फक्त एक बिल कालावधी लोड आहे.",
    card2Title: "२. मुख्य निष्कर्ष",
    noSecondPeriod: "महिना-दर-महिना तुलना करण्यासाठी दुसरे बिल जोडा.",
    card3Title: "३. बचत योजना (अंदाज)",
    perMonthEst: "/महिना अंदाज",
    actionsInPlan: "निवडलेले उपाय",
    costLabel: "खर्च",
    paybackLabel: "परतावा कालावधी",
    noActionsSelected: "अजून कोणतेही उपाय निवडलेले नाहीत — येथे निवडा:",
    openSavingsLab: "बचत लॅब",
    selectedActionsTitle: "तुमचे निवडलेले बचत उपाय",
    topActionsTitle: "प्रमुख सुचवलेले उपाय (झलक)",
    runAiCheck: "AI तपासणी सुरू करा →",
    editSavingsPlan: "बचत योजना बदला →",
    toggleDossier:
      "संपूर्ण १३-विभाग फॉरेन्सिक अहवाल पहा (बिल यादी, AI कौन्सिल, तुलना व पुरावे)",
    reportFindingBtn: "तक्रार / तपासणी पाठवा",
    billChangeExplained: (periodAmt, usageAmt) =>
      `${periodAmt} वाढीव बिलिंग दिवसांमुळे आणि ${usageAmt} अधिक दैनिक वीज वापरामुळे वाढले.`,
    enteredAppliancesExplain: (pct, watts) =>
      `नोंदवलेली उपकरणे बिलाचा ${pct}% भाग स्पष्ट करतात (सरासरी ${watts} W/युनिट).`,
  },
  ta: {
    title: "1-பக்க செயல்முறை சுருக்கம்",
    disclaimer:
      "இந்த அறிக்கையில் மதிப்பிடப்பட்ட (சிமுலேட்டட்) மின் சேமிப்பு கணிப்புகள் மட்டுமே உள்ளன. உண்மையான மின் குறைப்பு இன்னும் அளவிடப்படவில்லை அல்லது உறுதிசெய்யப்படவில்லை.",
    exhibitsLabel: "ஆதாரங்கள்",
    card1Title: "1. பில் மாற்றம்",
    daysLabel: "நாட்கள்",
    usageLabel: "பயன்பாடு",
    singlePeriod: "ஒரே ஒரு பில் காலம் மட்டுமே உள்ளது.",
    card2Title: "2. முக்கிய கண்டறிதல்கள்",
    noSecondPeriod: "மாதம் தோறும் ஒப்பிட இரண்டாவது பில்லைச் சேர்க்கவும்.",
    card3Title: "3. சேமிப்பு திட்டம் (மதிப்பீடு)",
    perMonthEst: "/மாதம் மதிப்பீடு",
    actionsInPlan: "தேர்ந்தெடுத்தவை",
    costLabel: "செலவு",
    paybackLabel: "மீட்பு காலம்",
    noActionsSelected: "இன்னும் எந்த நடவடிக்கையும் தேர்ந்தெடுக்கவில்லை — இங்கே தேர்ந்தெடுக்கவும்:",
    openSavingsLab: "சேமிப்பு ஆய்வகம்",
    selectedActionsTitle: "தேர்ந்தெடுத்த சேமிப்பு நடவடிக்கைகள்",
    topActionsTitle: "முக்கிய பரிந்துரைகள் (முன்னோட்டம்)",
    runAiCheck: "AI ஆய்வு இயக்கு →",
    editSavingsPlan: "சேமிப்பு திட்டத்தை மாற்று →",
    toggleDossier:
      "முழு 13-பிரிவு தணிக்கை அறிக்கையைப் பார்க்க (பில் பட்டியல், AI குழு, ஒப்பீடு & ஆதாரங்கள்)",
    reportFindingBtn: "புகார் / ஆய்வு அனுப்பு",
    billChangeExplained: (periodAmt, usageAmt) =>
      `${periodAmt} கூடுதல் பில் நாட்களாலும் ${usageAmt} அதிக தினசரி பயன்பாட்டாலும் உயர்ந்துள்ளது.`,
    enteredAppliancesExplain: (pct, watts) =>
      `குறிப்பிட்ட உபகரணங்கள் பில்லின் ${pct}% பகுதியை விளக்குகின்றன (சராசரி ${watts} W/யூனிட்).`,
  },
};
