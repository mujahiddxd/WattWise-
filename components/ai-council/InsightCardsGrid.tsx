"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { Search, Scale, Zap, Lightbulb } from "lucide-react";
import { ExhibitBadge } from "@/components/ui/ExhibitBadge";
import type { InvestigationResult } from "@/types";

interface InsightCardsGridProps {
  investigationResult: InvestigationResult;
  copy: {
    invWhatHappened: string;
    invRealityCheck: string;
    invWhatToDo: string;
  };
}

function renderHighlightedText(
  text: string,
  pattern: RegExp,
  hlGroup: string
) {
  const parts = text.split(pattern);
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <span
        key={idx}
        data-hl={hlGroup}
        className="rounded px-0.5 transition-colors"
      >
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

export function InsightCardsGrid({
  investigationResult,
  copy,
}: InsightCardsGridProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const forensicsEvidence = Array.from(
    new Set(
      investigationResult.agents.forensics.bullets
        .slice(0, 2)
        .flatMap((b) => b.evidenceIds)
    )
  ).slice(0, 3);

  const skepticEvidence = Array.from(
    new Set(
      investigationResult.agents.skeptic.bullets
        .slice(0, 2)
        .flatMap((b) => b.evidenceIds)
    )
  ).slice(0, 3);

  const auditorEvidence = Array.from(
    new Set(
      investigationResult.agents.auditor.bullets
        .slice(0, 2)
        .flatMap((b) => b.evidenceIds)
    )
  ).slice(0, 3);

  // Coordinated 5.5-second GSAP timeline: 3 independent, contained card animations
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    let hasPlayed = false;
    let ctx: gsap.Context | null = null;

    const runTimeline = () => {
      if (hasPlayed) return;
      hasPlayed = true;

      ctx = gsap.context(() => {
        const q = (sel: string) => Array.from(root.querySelectorAll<HTMLElement>(sel));
        const qs = <T extends Element>(sel: string) => root.querySelector<T>(sel);

        const cards = q("[data-insight-card]");
        const scanBlue = qs<HTMLElement>('[data-scan-beam="forensics"]');
        const scanOrange = qs<HTMLElement>('[data-scan-beam="skeptic"]');
        const scanGreen = qs<HTMLElement>('[data-scan-beam="auditor"]');
        const pulseBlue = qs<HTMLElement>('[data-complete-pulse="forensics"]');
        const pulseOrange = qs<HTMLElement>('[data-complete-pulse="skeptic"]');
        const pulseGreen = qs<HTMLElement>('[data-complete-pulse="auditor"]');
        const savingsArrow = qs<HTMLElement>("[data-savings-arrow]");

        const tl = gsap.timeline();

        // --- INITIAL STATE ---
        tl.set(cards, { opacity: 0, y: 18 });
        tl.set(q("[data-card-heading]"), { opacity: 0, y: -6 });
        tl.set(q("[data-card-icon]"), { scale: 0.7, opacity: 0 });
        tl.set(q("[data-bullet-item]"), { opacity: 0, x: -10 });
        tl.set(q('[data-insight-card="forensics"] [data-ev-node]'), {
          opacity: 0,
          y: -14,
          scale: 1.4,
          rotate: -6,
        });
        tl.set(q('[data-insight-card="skeptic"] [data-ev-node]'), {
          opacity: 0,
          scale: 0.85,
        });
        tl.set(q('[data-insight-card="auditor"] [data-ev-node]'), {
          opacity: 0,
          y: -14,
          scale: 1.4,
          rotate: -6,
        });

        [scanBlue, scanOrange, scanGreen].forEach((beam) => {
          if (beam) tl.set(beam, { xPercent: -120, opacity: 0 });
        });
        [pulseBlue, pulseOrange, pulseGreen].forEach((pulse) => {
          if (pulse) tl.set(pulse, { opacity: 0 });
        });

        // =========================================================
        // 0–0.6s: All three cards & headings enter simultaneously
        // =========================================================
        tl.to(
          cards,
          { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" },
          0
        )
          .to(
            q("[data-card-heading]"),
            { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" },
            0.25
          )
          .to(
            q("[data-card-icon]"),
            { scale: 1, opacity: 1, duration: 0.4, ease: "back.out(1.6)" },
            0.25
          );

        // =========================================================
        // 0.6–2.4s: Scanning beams sweep horizontally inside each card
        // =========================================================
        [scanBlue, scanOrange, scanGreen].forEach((beam) => {
          if (!beam) return;
          tl.to(beam, { opacity: 1, duration: 0.15 }, 0.6)
            .to(
              beam,
              { xPercent: 360, duration: 1.65, ease: "power2.inOut" },
              0.65
            )
            .to(beam, { opacity: 0, duration: 0.2 }, 2.2);
        });

        // =========================================================
        // 1.0–3.2s: Progressive bullet reveal & temporary highlights
        // =========================================================
        tl.to(
          q('[data-insight-card="forensics"] [data-bullet-item]'),
          { opacity: 1, x: 0, duration: 0.45, stagger: 0.3, ease: "power2.out" },
          1.0
        )
          .to(
            q('[data-insight-card="skeptic"] [data-bullet-item]'),
            { opacity: 1, x: 0, duration: 0.45, stagger: 0.3, ease: "power2.out" },
            1.0
          )
          .to(
            q('[data-insight-card="auditor"] [data-bullet-item]'),
            { opacity: 1, x: 0, duration: 0.45, stagger: 0.35, ease: "power2.out" },
            1.0
          );

        // Temporary highlights inside each card
        tl.to(
          q('[data-hl="blue"]'),
          { backgroundColor: "rgba(59,130,246,0.26)", duration: 0.35 },
          1.5
        ).to(
          q('[data-hl="blue"]'),
          { backgroundColor: "transparent", duration: 0.6 },
          2.6
        );

        tl.to(
          q('[data-hl="orange"]'),
          { backgroundColor: "rgba(251,146,60,0.28)", duration: 0.35 },
          1.6
        ).to(
          q('[data-hl="orange"]'),
          { backgroundColor: "transparent", duration: 0.6 },
          2.7
        );

        tl.to(
          q('[data-hl="green"]'),
          { backgroundColor: "rgba(34,197,94,0.28)", duration: 0.35, stagger: 0.2 },
          1.7
        ).to(
          q('[data-hl="green"]'),
          { backgroundColor: "transparent", duration: 0.6 },
          2.9
        );

        // =========================================================
        // 2.8–4.2s: Evidence badge animations inside each card
        // =========================================================
        // Blue: physical stamping animation
        tl.to(
          q('[data-insight-card="forensics"] [data-ev-node]'),
          {
            opacity: 1,
            y: 0,
            scale: 1,
            rotate: 0,
            duration: 0.35,
            stagger: 0.16,
            ease: "back.out(1.6)",
          },
          2.8
        );

        // Orange: individual illumination & pop
        tl.to(
          q('[data-insight-card="skeptic"] [data-ev-node]'),
          {
            opacity: 1,
            scale: 1.08,
            duration: 0.28,
            stagger: 0.22,
            ease: "power2.out",
          },
          2.85
        ).to(
          q('[data-insight-card="skeptic"] [data-ev-node]'),
          {
            scale: 1,
            duration: 0.25,
            stagger: 0.22,
            ease: "power2.inOut",
          },
          3.15
        );

        // Green: stamping animation + subtle Savings arrow nudge
        tl.to(
          q('[data-insight-card="auditor"] [data-ev-node]'),
          {
            opacity: 1,
            y: 0,
            scale: 1,
            rotate: 0,
            duration: 0.35,
            stagger: 0.16,
            ease: "back.out(1.6)",
          },
          2.9
        );

        if (savingsArrow) {
          tl.to(
            savingsArrow,
            { x: 4, duration: 0.25, repeat: 3, yoyo: true, ease: "sine.inOut" },
            3.6
          );
        }

        // =========================================================
        // 4.2–5.5s: Subtle completion pulse inside each card
        // =========================================================
        if (pulseBlue) {
          tl.to(
            pulseBlue,
            {
              opacity: 1,
              boxShadow: "inset 0 0 0 2.5px rgba(59,130,246,0.55)",
              duration: 0.45,
              ease: "power2.out",
            },
            4.2
          ).to(pulseBlue, { opacity: 0, duration: 0.65, ease: "power2.inOut" }, 4.8);
        }

        if (pulseOrange) {
          tl.to(
            pulseOrange,
            {
              opacity: 1,
              boxShadow: "inset 0 0 0 2.5px rgba(251,146,60,0.6)",
              duration: 0.45,
              ease: "power2.out",
            },
            4.25
          ).to(pulseOrange, { opacity: 0, duration: 0.65, ease: "power2.inOut" }, 4.85);
        }

        if (pulseGreen) {
          tl.to(
            pulseGreen,
            {
              opacity: 1,
              boxShadow: "inset 0 0 0 2.5px rgba(34,197,94,0.6)",
              duration: 0.45,
              ease: "power2.out",
            },
            4.3
          ).to(pulseGreen, { opacity: 0, duration: 0.65, ease: "power2.inOut" }, 4.9);
        }
      }, root);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          runTimeline();
        }
      },
      { threshold: 0.12 }
    );

    observer.observe(root);
    return () => {
      observer.disconnect();
      ctx?.revert();
    };
  }, []);

  return (
    <div ref={containerRef} className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {/* Card 1: What Happened (Forensics - Blue) */}
      <div
        data-insight-card="forensics"
        className="relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 border-[#0A0A0A] p-5 shadow-[4px_4px_0px_#0A0A0A] ring-1 ring-inset ring-white/80 backdrop-blur-xl transition-transform hover:-translate-y-0.5"
        style={{
          background:
            "radial-gradient(circle at 18% 15%, rgba(59,130,246,0.22), rgba(255,255,255,0.78) 65%)",
        }}
      >
        {/* Contained animation layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
        >
          <div
            data-scan-beam="forensics"
            className="absolute inset-y-0 left-0 w-24 opacity-0"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(59,130,246,0.28), rgba(59,130,246,0.06), transparent)",
              transform: "skewX(-16deg)",
            }}
          />
          <div
            data-complete-pulse="forensics"
            className="absolute inset-0 rounded-2xl opacity-0"
          />
        </div>

        <div className="relative z-10 space-y-3">
          <div data-card-heading className="flex items-center gap-2">
            <span
              data-card-icon
              className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#0A0A0A] bg-[#3B82F6] text-white"
            >
              <Search className="h-4 w-4" />
            </span>
            <h3 className="font-display text-sm font-bold uppercase tracking-tight text-[#0A0A0A]">
              {copy.invWhatHappened}
            </h3>
          </div>
          <ul className="space-y-2 text-sm leading-relaxed text-[#0A0A0A]">
            {investigationResult.agents.forensics.bullets
              .slice(0, 2)
              .map((b, i) => (
                <li key={i} data-bullet-item className="flex gap-2">
                  <span className="font-bold">•</span>
                  <span>
                    {renderHighlightedText(
                      b.text,
                      /(₹[\d,]+|\+?\d+(?:\.\d+)?%)/g,
                      "blue"
                    )}
                  </span>
                </li>
              ))}
          </ul>
        </div>
        <div className="relative z-10 mt-3 flex flex-wrap gap-1.5 border-t border-[#0A0A0A]/15 pt-2.5">
          {forensicsEvidence.map((eid) => (
            <div key={eid} data-ev-node={`forensics:${eid}`}>
              <ExhibitBadge id={eid} />
            </div>
          ))}
        </div>
      </div>

      {/* Card 2: Reality Check (Skeptic - Orange) */}
      <div
        data-insight-card="skeptic"
        className="relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 border-[#0A0A0A] p-5 shadow-[4px_4px_0px_#0A0A0A] ring-1 ring-inset ring-white/80 backdrop-blur-xl transition-transform hover:-translate-y-0.5"
        style={{
          background:
            "radial-gradient(circle at 18% 15%, rgba(251,146,60,0.24), rgba(255,255,255,0.78) 65%)",
        }}
      >
        {/* Contained animation layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
        >
          <div
            data-scan-beam="skeptic"
            className="absolute inset-y-0 left-0 w-24 opacity-0"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(251,146,60,0.32), rgba(251,146,60,0.08), transparent)",
              transform: "skewX(-16deg)",
            }}
          />
          <div
            data-complete-pulse="skeptic"
            className="absolute inset-0 rounded-2xl opacity-0"
          />
        </div>

        <div className="relative z-10 space-y-3">
          <div data-card-heading className="flex items-center gap-2">
            <span
              data-card-icon
              className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#0A0A0A] bg-[#FB923C] text-[#0A0A0A]"
            >
              <Scale className="h-4 w-4" />
            </span>
            <h3 className="font-display text-sm font-bold uppercase tracking-tight text-[#0A0A0A]">
              {copy.invRealityCheck}
            </h3>
          </div>
          <ul className="space-y-2 text-sm leading-relaxed text-[#0A0A0A]">
            {investigationResult.agents.skeptic.bullets
              .slice(0, 2)
              .map((b, i) => (
                <li key={i} data-bullet-item className="flex gap-2">
                  <span className="font-bold">•</span>
                  <span>
                    {renderHighlightedText(
                      b.text,
                      /(cannot prove|check equipment physically|don't add them|do not add|not prove)/gi,
                      "orange"
                    )}
                  </span>
                </li>
              ))}
          </ul>
        </div>
        <div className="relative z-10 mt-3 flex flex-wrap gap-1.5 border-t border-[#0A0A0A]/15 pt-2.5">
          {skepticEvidence.map((eid) => (
            <div key={eid} data-ev-node={`skeptic:${eid}`}>
              <ExhibitBadge id={eid} />
            </div>
          ))}
        </div>
      </div>

      {/* Card 3: What to Do First (Chief Auditor - Green) */}
      <div
        data-insight-card="auditor"
        className="relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 border-[#0A0A0A] p-5 shadow-[4px_4px_0px_#0A0A0A] ring-1 ring-inset ring-white/80 backdrop-blur-xl transition-transform hover:-translate-y-0.5"
        style={{
          background:
            "radial-gradient(circle at 18% 15%, rgba(34,197,94,0.22), rgba(255,255,255,0.78) 65%)",
        }}
      >
        {/* Contained animation layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
        >
          <div
            data-scan-beam="auditor"
            className="absolute inset-y-0 left-0 w-24 opacity-0"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(34,197,94,0.28), rgba(34,197,94,0.06), transparent)",
              transform: "skewX(-16deg)",
            }}
          />
          <div
            data-complete-pulse="auditor"
            className="absolute inset-0 rounded-2xl opacity-0"
          />
        </div>

        <div className="relative z-10 space-y-3">
          <div data-card-heading className="flex items-center gap-2">
            <span
              data-card-icon
              className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#0A0A0A] bg-[#22C55E] text-[#0A0A0A]"
            >
              <Zap className="h-4 w-4" />
            </span>
            <h3 className="font-display text-sm font-bold uppercase tracking-tight text-[#0A0A0A]">
              {copy.invWhatToDo}
            </h3>
          </div>
          <ul className="space-y-2 text-sm leading-relaxed text-[#0A0A0A]">
            {investigationResult.agents.auditor.bullets
              .slice(0, 2)
              .map((b, i) => (
                <li key={i} data-bullet-item className="flex gap-2">
                  <span className="font-bold">•</span>
                  <span>
                    {renderHighlightedText(
                      b.text,
                      /(\d+\s+free\s+schedule\s+fixes|free\s+schedule\s+fixes|₹0)/gi,
                      "green"
                    )}
                  </span>
                </li>
              ))}
          </ul>
        </div>
        <div className="relative z-10 mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#0A0A0A]/15 pt-2.5">
          <div className="flex flex-wrap gap-1.5">
            {auditorEvidence.map((eid) => (
              <div key={eid} data-ev-node={`auditor:${eid}`}>
                <ExhibitBadge id={eid} />
              </div>
            ))}
          </div>
          <Link
            href="/savings"
            className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase underline hover:text-[#22C55E]"
          >
            <Lightbulb className="h-3 w-3" />
            <span>Savings</span>
            <span data-savings-arrow className="inline-block">
              →
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
