"use client";

import { Clock, Droplets, ExternalLink, ShieldCheck, Sun, X } from "lucide-react";
import { useModalBehavior } from "@/lib/hooks/useModalBehavior";
import { useInvestigationStore } from "@/store/investigationStore";

interface SolarTipsModalProps {
  open: boolean;
  onClose: () => void;
}

export function SolarTipsModal({ open, onClose }: SolarTipsModalProps) {
  const language = useInvestigationStore((s) => s.language);
  const pick = (en: string, hi: string, mr: string, ta: string) =>
    language === "hi" ? hi : language === "mr" ? mr : language === "ta" ? ta : en;

  useModalBehavior(open, onClose);
  if (!open) return null;

  const tips = [
    {
      Icon: Droplets,
      title: pick(
        "Clean Panels (Every 2–4 Weeks)",
        "पैनल साफ़ रखें (हर 2–4 सप्ताह)",
        "पॅनेल स्वच्छ ठेवा (दर 2–4 आठवड्यांनी)",
        "பேனல்களை சுத்தம் செய்க (2–4 வாரம்)"
      ),
      body: pick(
        "Dust & bird droppings can cut output — rinse gently in the cool morning for better yield.",
        "धूल और पक्षियों की बीट से सोलर उत्पादन काफी घट सकता है — सुबह सादे पानी से धीरे-धीरे साफ़ करें।",
        "धूळ व घाणीमुळे उत्पादन कमी होऊ शकते — सकाळी स्वच्छ पाण्याने हळुवार धुवा.",
        "தூசி மற்றும் அழுக்கால் உற்பத்தி குறையலாம் — காலை வேளையில் மெதுவாக சுத்தம் செய்யவும்."
      ),
    },
    {
      Icon: Clock,
      title: pick(
        "Shift Heavy Loads (10 AM–3 PM)",
        "भारी लोड दिन में चलाएं (10–15 बजे)",
        "जड उपकरणे दिवसा चालवा (10–3 वा.)",
        "கனமான லோடுகளை பகலில் இயக்கவும்"
      ),
      body: pick(
        "Run pumps, laundry & heaters during peak sunshine to maximize direct self-consumption.",
        "पानी की मोटर, लॉन्ड्री और गीज़र दोपहर की धूप में चलाएं ताकि सीधी सोलर बिजली उपयोग हो।",
        "पाण्याची मोटर, लॉन्ड्री व गीझर दुपारच्या उन्हात चालवा.",
        "பம்ப், சலவை மற்றும் ஹீட்டர்களை வெயில் அதிகமுள்ள நேரத்தில் இயக்கவும்."
      ),
    },
    {
      Icon: Sun,
      title: pick(
        "Check Shading & Panel Tilt",
        "छाया और झुकाव (Tilt) जांचें",
        "सावली व पॅनेलचा कोन तपासा",
        "நிழல் & பேனல் சாய்வை சரிபார்க்கவும்"
      ),
      body: pick(
        "Even partial shade from tanks or trees lowers string output; keep midday sky clear.",
        "एक छोटे हिस्से पर पेड़/टंकी की छाया भी पूरे स्ट्रिंग का उत्पादन घटा सकती है।",
        "झाडांची किंवा टाकीची छोटी सावलीसुद्धा उत्पादन कमी करू शकते.",
        "மரம் அல்லது தொட்டியின் சிறிய நிழலும் உற்பத்தியை குறைக்கலாம்."
      ),
    },
    {
      Icon: ShieldCheck,
      title: pick(
        "Verify Net Meter & Inverter",
        "नेट मीटर और इन्वर्टर जांच",
        "नेट मीटर व इन्व्हर्टर तपासा",
        "நெட் மீட்டர் & இன்வெர்ட்டர் சரிபார்ப்பு"
      ),
      body: pick(
        "Match exported kWh credits on your DISCOM bill against your inverter generation log.",
        "अपने बिजली बिल पर एक्सपोर्ट (kWh) क्रेडिट और इन्वर्टर ऐप में दैनिक उत्पादन का मिलान करें।",
        "तुमच्या वीज बिलावरील एक्सपोर्ट युनिट्स आणि इन्व्हर्टर नोंदी जुळवा.",
        "உங்கள் பில்லில் உள்ள எக்ஸ்போர்ட் kWh மற்றும் இன்வெர்ட்டர் பதிவை ஒப்பிடவும்."
      ),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]/50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Solar Panel Tips and Official Government Links"
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border-[3px] border-[#0A0A0A] bg-gradient-to-br from-[#FEF9C3] via-[#FFFBEB] to-[#FFEDD5] shadow-[0_0_28px_rgba(250,204,21,0.55),6px_6px_0px_#0A0A0A]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 border-b-[3px] border-[#0A0A0A] bg-[#FACC15] px-5 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#0A0A0A] bg-white">
              <Sun className="h-5 w-5 text-[#0A0A0A]" />
            </span>
            <div>
              <h2 className="font-display text-sm font-bold uppercase tracking-tight text-[#0A0A0A]">
                {pick(
                  "Solar Panel Tips & Official Govt. Links",
                  "सोलर पैनल टिप्स और सरकारी पोर्टल",
                  "सोलर पॅनेल टिप्स व सरकारी पोर्टल",
                  "சோலார் பேனல் குறிப்புகள் & அரசு தளங்கள்"
                )}
              </h2>
              <p className="font-mono text-[10px] font-bold text-[#78350F]">
                {pick(
                  "Verified official .gov.in portals",
                  "सत्यापित आधिकारिक .gov.in पोर्टल",
                  "अधिकृत .gov.in पोर्टल",
                  "அதிகாரப்பூர்வ .gov.in தளங்கள்"
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary p-1"
            aria-label="Close solar tips"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {tips.map(({ Icon, title, body }) => (
              <div
                key={title}
                className="flex items-start gap-2.5 rounded-xl border-2 border-[#0A0A0A] bg-white p-3 shadow-[2px_2px_0px_#0A0A0A]"
              >
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#0A0A0A] bg-[#FEF08A]">
                  <Icon className="h-4 w-4 text-[#0A0A0A]" />
                </span>
                <div>
                  <p className="font-display text-xs font-bold text-[#0A0A0A]">{title}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#404040]">{body}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 border-t-2 border-dashed border-[#0A0A0A]/25 pt-3.5">
            <div className="flex flex-wrap gap-2">
              <a
                href="https://pmsuryaghar.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0A0A0A] bg-[#FACC15] px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase text-[#0A0A0A] shadow-[2px_2px_0px_#0A0A0A] hover:bg-[#FDE047]"
              >
                {pick("PM Surya Ghar Portal", "पीएम सूर्य घर पोर्टल", "पीएम सूर्य घर पोर्टल", "PM சூர்யா கர் தளம்")}
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://mnre.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0A0A0A] bg-white px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase text-[#0A0A0A] shadow-[2px_2px_0px_#0A0A0A] hover:bg-[#F4F1EA]"
              >
                {pick("MNRE (Govt. of India)", "MNRE (ऊर्जा मंत्रालय)", "MNRE (ऊर्जा मंत्रालय)", "MNRE (இந்திய அரசு)")}
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://vedas.sac.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0A0A0A] bg-white px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase text-[#0A0A0A] shadow-[2px_2px_0px_#0A0A0A] hover:bg-[#F4F1EA]"
              >
                {pick("ISRO Solar Calculator", "ISRO सोलर कैलकुलेटर", "ISRO सोलर कॅल्क्युलेटर", "ISRO சோலார் கணிப்பான்")}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <p className="font-mono text-[10px] text-[#78350F]">
              {pick(
                "Note: PM Surya Ghar subsidies apply to residential connections; commercial buildings should check DISCOM net-metering rules.",
                "नोट: पीएम सूर्य घर सब्सिडी आवासीय कनेक्शनों के लिए है; व्यावसायिक भवनों के लिए अपने DISCOM के नेट-मीटरिंग नियम जांचें।",
                "नोंद: पीएम सूर्य घर सबसिडी निवासी कनेक्शनसाठी आहे; व्यावसायिक इमारतींसाठी DISCOM नेट-मीटरिंग नियम तपासा.",
                "குறிப்பு: PM சூர்யா கர் மானியம் வீட்டு இணைப்புகளுக்கு மட்டுமே; வணிக கட்டிடங்கள் DISCOM நெட்-மீட்டரிங் விதிகளை சரிபார்க்கவும்."
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
