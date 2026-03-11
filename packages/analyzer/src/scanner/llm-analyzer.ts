// ============================================
// ShipSafe — Layer 4: LLM Analyzer
// Claude API for contextual analysis
// Speed: < 30 seconds
// ============================================

import { Finding, DetectedFramework } from "@shipsafe/shared";
import { FileInfo } from "./file-scanner";

interface LLMAnalysisInput {
  framework: DetectedFramework;
  files: FileInfo[];
  existingFindings: Finding[];
  projectSummary: string;
}

interface LLMAnalysisResult {
  findings: Finding[];
  summary: string;
  riskLevel: "low" | "medium" | "high" | "critical";
  recommendations: string[];
}

/**
 * Build the analysis prompt for Claude
 */
function buildAnalysisPrompt(input: LLMAnalysisInput): string {
  const { framework, files, existingFindings, projectSummary } = input;

  // Prepare file list (limited to relevant files)
  const relevantFiles = files
    .filter((f) => f.context === "client" || f.context === "server" || f.context === "unknown")
    .slice(0, 50)
    .map((f) => `${f.relativePath} [${f.context}] (${f.size}b)`)
    .join("\n");

  // Prepare existing findings summary
  const findingsSummary = existingFindings
    .map((f) => `- [${f.severity.toUpperCase()}] ${f.title} (${f.filePath}:${f.lineStart})`)
    .join("\n");

  return `You are ShipSafe, a production-readiness analyzer for web applications.

PROJECT CONTEXT:
- Framework: ${framework}
- Total files: ${files.length}
- Structure summary: ${projectSummary}

FILES:
${relevantFiles}

FINDINGS ALREADY DETECTED (by static analysis):
${findingsSummary || "None yet"}

YOUR TASK:
Analyze this project's architecture and identify additional security or production-readiness issues that static analysis might have missed.

Focus on:
1. Architecture patterns that are fragile or dangerous
2. Missing error handling patterns
3. Authentication/authorization gaps
4. Missing input validation on API routes
5. CORS configuration issues
6. Missing rate limiting on public endpoints
7. Environment variable misuse patterns

Respond ONLY with a JSON object (no markdown, no backticks):
{
  "findings": [
    {
      "category": "no_input_validation|cors_misconfiguration|no_rate_limiting|insecure_architecture",
      "severity": "critical|warning|info",
      "title": "Human-friendly title, no jargon",
      "description": "Plain explanation of what could go wrong",
      "filePath": "path/to/file.ts",
      "lineStart": 1,
      "lineEnd": 1
    }
  ],
  "summary": "One paragraph summary of the project's production readiness",
  "riskLevel": "low|medium|high|critical",
  "recommendations": ["Top 3 actionable recommendations"]
}

RULES:
- Maximum 5 additional findings
- Use simple language a non-developer would understand
- Focus only on REAL issues, not hypothetical ones
- Each finding must reference a specific file
- Don't repeat findings already detected by static analysis`;
}

/**
 * Call Claude API for analysis
 */
async function callClaudeAPI(
  prompt: string,
  apiKey: string
): Promise<LLMAnalysisResult> {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2000,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) {
    throw new Error(`Claude API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  const text = data.content
    .filter((c: any) => c.type === "text")
    .map((c: any) => c.text)
    .join("");

  // Parse JSON response
  const cleaned = text.replace(/```json\n?|```\n?/g, "").trim();
  return JSON.parse(cleaned);
}

/**
 * Generate a project summary from file structure
 */
function generateProjectSummary(
  framework: DetectedFramework,
  files: FileInfo[]
): string {
  const clientFiles = files.filter((f) => f.context === "client").length;
  const serverFiles = files.filter((f) => f.context === "server").length;
  const configFiles = files.filter((f) => f.context === "config").length;

  const extensions = new Map<string, number>();
  for (const f of files) {
    extensions.set(f.extension, (extensions.get(f.extension) || 0) + 1);
  }

  const topExtensions = [...extensions.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([ext, count]) => `${ext}: ${count}`)
    .join(", ");

  return (
    `${framework} project with ${files.length} files ` +
    `(${clientFiles} client, ${serverFiles} server, ${configFiles} config). ` +
    `File types: ${topExtensions}`
  );
}

/**
 * MAIN: Run LLM analysis
 */
export async function runLLMAnalysis(
  framework: DetectedFramework,
  files: FileInfo[],
  existingFindings: Finding[],
  apiKey: string
): Promise<LLMAnalysisResult> {
  const projectSummary = generateProjectSummary(framework, files);

  const prompt = buildAnalysisPrompt({
    framework,
    files,
    existingFindings,
    projectSummary,
  });

  try {
    const result = await callClaudeAPI(prompt, apiKey);

    // Add IDs to findings
    result.findings = result.findings.map((f, i) => ({
      ...f,
      id: `llm-${f.category}-${i}-${Date.now()}`,
      codeSnippet: "",
    }));

    return result;
  } catch (error) {
    console.error("LLM analysis failed:", error);
    // Return empty result on failure (don't block the scan)
    return {
      findings: [],
      summary: "AI analysis was unable to complete. Static analysis results are shown.",
      riskLevel: "medium",
      recommendations: ["Manual review recommended"],
    };
  }
}
