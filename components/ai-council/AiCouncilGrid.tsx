"use client";

import { Search, Zap, Scale, ShieldCheck } from "lucide-react";
import { ExhibitBadge } from "@/components/ui/ExhibitBadge";
import { useLanguageStore } from "@/store/languageStore";
import type { AgentExecutionStatus, AgentFinding, AgentId } from "@/types";

interface AiCouncilGridProps {
  agents?: Record<AgentId, AgentFinding> | null;
  statuses: Record<AgentId, AgentExecutionStatus>;
}

const AGENT_STYLE: Record<
  "en" | "hi" | "mr" | "ta",
  Record<
    AgentId,
    {
      name: string;
      question: string;
      headerBg: string;
      icon: typeof Search;
    }
  >
> = {
  en: {
    forensics: {
      name: "1. Forensics",
      question: "Why did the bill change?",
      headerBg: "bg-[#3B82F6] text-white",
      icon: Search,
    },
    efficiency: {
      name: "2. Efficiency",
      question: "Which charges or loads matter?",
      headerBg: "bg-[#22C55E] text-[#0A0A0A]",
      icon: Zap,
    },
    skeptic: {
      name: "3. Skeptic",
      question: "What else could explain it?",
      headerBg: "bg-[#FB923C] text-[#0A0A0A]",
      icon: Scale,
    },
    auditor: {
      name: "4. Chief Auditor",
      question: "What should you do first?",
      headerBg: "bg-[#A855F7] text-white",
      icon: ShieldCheck,
    },
  },
  hi: {
    forensics: {
      name: "1. फ़ॉरेंसिक",
      question: "बिल क्यों बदला?",
      headerBg: "bg-[#3B82F6] text-white",
      icon: Search,
    },
    efficiency: {
      name: "2. दक्षता",
      question: "कौन से शुल्क या लोड महत्वपूर्ण हैं?",
      headerBg: "bg-[#22C55E] text-[#0A0A0A]",
      icon: Zap,
    },
    skeptic: {
      name: "3. समीक्षक",
      question: "इसकी और क्या वजह हो सकती है?",
      headerBg: "bg-[#FB923C] text-[#0A0A0A]",
      icon: Scale,
    },
    auditor: {
      name: "4. मुख्य ऑडिटर",
      question: "पहले क्या करना चाहिए?",
      headerBg: "bg-[#A855F7] text-white",
      icon: ShieldCheck,
    },
  },
  mr: {
    forensics: {
      name: "1. फॉरेन्सिक",
      question: "बिल का बदलले?",
      headerBg: "bg-[#3B82F6] text-white",
      icon: Search,
    },
    efficiency: {
      name: "2. कार्यक्षमता",
      question: "कोणते शुल्क किंवा लोड महत्त्वाचे आहेत?",
      headerBg: "bg-[#22C55E] text-[#0A0A0A]",
      icon: Zap,
    },
    skeptic: {
      name: "3. समीक्षक",
      question: "याची इतर कोणती कारणे असू शकतात?",
      headerBg: "bg-[#FB923C] text-[#0A0A0A]",
      icon: Scale,
    },
    auditor: {
      name: "4. मुख्य ऑडिटर",
      question: "प्रथम काय करावे?",
      headerBg: "bg-[#A855F7] text-white",
      icon: ShieldCheck,
    },
  },
  ta: {
    forensics: {
      name: "1. பில் ஆய்வு",
      question: "பில் ஏன் மாறியது?",
      headerBg: "bg-[#3B82F6] text-white",
      icon: Search,
    },
    efficiency: {
      name: "2. திறன் ஆய்வு",
      question: "எந்த கட்டணம் / லோடு முக்கியம்?",
      headerBg: "bg-[#22C55E] text-[#0A0A0A]",
      icon: Zap,
    },
    skeptic: {
      name: "3. சரிபார்ப்பாளர்",
      question: "வேறு என்ன காரணங்கள் இருக்கலாம்?",
      headerBg: "bg-[#FB923C] text-[#0A0A0A]",
      icon: Scale,
    },
    auditor: {
      name: "4. தலைமை தணிக்கையாளர்",
      question: "முதலில் என்ன செய்ய வேண்டும்?",
      headerBg: "bg-[#A855F7] text-white",
      icon: ShieldCheck,
    },
  },
};

export function AiCouncilGrid({ agents, statuses }: AiCouncilGridProps) {
  const lang = useLanguageStore((s) => s.lang);
  const hi = lang === "hi";
  const order: AgentId[] = ["forensics", "efficiency", "skeptic", "auditor"];

  return (
    <section
      className="grid grid-cols-1 gap-5 md:grid-cols-2"
      aria-label={hi ? "4 AI विशेषज्ञ" : "Four AI Reviewers"}
    >
      {order.map((id) => {
        const meta = AGENT_STYLE[lang][id];
        const Icon = meta.icon;
        const status = statuses[id];
        const finding = agents?.[id];

        const uniqueEvidenceIds = finding
          ? Array.from(
              new Set(finding.bullets.flatMap((b) => b.evidenceIds))
            ).slice(0, 5)
          : [];

        return (
          <article key={id} className="card-brutal flex flex-col overflow-hidden bg-white">
            <header
              className={`flex items-center justify-between gap-2 border-b-2 border-[#0A0A0A] px-4 py-3 ${meta.headerBg}`}
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center border-2 border-[#0A0A0A] bg-white text-[#0A0A0A]">
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-sm font-bold uppercase leading-tight tracking-tight">
                    {meta.name}
                  </h3>
                  <p className="text-xs opacity-95">{meta.question}</p>
                </div>
              </div>
              {status === "investigating" && (
                <span className="border-2 border-[#0A0A0A] bg-[#FACC15] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0A0A0A]">
                  {hi ? "जांच जारी..." : "Checking..."}
                </span>
              )}
            </header>

            <div className="flex flex-1 flex-col justify-between space-y-3 p-4">
              {status === "waiting" && (
                <p className="text-sm text-[#404040]">
                  {hi ? "बिल की समीक्षा के लिए प्रतीक्षारत..." : "Waiting to review your bills..."}
                </p>
              )}

              {status === "investigating" && (
                <div className="space-y-2 py-2">
                  <div className="h-3 w-3/4 border border-[#0A0A0A] bg-[#FACC15]" />
                  <div className="h-3 w-full border border-[#0A0A0A] bg-[#F4F1EA]" />
                  <div className="h-3 w-5/6 border border-[#0A0A0A] bg-[#F4F1EA]" />
                </div>
              )}

              {status === "completed" && finding && (
                <div className="space-y-3">
                  {/* Context / Evidence pointing to the answer */}
                  {uniqueEvidenceIds.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 border-b border-[#0A0A0A]/15 pb-2.5">
                      <span className="font-mono text-[11px] font-bold uppercase text-[#404040]">
                        {hi ? "प्रमाण:" : "Evidence:"}
                      </span>
                      {uniqueEvidenceIds.map((eid) => (
                        <ExhibitBadge key={eid} id={eid} />
                      ))}
                    </div>
                  )}

                  {/* Plain-English Answer */}
                  <p className="text-sm font-semibold leading-relaxed text-[#0A0A0A]">
                    {finding.summary}
                  </p>

                  {finding.bullets.length > 0 && (
                    <ul className="space-y-2 text-sm leading-relaxed text-[#404040]">
                      {finding.bullets.slice(0, 3).map((b, idx) => (
                        <li key={idx} className="flex gap-2">
                          <span className="font-bold text-[#0A0A0A]">•</span>
                          <span>{b.text}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}
