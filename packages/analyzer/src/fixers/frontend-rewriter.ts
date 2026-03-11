// ============================================
// ShipSafe — Frontend Rewriter
// Rewrites dangerous fetch calls to use
// backend proxies instead
// ============================================

import * as fs from "fs";
import { Finding, Fix, FileChange } from "@shipsafe/shared";

interface RewriteRule {
  filePath: string;
  originalUrl: string;
  newUrl: string;
  removeHeaders: string[];  // Header keys to strip
}

/**
 * Map a detected dangerous URL to its proxy route
 */
function mapUrlToProxy(url: string): string | null {
  if (url.match(/openai\.com/i)) return "/api/openai";
  if (url.match(/anthropic\.com/i)) return "/api/anthropic";
  if (url.match(/stripe\.com/i)) return "/api/stripe";
  if (url.match(/twilio\.com/i)) return "/api/twilio";
  if (url.match(/sendgrid\.com/i)) return "/api/sendgrid";
  // Generic: derive route name from domain
  try {
    const domain = new URL(url).hostname.split(".")[0];
    return `/api/proxy-${domain}`;
  } catch {
    return null;
  }
}

/**
 * Generate a unified diff between old and new content
 */
function generateDiff(filePath: string, oldContent: string, newContent: string): string {
  const oldLines = oldContent.split("\n");
  const newLines = newContent.split("\n");
  const diff: string[] = [`--- a/${filePath}`, `+++ b/${filePath}`];

  let i = 0;
  let j = 0;

  while (i < oldLines.length || j < newLines.length) {
    if (i < oldLines.length && j < newLines.length && oldLines[i] === newLines[j]) {
      i++;
      j++;
      continue;
    }

    // Found a difference — output context
    const contextStart = Math.max(0, i - 2);
    diff.push(`@@ -${contextStart + 1} @@`);

    // Show removed lines
    while (i < oldLines.length && (j >= newLines.length || oldLines[i] !== newLines[j])) {
      diff.push(`- ${oldLines[i]}`);
      i++;
    }

    // Show added lines  
    while (j < newLines.length && (i >= oldLines.length || oldLines[i] !== newLines[j])) {
      diff.push(`+ ${newLines[j]}`);
      j++;
    }
  }

  return diff.join("\n");
}

/**
 * Rewrite a single file's fetch calls
 */
function rewriteFile(filePath: string, absolutePath: string, rules: RewriteRule[]): FileChange | null {
  let content: string;
  try {
    content = fs.readFileSync(absolutePath, "utf-8");
  } catch {
    return null;
  }

  const originalContent = content;
  let modified = false;

  for (const rule of rules) {
    if (rule.filePath !== filePath) continue;

    // Replace URL in fetch/axios calls
    // Handle: fetch("https://api.openai.com/...") → fetch("/api/openai")
    const urlRegex = new RegExp(
      `(fetch|axios\\.[a-z]+)\\s*\\(\\s*["'\`]${escapeRegex(rule.originalUrl)}[^"'\`]*["'\`]`,
      "g"
    );

    content = content.replace(urlRegex, (match) => {
      modified = true;
      // Replace URL but keep the function call structure
      return match.replace(/["'`]https?:\/\/[^"'`]+["'`]/, `"${rule.newUrl}"`);
    });

    // Remove Authorization headers that contain secrets
    // Pattern: "Authorization": "Bearer sk-xxx..."
    const authHeaderRegex = /["']Authorization["']\s*:\s*["'][^"']*(?:sk-|Bearer\s+sk-|AKIA)[^"']*["']\s*,?\s*\n?/g;
    const newContent = content.replace(authHeaderRegex, () => {
      modified = true;
      return "";
    });
    content = newContent;

    // Remove x-api-key headers with secrets
    const apiKeyHeaderRegex = /["'](?:x-api-key|apikey|api-key)["']\s*:\s*["'][^"']+["']\s*,?\s*\n?/gi;
    content = content.replace(apiKeyHeaderRegex, () => {
      modified = true;
      return "";
    });

    // Clean up empty headers objects
    content = content.replace(/headers\s*:\s*\{\s*\n?\s*\}\s*,?\s*/g, () => {
      return "";
    });

    // Clean up process.env.NEXT_PUBLIC_*SECRET* references
    content = content.replace(
      /process\.env\.NEXT_PUBLIC_\w*(SECRET|PRIVATE|KEY)\w*/g,
      (match) => {
        // Don't replace publishable keys
        if (match.match(/PUBLISHABLE|PUBLIC_KEY|ANON/i)) return match;
        modified = true;
        return `"" /* TODO: Removed by ShipSafe — this secret is now handled by the backend proxy */`;
      }
    );
  }

  if (!modified) return null;

  return {
    path: filePath,
    content,
    diff: generateDiff(filePath, originalContent, content),
  };
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * MAIN: Generate frontend rewrite fixes
 */
export function generateFrontendFixes(
  findings: Finding[],
  files: { relativePath: string; absolutePath: string }[]
): Fix[] {
  const apiFindings = findings.filter(
    (f) => f.category === "dangerous_api_call" || f.category === "no_backend_proxy"
  );

  if (apiFindings.length === 0) return [];

  // Build rewrite rules from findings
  const rules: RewriteRule[] = [];
  for (const finding of apiFindings) {
    const urlMatch = finding.codeSnippet?.match(/https?:\/\/[^\s"'`),]+/);
    if (!urlMatch) continue;

    const proxyUrl = mapUrlToProxy(urlMatch[0]);
    if (!proxyUrl) continue;

    rules.push({
      filePath: finding.filePath,
      originalUrl: urlMatch[0],
      newUrl: proxyUrl,
      removeHeaders: ["Authorization", "x-api-key"],
    });
  }

  // Group rules by file and generate fixes
  const fileMap = new Map<string, RewriteRule[]>();
  for (const rule of rules) {
    const existing = fileMap.get(rule.filePath) || [];
    existing.push(rule);
    fileMap.set(rule.filePath, existing);
  }

  const fixes: Fix[] = [];

  for (const [filePath, fileRules] of fileMap) {
    const fileInfo = files.find((f) => f.relativePath === filePath);
    if (!fileInfo) continue;

    const change = rewriteFile(filePath, fileInfo.absolutePath, fileRules);
    if (!change) continue;

    const providers = fileRules.map((r) => {
      try { return new URL(r.originalUrl).hostname; } catch { return "API"; }
    });

    fixes.push({
      id: `fix-rewrite-${filePath}-${Date.now()}`,
      findingId: apiFindings.find((f) => f.filePath === filePath)?.id || "",
      description:
        `Rewrite ${filePath} to use backend proxies instead of calling ${providers.join(", ")} directly.`,
      filesModified: [change],
      filesCreated: [],
    });
  }

  return fixes;
}
