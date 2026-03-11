// ============================================
// ShipSafe — Main Analyzer Orchestrator
// Runs all 4 analysis layers in sequence
// ============================================

import { ScanResult, ScanStatus, Finding, Fix } from "@shipsafe/shared";
import { scanProjectStructure, ProjectStructure } from "./scanner/file-scanner";
import { runPatternMatching } from "./scanner/pattern-matcher";
import { runASTAnalysis } from "./scanner/ast-analyzer";
import { runLLMAnalysis } from "./scanner/llm-analyzer";
import { calculateScore } from "./scanner/score-calculator";
import { generateProxyFixes } from "./fixers/proxy-generator";
import { generateFrontendFixes } from "./fixers/frontend-rewriter";
import { generateEnvFixes } from "./fixers/env-generator";

export type ProgressCallback = (status: ScanStatus, progress: number, message: string) => void;

export interface AnalyzerOptions {
  projectPath: string;
  anthropicApiKey?: string;
  onProgress?: ProgressCallback;
  skipLLM?: boolean;           // Skip LLM for testing / cost saving
}

/**
 * Deduplicate findings by file+line combination
 */
function deduplicateFindings(findings: Finding[]): Finding[] {
  const seen = new Set<string>();
  return findings.filter((f) => {
    const key = `${f.category}:${f.filePath}:${f.lineStart}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * MAIN: Run complete analysis pipeline
 */
export async function analyzeProject(options: AnalyzerOptions): Promise<ScanResult> {
  const { projectPath, anthropicApiKey, onProgress, skipLLM } = options;
  const startTime = Date.now();

  const report = (status: ScanStatus, progress: number, message: string) => {
    onProgress?.(status, progress, message);
  };

  // =============================================
  // LAYER 1: File Structure Analysis
  // =============================================
  report("analyzing_structure", 10, "Analyzing project structure...");

  let structure: ProjectStructure;
  try {
    structure = scanProjectStructure(projectPath);
  } catch (error) {
    return createFailedResult(`Failed to scan project structure: ${error}`);
  }

  report("analyzing_structure", 20, `Found ${structure.totalFiles} files — ${structure.framework} project`);

  // =============================================
  // LAYER 2: Pattern Matching
  // =============================================
  report("scanning_secrets", 25, "Scanning for exposed secrets...");

  const { secretFindings, apiFindings: patternApiFindings } = runPatternMatching(structure.files);

  report("scanning_secrets", 40, `Found ${secretFindings.length} potential secrets`);

  // =============================================
  // LAYER 3: AST Analysis
  // =============================================
  report("analyzing_apis", 45, "Deep-scanning API calls...");

  const astFindings = runASTAnalysis(structure.files);

  report("analyzing_apis", 65, `Found ${astFindings.length} API issues via code analysis`);

  // =============================================
  // LAYER 4: LLM Analysis (optional)
  // =============================================
  let llmFindings: Finding[] = [];

  if (!skipLLM && anthropicApiKey) {
    report("llm_analysis", 70, "AI is reviewing your architecture...");

    const allFindingsSoFar = [
      ...structure.findings,
      ...secretFindings,
      ...patternApiFindings,
      ...astFindings,
    ];

    try {
      const llmResult = await runLLMAnalysis(
        structure.framework,
        structure.files,
        allFindingsSoFar,
        anthropicApiKey
      );
      llmFindings = llmResult.findings;
    } catch (error) {
      console.error("LLM analysis skipped due to error:", error);
    }

    report("llm_analysis", 80, "AI analysis complete");
  } else {
    report("llm_analysis", 80, "Skipping AI analysis");
  }

  // =============================================
  // COMBINE & DEDUPLICATE ALL FINDINGS
  // =============================================
  const allFindings = deduplicateFindings([
    ...structure.findings,
    ...secretFindings,
    ...patternApiFindings,
    ...astFindings,
    ...llmFindings,
  ]);

  // =============================================
  // GENERATE FIXES
  // =============================================
  report("generating_fixes", 85, "Generating automatic fixes...");

  const proxyFixes = generateProxyFixes(allFindings, structure.framework);

  const frontendFixes = generateFrontendFixes(
    allFindings,
    structure.files.map((f) => ({
      relativePath: f.relativePath,
      absolutePath: f.absolutePath,
    }))
  );

  const envFixes = generateEnvFixes(allFindings, structure.files, projectPath);

  const allFixes = [...proxyFixes, ...frontendFixes, ...envFixes];

  // Mark findings that have fixes
  for (const fix of allFixes) {
    const finding = allFindings.find((f) => f.id === fix.findingId);
    if (finding) {
      finding.fix = fix;
    }
  }

  // =============================================
  // CALCULATE SCORE
  // =============================================
  const scoreResult = calculateScore(allFindings, structure);

  report("completed", 100, `Scan complete — Score: ${scoreResult.score}/100`);

  const duration = Date.now() - startTime;

  return {
    id: `scan-${Date.now()}`,
    repoId: "",
    status: "completed",
    score: scoreResult.score,
    framework: structure.framework,
    totalFiles: structure.totalFiles,
    filesAnalyzed: structure.files.filter(
      (f) => f.extension.match(/\.(js|jsx|ts|tsx|mjs)$/)
    ).length,
    findings: allFindings,
    fixes: allFixes,
    startedAt: new Date(startTime).toISOString(),
    completedAt: new Date().toISOString(),
    duration,
  };
}

function createFailedResult(error: string): ScanResult {
  return {
    id: `scan-failed-${Date.now()}`,
    repoId: "",
    status: "failed",
    score: 0,
    framework: "unknown",
    totalFiles: 0,
    filesAnalyzed: 0,
    findings: [],
    fixes: [],
    startedAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
    duration: 0,
  };
}

// Re-export everything
export { scanProjectStructure } from "./scanner/file-scanner";
export { runPatternMatching } from "./scanner/pattern-matcher";
export { runASTAnalysis } from "./scanner/ast-analyzer";
export { runLLMAnalysis } from "./scanner/llm-analyzer";
export { calculateScore } from "./scanner/score-calculator";
export { generateProxyFixes } from "./fixers/proxy-generator";
export { generateFrontendFixes } from "./fixers/frontend-rewriter";
export { generateEnvFixes } from "./fixers/env-generator";
