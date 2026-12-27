"use client";

import { ArrowRight, Check, Search, Zap, Scale, ShieldCheck } from "lucide-react";
import { useInvestigationStore } from "@/store/investigationStore";
import type { SupportedLanguage } from "@/lib/i18n/translations";
import type { AgentExecutionStatus, AgentId } from "@/types";

interface CouncilWorkflowAnimationProps {
  statuses: Record<AgentId, AgentExecutionStatus>;
}

const STAGE_META: Record<
  SupportedLanguage,
  Record<
    AgentId,
    {
      title: string;
      activeLabel: string;
      tags: string[];
      doneLabel: string;
      accentBg: string;
      icon: typeof Search;
    }
  >
> = {
  en: {
    forensics: {
      title: "1. Forensics",
      activeLabel: "Checking bills & extra days...",
      tags: ["Reading bills", "Checking spikes"],
      doneLabel: "Shared bill findings",
      accentBg: "bg-[#3B82F6] text-white",
      icon: Search,
    },
    efficiency: {
      title: "2. Efficiency",
      activeLabel: "Refining your building info...",
      tags: ["Checking rates", "Refining your info"],
      doneLabel: "Shared load & rate clues",
      accentBg: "bg-[#22C55E] text-[#0A0A0A]",
      icon: Zap,
    },
    skeptic: {
      title: "3. Skeptic",
      activeLabel: "Double-checking clues...",
      tags: ["Preventing double-counts", "Checking assumptions"],
      doneLabel: "Verified clues",
      accentBg: "bg-[#FB923C] text-[#0A0A0A]",
      icon: Scale,
    },
    auditor: {
      title: "4. Chief Auditor",
      activeLabel: "Fetching your best answer...",
      tags: ["Fetching good answer", "Simplifying summary"],
      doneLabel: "Ready",
      accentBg: "bg-[#A855F7] text-white",
      icon: ShieldCheck,
    },
  },
  hi: {
    forensics: {
      title: "1. फ़ॉरेंसिक",
      activeLabel: "बिल और अतिरिक्त दिन जांचे जा रहे हैं...",
      tags: ["बिल पढ़ना", "असामान्य उछाल जांच"],
      doneLabel: "बिल निष्कर्ष साझा किए",
      accentBg: "bg-[#3B82F6] text-white",
      icon: Search,
    },
    efficiency: {
      title: "2. दक्षता",
      activeLabel: "बिल्डिंग की जानकारी मिलाई जा रही है...",
      tags: ["बिजली दर जांच", "लोड विश्लेषण"],
      doneLabel: "लोड और दर संकेत साझा किए",
      accentBg: "bg-[#22C55E] text-[#0A0A0A]",
      icon: Zap,
    },
    skeptic: {
      title: "3. समीक्षक",
      activeLabel: "संकेतों की दोबारा जांच हो रही है...",
      tags: ["दोहरी गिनती रोकना", "अनुमानों की जांच"],
      doneLabel: "संकेत सत्यापित",
      accentBg: "bg-[#FB923C] text-[#0A0A0A]",
      icon: Scale,
    },
    auditor: {
      title: "4. मुख्य ऑडिटर",
      activeLabel: "सबसे सटीक जवाब तैयार हो रहा है...",
      tags: ["स्पष्ट उत्तर", "सारांश सरल बनाना"],
      doneLabel: "तैयार",
      accentBg: "bg-[#A855F7] text-white",
      icon: ShieldCheck,
    },
  },
  mr: {
    forensics: {
      title: "1. फॉरेन्सिक",
      activeLabel: "बिले आणि अतिरिक्त दिवस तपासत आहे...",
      tags: ["बिले वाचत आहे", "वाढ तपासत आहे"],
      doneLabel: "बिल निष्कर्ष पाठवले",
      accentBg: "bg-[#3B82F6] text-white",
      icon: Search,
    },
    efficiency: {
      title: "2. कार्यक्षमता",
      activeLabel: "तुमच्या इमारतीची माहिती जुळवत आहे...",
      tags: ["दर तपासणी", "वापर विश्लेषण"],
      doneLabel: "वापर व दर संकेत पाठवले",
      accentBg: "bg-[#22C55E] text-[#0A0A0A]",
      icon: Zap,
    },
    skeptic: {
      title: "3. समीक्षक",
      activeLabel: "संकेतांची पुन्हा खात्री करत आहे...",
      tags: ["दुहेरी मोजणी टाळणे", "अंदाज तपासणी"],
      doneLabel: "संकेत तपासले",
      accentBg: "bg-[#FB923C] text-[#0A0A0A]",
      icon: Scale,
    },
    auditor: {
      title: "4. मुख्य ऑडिटर",
      activeLabel: "तुमचे सोपे उत्तर तयार करत आहे...",
      tags: ["स्पष्ट उत्तर", "सारांश सोपा करणे"],
      doneLabel: "तयार",
      accentBg: "bg-[#A855F7] text-white",
      icon: ShieldCheck,
    },
  },
  ta: {
    forensics: {
      title: "1. பில் ஆய்வு",
      activeLabel: "பில் மற்றும் கூடுதல் நாட்களை சரிபார்க்கிறது...",
      tags: ["பில் வாசிப்பு", "உயர்வு ஆய்வு"],
      doneLabel: "பில் தகவல்கள் பகிரப்பட்டன",
      accentBg: "bg-[#3B82F6] text-white",
      icon: Search,
    },
    efficiency: {
      title: "2. திறன் ஆய்வு",
      activeLabel: "உங்கள் கட்டிட விவரங்களை இணைக்கிறது...",
      tags: ["மின் கட்டண ஆய்வு", "பயன்பாட்டு ஆய்வு"],
      doneLabel: "கட்டண & பயன்பாட்டு குறிப்புகள் பகிரப்பட்டன",
      accentBg: "bg-[#22C55E] text-[#0A0A0A]",
      icon: Zap,
    },
    skeptic: {
      title: "3. சரிபார்ப்பாளர்",
      activeLabel: "தகவல்களை மீண்டும் சரிபார்க்கிறது...",
      tags: ["இரட்டை கணக்கு தவிர்ப்பு", "அனுமான சரிபார்ப்பு"],
      doneLabel: "தகவல்கள் உறுதிசெய்யப்பட்டன",
      accentBg: "bg-[#FB923C] text-[#0A0A0A]",
      icon: Scale,
    },
    auditor: {
      title: "4. தலைமை தணிக்கையாளர்",
      activeLabel: "உங்கள் எளிய பதிலை தயார் செய்கிறது...",
      tags: ["தெளிவான பதில்", "சுருக்கம் தயாரிப்பு"],
      doneLabel: "தயார்",
      accentBg: "bg-[#A855F7] text-white",
      icon: ShieldCheck,
    },
  },
};

