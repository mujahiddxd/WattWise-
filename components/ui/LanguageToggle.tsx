"use client";

import { useLanguageStore } from "@/store/languageStore";

interface LanguageToggleProps {
  compact?: boolean;
}

export function LanguageToggle({ compact = false }: LanguageToggleProps) {
  const lang = useLanguageStore((s) => s.lang);
  const setLang = useLanguageStore((s) => s.setLang);

  return (
    <div
      className="no-print inline-flex items-center overflow-hidden border-2 border-[#0A0A0A] bg-white font-mono text-[11px] font-bold shadow-[2px_2px_0px_#0A0A0A]"
      role="group"
      aria-label="Language switch"
    >
      <button
        type="button"
        onClick={() => setLang("en")}
        className={`${compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1"} transition-colors ${
          lang === "en" ? "bg-[#0A0A0A] text-[#FACC15]" : "bg-white text-[#0A0A0A] hover:bg-[#F4F1EA]"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang("hi")}
        className={`border-l-2 border-[#0A0A0A] ${compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1"} transition-colors ${
          lang === "hi" ? "bg-[#0A0A0A] text-[#FACC15]" : "bg-white text-[#0A0A0A] hover:bg-[#F4F1EA]"
        }`}
      >
        हिंदी
      </button>
    </div>
  );
}
