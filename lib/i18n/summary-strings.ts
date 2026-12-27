export type SummaryLang = "en" | "hi";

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
};
