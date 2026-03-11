// ============================================
// ShipSafe — Score Calculator
// Computes production-readiness score (0-100)
// ============================================

import { Finding, Severity } from "@shipsafe/shared";
import { SCORE_WEIGHTS } from "@shipsafe/shared";
import { ProjectStructure } from "../scanner/file-scanner";

export interface ScoreBreakdown {
  score: number;
  label: string;
  color: string;
  penalties: { reason: string; points: number }[];
  bonuses: { reason: string; points: number }[];
}

export function calculateScore(
  findings: Finding[],
  structure: ProjectStructure
): ScoreBreakdown {
  let score = 100;
  const penalties: { reason: string; points: number }[] = [];
  const bonuses: { reason: string; points: number }[] = [];

  // --- Penalties ---
  const criticals = findings.filter((f) => f.severity === "critical");
  const warnings = findings.filter((f) => f.severity === "warning");
  const infos = findings.filter((f) => f.severity === "info");

  if (criticals.length > 0) {
    const penalty = criticals.length * Math.abs(SCORE_WEIGHTS.critical);
    score -= penalty;
    penalties.push({
      reason: `${criticals.length} critical issue${criticals.length > 1 ? "s" : ""}`,
      points: -penalty,
    });
  }

  if (warnings.length > 0) {
    const penalty = warnings.length * Math.abs(SCORE_WEIGHTS.warning);
    score -= penalty;
    penalties.push({
      reason: `${warnings.length} warning${warnings.length > 1 ? "s" : ""}`,
      points: -penalty,
    });
  }

  if (infos.length > 0) {
    const penalty = infos.length * Math.abs(SCORE_WEIGHTS.info);
    score -= penalty;
    penalties.push({
      reason: `${infos.length} suggestion${infos.length > 1 ? "s" : ""}`,
      points: -penalty,
    });
  }

  // --- Bonuses ---
  if (structure.hasEnvExample) {
    score += SCORE_WEIGHTS.has_env_example;
    bonuses.push({ reason: "Has .env.example", points: SCORE_WEIGHTS.has_env_example });
  }

  if (structure.hasGitignore && structure.envInGitignore) {
    score += SCORE_WEIGHTS.has_gitignore;
    bonuses.push({ reason: ".env is in .gitignore", points: SCORE_WEIGHTS.has_gitignore });
  }

  const hasBackend = structure.files.some((f) => f.context === "server");
  if (hasBackend) {
    score += SCORE_WEIGHTS.has_backend_routes;
    bonuses.push({ reason: "Has backend API routes", points: SCORE_WEIGHTS.has_backend_routes });
  }

  if (criticals.length === 0 && !findings.some((f) => f.category === "exposed_secret")) {
    score += SCORE_WEIGHTS.no_secrets_exposed;
    bonuses.push({ reason: "No secrets exposed", points: SCORE_WEIGHTS.no_secrets_exposed });
  }

  if (!findings.some((f) => f.category === "dangerous_api_call")) {
    score += SCORE_WEIGHTS.all_apis_proxied;
    bonuses.push({ reason: "All APIs properly proxied", points: SCORE_WEIGHTS.all_apis_proxied });
  }

  // Clamp
  score = Math.max(0, Math.min(100, score));

  // Label
  let label: string;
  let color: string;
  if (score >= 90) { label = "Production Ready"; color = "#00FF88"; }
  else if (score >= 70) { label = "Almost There"; color = "#88FF00"; }
  else if (score >= 50) { label = "Needs Work"; color = "#FFB800"; }
  else if (score >= 25) { label = "At Risk"; color = "#FF8800"; }
  else { label = "Dangerous"; color = "#FF3366"; }

  return { score, label, color, penalties, bonuses };
}
