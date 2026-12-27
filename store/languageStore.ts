"use client";

import { create } from "zustand";
import type { SummaryLang } from "@/lib/i18n/summary-strings";

interface LanguageStoreState {
  lang: SummaryLang;
  setLang: (lang: SummaryLang) => void;
  toggleLang: () => void;
}

/**
 * Global EN | हिंदी toggle state shared across all pages.
 * Defaults to "en" on SSR and switches instantaneously client-side with zero URL/routing changes.
 */
export const useLanguageStore = create<LanguageStoreState>((set) => ({
  lang: "en",
  setLang: (lang) => set({ lang }),
  toggleLang: () => set((s) => ({ lang: s.lang === "en" ? "hi" : "en" })),
}));
