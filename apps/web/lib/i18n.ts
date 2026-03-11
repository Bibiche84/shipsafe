// ============================================
// ShipSafe — Translations (FR / EN)
// ============================================

export type Locale = "en" | "fr";

const translations = {
  en: {
    nav: {
      pricing: "Pricing",
      signIn: "Sign In",
    },
    landing: {
      badge: "For vibe coders who want to ship safe",
      headline1: "Your AI-generated app",
      headline2: "isn't safe",
      headline3: "for production.",
      headline4: "We fix that.",
      description:
        "Connect your GitHub. We scan your code for exposed API keys, dangerous calls, and architecture issues. Then we fix them automatically.",
      cta: "Scan my project — Free",
      ctaSub: "3 free scans • No credit card",
      howItWorks: "Three clicks to production",
      steps: [
        { step: "01", title: "Connect GitHub", desc: "Sign in and select your repo. Takes 10 seconds." },
        { step: "02", title: "We scan everything", desc: "Secrets, APIs, architecture. Results in 30 seconds." },
        { step: "03", title: "One-click fix", desc: "We generate proxies, rewrite code, create a PR." },
      ],
      footer: "From vibe code to production.",
      demoFindings: [
        "Your OpenAI key is visible to anyone",
        "Stripe is called from the browser",
        "No backend proxy for API calls",
        "Add a .env.example for your team",
      ],
      autoFix: "⚡ AUTO-FIX ALL ISSUES",
    },
    dashboard: {
      scansRemaining: (n: number) => `${n} scans remaining`,
      yourProjects: "Your Projects",
      subtitle: "Select a repo to scan for production issues",
      addRepo: "+ Add Repo",
      scanned: (time: string) => `Scanned ${time}`,
      scan: "Scan",
      rescan: "Re-scan",
      scanning: "Scanning...",
      upgradeCTA: "Upgrade to Pro for unlimited scans and automatic fixes",
      upgradeBtn: "Upgrade — $19/mo",
    },
    results: {
      notReady: "Not production ready",
      lookingBetter: "Looking much better!",
      afterFix: (from: number, to: number) =>
        `Your project went from ${from} to ${to}. Review the PR and merge to ship safely.`,
      summary: (c: number, w: number, t: number) =>
        `${c} critical • ${w} warnings • ${t} tips`,
      autoFix: (n: number) => `⚡ AUTO-FIX ${n} ISSUES`,
      applying: "Applying fixes...",
      viewPR: "View Pull Request →",
      rescan: "Re-scan",
      fixesApplied: "Fixes applied",
      prCreated:
        "A pull request has been created on your repo. Review the changes and merge when ready.",
      criticalIssues: (n: number) => `Critical Issues (${n})`,
      warnings: (n: number) => `Warnings (${n})`,
      tips: (n: number) => `Tips (${n})`,
    },
    findings: {
      critical: { label: "URGENT", tagline: "This will cost you money or expose your users" },
      warning: { label: "RISKY", tagline: "This could break in production" },
      info: { label: "TIP", tagline: "This would make your app better" },
      autoFixable: "AUTO-FIXABLE",
      fixButton: "FIX THIS ISSUE",
    },
    score: {
      productionReady: "Production Ready",
      almostThere: "Almost There",
      needsWork: "Needs Work",
      atRisk: "At Risk",
      dangerous: "Dangerous",
    },
  },
  fr: {
    nav: {
      pricing: "Tarifs",
      signIn: "Connexion",
    },
    landing: {
      badge: "Pour les vibe coders qui veulent shipper en sécurité",
      headline1: "Ton app générée par IA",
      headline2: "n'est pas prête",
      headline3: "pour la prod.",
      headline4: "On règle ça.",
      description:
        "Connecte ton GitHub. On scanne ton code pour les clés API exposées, les appels dangereux et les problèmes d'architecture. Puis on les corrige automatiquement.",
      cta: "Scanner mon projet — Gratuit",
      ctaSub: "3 scans gratuits • Sans CB",
      howItWorks: "3 clics jusqu'à la prod",
      steps: [
        { step: "01", title: "Connecte GitHub", desc: "Connecte-toi et sélectionne ton repo. 10 secondes." },
        { step: "02", title: "On scanne tout", desc: "Secrets, APIs, architecture. Résultats en 30 secondes." },
        { step: "03", title: "Fix en un clic", desc: "On génère des proxies, réécrit le code, crée une PR." },
      ],
      footer: "Du vibe code à la prod.",
      demoFindings: [
        "Ta clé OpenAI est visible par tout le monde",
        "Stripe est appelé depuis le navigateur",
        "Aucun proxy backend pour les appels API",
        "Ajoute un .env.example pour ton équipe",
      ],
      autoFix: "⚡ CORRIGER TOUS LES PROBLÈMES",
    },
    dashboard: {
      scansRemaining: (n: number) => `${n} scans restants`,
      yourProjects: "Mes Projets",
      subtitle: "Sélectionne un repo à scanner",
      addRepo: "+ Ajouter un Repo",
      scanned: (time: string) => `Scanné ${time}`,
      scan: "Scanner",
      rescan: "Re-scanner",
      scanning: "Scan en cours...",
      upgradeCTA: "Passe à Pro pour des scans illimités et des corrections automatiques",
      upgradeBtn: "Passer à Pro — 19$/mois",
    },
    results: {
      notReady: "Pas prêt pour la prod",
      lookingBetter: "Bien mieux !",
      afterFix: (from: number, to: number) =>
        `Ton projet est passé de ${from} à ${to}. Revois la PR et merge pour shipper en sécurité.`,
      summary: (c: number, w: number, t: number) =>
        `${c} critiques • ${w} avertissements • ${t} conseils`,
      autoFix: (n: number) => `⚡ CORRIGER ${n} PROBLÈMES`,
      applying: "Application des correctifs...",
      viewPR: "Voir la Pull Request →",
      rescan: "Re-scanner",
      fixesApplied: "Corrections appliquées",
      prCreated:
        "Une pull request a été créée sur ton repo. Revois les changements et merge quand tu es prêt.",
      criticalIssues: (n: number) => `Problèmes critiques (${n})`,
      warnings: (n: number) => `Avertissements (${n})`,
      tips: (n: number) => `Conseils (${n})`,
    },
    findings: {
      critical: { label: "URGENT", tagline: "Ça va te coûter de l'argent ou exposer tes utilisateurs" },
      warning: { label: "RISQUÉ", tagline: "Ça pourrait planter en prod" },
      info: { label: "CONSEIL", tagline: "Ça rendrait ton app meilleure" },
      autoFixable: "CORRIGEABLE AUTO",
      fixButton: "CORRIGER CE PROBLÈME",
    },
    score: {
      productionReady: "Prêt pour la Prod",
      almostThere: "Presque !",
      needsWork: "À améliorer",
      atRisk: "Risqué",
      dangerous: "Dangereux",
    },
  },
};

