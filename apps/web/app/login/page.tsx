// ============================================
// ShipSafe — Login Page
// ============================================

"use client";

import { useState } from "react";
import { createSupabaseBrowser } from "../../lib/supabase";
import { useLanguage } from "../../lib/language-context";
import { LanguageSwitcher } from "../../components/language-switcher";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const { t, locale } = useLanguage();

  const handleGitHubLogin = async () => {
    setLoading(true);
    const supabase = createSupabaseBrowser();
    await supabase.auth.signInWithOAuth({
      provider: "github",
      options: {
        scopes: "repo read:user user:email",
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  };

  const copy = {
    fr: {
      tagline: "Du vibe code à la prod.",
      headline: "Connecte-toi avec GitHub",
      sub: "On a besoin d'accéder à tes repos pour les scanner.",
      btn: loading ? "Redirection..." : "Continuer avec GitHub",
      perms: "Accès en lecture seule • On ne modifie rien sans ton accord",
      footer: "Du vibe code à la production.",
    },
    en: {
      tagline: "From vibe code to production.",
      headline: "Sign in with GitHub",
      sub: "We need access to your repos to scan them.",
      btn: loading ? "Redirecting..." : "Continue with GitHub",
      perms: "Read-only access • We never change anything without your approval",
      footer: "From vibe code to production.",
    },
  }[locale];

  return (
    <main className="min-h-screen flex flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b border-[#1A1A2E]">
        <a href="/" className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-black text-black"
            style={{ background: "linear-gradient(135deg, #00FF88, #00CC6A)" }}>
            S
          </div>
          <span className="font-extrabold text-lg tracking-tight">ShipSafe</span>
        </a>
        <LanguageSwitcher />
      </nav>

      {/* Login card */}
      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#1A1A2E] mb-6"
              style={{ background: "#0D0D14" }}>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs text-gray-400 font-mono">{copy.tagline}</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight mb-2">{copy.headline}</h1>
            <p className="text-sm text-gray-500">{copy.sub}</p>
          </div>

          <div className="card p-6">
            <button
              onClick={handleGitHubLogin}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 py-3.5 rounded-xl font-bold text-sm transition-all"
              style={{
                background: loading ? "#1A1A2E" : "linear-gradient(135deg, #00FF88, #00CC6A)",
                color: loading ? "#00FF88" : "#000",
                opacity: loading ? 0.7 : 1,
              }}
            >
              {/* GitHub icon */}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
              </svg>
              {copy.btn}
            </button>

            <p className="text-center text-[11px] text-gray-600 mt-4">{copy.perms}</p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-[#1A1A2E] px-6 py-6 text-center">
        <p className="text-xs text-gray-600">{copy.footer}</p>
      </footer>
    </main>
  );
}
