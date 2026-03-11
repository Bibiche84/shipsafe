// ============================================
// ShipSafe — Landing Page
// ============================================

"use client";

import { useLanguage } from "../lib/language-context";
import { LanguageSwitcher } from "../components/language-switcher";

export default function LandingPage() {
  const { t } = useLanguage();
  const l = t.landing;

  return (
    <main className="min-h-screen">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b border-[#1A1A2E]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-black text-black"
            style={{ background: "linear-gradient(135deg, #00FF88, #00CC6A)" }}>
            S
          </div>
          <span className="font-extrabold text-lg tracking-tight">ShipSafe</span>
        </div>
        <div className="flex items-center gap-4">
          <LanguageSwitcher />
          <a href="/pricing" className="text-sm text-gray-500 hover:text-gray-300 transition">{t.nav.pricing}</a>
          <a href="/login"
            className="text-sm font-semibold px-4 py-2 rounded-lg border border-[#1A1A2E] hover:border-[#00FF88] transition">
            {t.nav.signIn}
          </a>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-3xl mx-auto px-6 pt-24 pb-16 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#1A1A2E] mb-8"
          style={{ background: "#0D0D14" }}>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs text-gray-400 font-mono">{l.badge}</span>
        </div>

        <h1 className="text-4xl md:text-6xl font-extrabold leading-tight tracking-tight mb-6">
          {l.headline1}{" "}
          <span style={{ color: "#FF3366" }}>{l.headline2}</span>{" "}
          {l.headline3}
          <br />
          <span style={{ color: "#00FF88" }}>{l.headline4}</span>
        </h1>

        <p className="text-lg text-gray-500 max-w-xl mx-auto mb-10 leading-relaxed">
          {l.description}
        </p>

        {/* CTA */}
        <a href="/login" className="btn-primary inline-block px-8 py-4 text-base tracking-wide animate-pulse-glow">
          {l.cta}
        </a>
        <p className="text-xs text-gray-600 mt-3">{l.ctaSub}</p>
      </section>

      {/* Demo visual */}
      <section className="max-w-2xl mx-auto px-6 pb-20">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-sm font-mono text-gray-400">my-saas-app</div>
              <div className="text-[11px] text-gray-600">Next.js • 47 files</div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-extrabold font-mono" style={{ color: "#FF3366" }}>23</div>
              <div className="text-[10px] text-gray-600">/ 100</div>
            </div>
          </div>

          <div className="space-y-2">
            {[
              { icon: "🔴", label: "URGENT", color: "#FF3366" },
              { icon: "🔴", label: "URGENT", color: "#FF3366" },
              { icon: "🟠", label: t.findings.warning.label, color: "#FFB800" },
              { icon: "🔵", label: t.findings.info.label, color: "#3B82F6" },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-lg" style={{ background: "#0A0A0F" }}>
                <span className="text-xs">{item.icon}</span>
                <span className="text-[10px] font-bold font-mono tracking-widest" style={{ color: item.color }}>
                  {item.label}
                </span>
                <span className="text-xs text-gray-400">{l.demoFindings[i]}</span>
              </div>
            ))}
          </div>

          <button className="btn-primary w-full mt-4 py-3 text-sm tracking-wide">
            {l.autoFix}
          </button>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-3xl mx-auto px-6 pb-24">
        <h2 className="text-2xl font-extrabold text-center mb-12 tracking-tight">
          {l.howItWorks}
        </h2>
        <div className="grid md:grid-cols-3 gap-6">
          {l.steps.map((item) => (
            <div key={item.step} className="card p-5">
              <div className="text-2xl font-extrabold font-mono mb-3" style={{ color: "#00FF8830" }}>
                {item.step}
              </div>
              <h3 className="text-sm font-bold mb-2">{item.title}</h3>
              <p className="text-xs text-gray-500 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#1A1A2E] px-6 py-8 text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-5 h-5 rounded flex items-center justify-center text-[10px] font-black text-black"
            style={{ background: "linear-gradient(135deg, #00FF88, #00CC6A)" }}>
            S
          </div>
          <span className="text-sm font-bold">ShipSafe</span>
        </div>
        <p className="text-xs text-gray-600">{l.footer}</p>
      </footer>
    </main>
  );
}
