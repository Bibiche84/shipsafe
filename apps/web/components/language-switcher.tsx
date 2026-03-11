// ============================================
// ShipSafe — Language Switcher
// ============================================

"use client";

import { useLanguage } from "../lib/language-context";

export function LanguageSwitcher() {
  const { locale, setLocale } = useLanguage();

  return (
    <div className="flex items-center gap-1 rounded-lg border border-[#1A1A2E] p-1">
      <button
        onClick={() => setLocale("fr")}
        className="px-2 py-0.5 rounded text-xs font-bold transition-all"
        style={{
          background: locale === "fr" ? "linear-gradient(135deg, #00FF88, #00CC6A)" : "transparent",
          color: locale === "fr" ? "#000" : "#666",
        }}
      >
        FR
      </button>
      <button
        onClick={() => setLocale("en")}
        className="px-2 py-0.5 rounded text-xs font-bold transition-all"
        style={{
          background: locale === "en" ? "linear-gradient(135deg, #00FF88, #00CC6A)" : "transparent",
          color: locale === "en" ? "#000" : "#666",
        }}
      >
        EN
      </button>
    </div>
  );
}