function AgentNode({
  id,
  status,
  lang,
}: {
  id: AgentId;
  status: AgentExecutionStatus;
  lang: SupportedLanguage;
}) {
  const meta = STAGE_META[lang][id];
  const Icon = meta.icon;
  const isActive = status === "investigating";
  const isDone = status === "completed";
  const hi = lang === "hi";

  return (
    <div
      className={`rounded-2xl border-2 border-[#0A0A0A] p-3.5 transition-all duration-300 ${
        isActive
          ? "bg-white shadow-[5px_5px_0px_#0A0A0A] ring-2 ring-[#FACC15]"
          : isDone
            ? "bg-[#F0FDF4] shadow-[3px_3px_0px_#0A0A0A]"
            : "bg-[#F4F1EA] opacity-70"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#0A0A0A] ${meta.accentBg}`}
          >
            <Icon className="h-4 w-4" />
          </span>
          <span className="font-display text-xs font-bold uppercase tracking-tight text-[#0A0A0A]">
            {meta.title}
          </span>
        </div>

        {isActive && (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#0A0A0A] bg-[#FACC15] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0A0A0A]">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#0A0A0A] animate-pulse" />
            {hi ? "कार्यरत" : "Working"}
          </span>
        )}
        {isDone && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#0A0A0A] bg-[#22C55E] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0A0A0A]">
            <Check className="h-3 w-3 shrink-0" />
            {hi ? "पूर्ण" : "Done"}
          </span>
        )}
      </div>

      <p className="mt-2.5 text-xs font-semibold text-[#0A0A0A]">
        {isActive
          ? meta.activeLabel
          : isDone
            ? meta.doneLabel
            : hi
              ? "बारी की प्रतीक्षा..."
              : "Waiting for handoff..."}
      </p>

      {isActive && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {meta.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-[#0A0A0A]/40 bg-[#F4F1EA] px-2 py-0.5 font-mono text-[10px] font-bold text-[#404040] animate-pulse"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function HandoffConnector({ active }: { active: boolean }) {
  return (
    <div className="flex items-center justify-center py-1 lg:px-1 lg:py-0">
      <div className="relative flex items-center gap-1.5">
        <svg
          width="44"
          height="12"
          viewBox="0 0 44 12"
          className="overflow-visible"
          aria-hidden="true"
        >
          <line
            x1="0"
            y1="6"
            x2="44"
            y2="6"
            stroke={active ? "#0A0A0A" : "rgba(10,10,10,0.25)"}
            strokeWidth="3"
            strokeDasharray="6 5"
            strokeLinecap="round"
            style={
              active
                ? { animation: "wattwise-dash 0.65s linear infinite" }
                : undefined
            }
          />
        </svg>
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#0A0A0A] transition-all ${
            active
              ? "bg-[#FACC15] shadow-[2px_2px_0px_#0A0A0A] animate-bounce"
              : "bg-white opacity-60"
          }`}
        >
          <ArrowRight className="h-3.5 w-3.5 text-[#0A0A0A]" />
        </span>
      </div>
    </div>
  );
}

export function CouncilWorkflowAnimation({ statuses }: CouncilWorkflowAnimationProps) {
  const lang = useInvestigationStore((s) => s.language);
  const stage1Done =
    statuses.forensics === "completed" && statuses.efficiency === "completed";
  const stage2Done = statuses.skeptic === "completed";

  const copyByLang: Record<
    SupportedLanguage,
    {
      title: string;
      liveBadge: (pct: number) => string;
      auditor: string;
      skeptic: string;
      stage1: string;
    }
  > = {
    en: {
      title: "4 AI Reviewers Collaborating",
      liveBadge: (pct) => `${pct}% · Passing Evidence Live`,
      auditor: "Chief Auditor is fetching your plain-English answer...",
      skeptic: "Skeptic is cross-checking Forensics & Efficiency clues...",
      stage1: "Forensics & Efficiency are analyzing your bills and refining your info...",
    },
    hi: {
      title: "4 AI विशेषज्ञ मिलकर जांच कर रहे हैं",
      liveBadge: (pct) => `${pct}% · प्रमाण लाइव साझा`,
      auditor: "मुख्य ऑडिटर आपका सरल और स्पष्ट जवाब तैयार कर रहे हैं...",
      skeptic: "समीक्षक फ़ॉरेंसिक और दक्षता टीम के संकेतों की जांच कर रहे हैं...",
      stage1: "फ़ॉरेंसिक और दक्षता टीम आपके बिल और जानकारी की जांच कर रही हैं...",
    },
    mr: {
      title: "4 AI तज्ञ एकत्र तपासणी करत आहेत",
      liveBadge: (pct) => `${pct}% · पुरावे थेट तपासणी`,
      auditor: "मुख्य ऑडिटर तुमचे सोपे उत्तर तयार करत आहेत...",
      skeptic: "समीक्षक दोन्ही टीमचे संकेत पुन्हा तपासत आहेत...",
      stage1: "फॉरेन्सिक व कार्यक्षमता टीम तुमचे बिल आणि माहिती तपासत आहेत...",
    },
    ta: {
      title: "4 AI நிபுணர்கள் இணைந்து ஆய்வு செய்கிறார்கள்",
      liveBadge: (pct) => `${pct}% · நேரடி சான்று பகிர்வு`,
      auditor: "தலைமை தணிக்கையாளர் உங்கள் எளிய பதிலை தயார் செய்கிறார்...",
      skeptic: "சரிபார்ப்பாளர் முந்தைய குழு குறிப்புகளை சரிபார்க்கிறார்...",
      stage1: "இரு குழுக்களும் உங்கள் பில் மற்றும் விவரங்களை ஆய்வு செய்கின்றன...",
    },
  };
  const c = copyByLang[lang];

  const headline =
    statuses.auditor === "investigating"
      ? c.auditor
      : statuses.skeptic === "investigating"
        ? c.skeptic
        : c.stage1;

  const progressPct =
    statuses.auditor === "investigating"
      ? 85
      : statuses.skeptic === "investigating"
        ? 55
        : 25;

  return (
    <section
      className="card-brutal-hero overflow-hidden bg-white"
      aria-live="polite"
      aria-label={c.title}
    >
      <style>{`
        @keyframes wattwise-dash {
          from { stroke-dashoffset: 22; }
          to { stroke-dashoffset: 0; }
        }
      `}</style>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#0A0A0A] bg-[#FACC15] px-5 py-3">
        <div className="flex items-center gap-2.5">
          <span className="h-3 w-3 shrink-0 rounded-full border border-[#0A0A0A] bg-[#22C55E] animate-pulse" />
          <h2 className="font-display text-sm font-bold uppercase tracking-tight text-[#0A0A0A]">
            {c.title}
          </h2>
        </div>
        <span className="rounded-full border-2 border-[#0A0A0A] bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase">
          {c.liveBadge(progressPct)}
        </span>
      </div>

      {/* Live Progress Bar */}
      <div className="h-2 w-full border-b-2 border-[#0A0A0A] bg-[#F4F1EA]">
        <div
          className="h-full bg-[#22C55E] transition-all duration-500 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="space-y-4 p-5">
        <p className="font-mono text-xs font-bold text-[#404040]">{headline}</p>

        <div className="grid grid-cols-1 items-center gap-3 lg:grid-cols-[1.2fr_auto_1fr_auto_1fr]">
          {/* Stage 1: Forensics + Efficiency working in parallel */}
          <div className="space-y-3">
            <AgentNode id="forensics" status={statuses.forensics} lang={lang} />
            <AgentNode id="efficiency" status={statuses.efficiency} lang={lang} />
          </div>

          <HandoffConnector active={stage1Done || statuses.skeptic === "investigating"} />

          {/* Stage 2: Skeptic */}
          <AgentNode id="skeptic" status={statuses.skeptic} lang={lang} />

          <HandoffConnector active={stage2Done || statuses.auditor === "investigating"} />

          {/* Stage 3: Chief Auditor */}
          <AgentNode id="auditor" status={statuses.auditor} lang={lang} />
        </div>
      </div>
    </section>
  );
}