// Use a loose type so FR and EN strings are both valid
export type Translations = {
  nav: { pricing: string; signIn: string };
  landing: {
    badge: string;
    headline1: string;
    headline2: string;
    headline3: string;
    headline4: string;
    description: string;
    cta: string;
    ctaSub: string;
    howItWorks: string;
    steps: { step: string; title: string; desc: string }[];
    footer: string;
    demoFindings: string[];
    autoFix: string;
  };
  dashboard: {
    scansRemaining: (n: number) => string;
    yourProjects: string;
    subtitle: string;
    addRepo: string;
    scanned: (time: string) => string;
    scan: string;
    rescan: string;
    scanning: string;
    upgradeCTA: string;
    upgradeBtn: string;
  };
  results: {
    notReady: string;
    lookingBetter: string;
    afterFix: (from: number, to: number) => string;
    summary: (c: number, w: number, t: number) => string;
    autoFix: (n: number) => string;
    applying: string;
    viewPR: string;
    rescan: string;
    fixesApplied: string;
    prCreated: string;
    criticalIssues: (n: number) => string;
    warnings: (n: number) => string;
    tips: (n: number) => string;
  };
  findings: {
    critical: { label: string; tagline: string };
    warning: { label: string; tagline: string };
    info: { label: string; tagline: string };
    autoFixable: string;
    fixButton: string;
  };
  score: {
    productionReady: string;
    almostThere: string;
    needsWork: string;
    atRisk: string;
    dangerous: string;
  };
};

export { translations };
