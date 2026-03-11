// ============================================
// ShipSafe — Layer 2: Pattern Matcher
// Regex-based detection of secrets and APIs
// Speed: < 5 seconds
// ============================================

import * as fs from "fs";
import { Finding, Severity } from "@shipsafe/shared";
import { SECRET_PATTERNS, DANGEROUS_API_PATTERNS } from "@shipsafe/shared";
import { FileInfo } from "./file-scanner";

interface PatternMatch {
  pattern: string;
  value: string;
  line: number;
  column: number;
}

/**
 * Calculate Shannon entropy of a string
 * High entropy (> 4.5) suggests a random secret
 */
function shannonEntropy(str: string): number {
  const freq: Record<string, number> = {};
  for (const char of str) {
    freq[char] = (freq[char] || 0) + 1;
  }
  const len = str.length;
  let entropy = 0;
  for (const count of Object.values(freq)) {
    const p = count / len;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

/**
 * Check if a string is likely a false positive
 */
function isFalsePositive(value: string, filePath: string): boolean {
  // CSS hashes, base64 images, common patterns
  if (filePath.match(/\.(css|scss|less|svg)$/)) return true;
  if (value.startsWith("data:image")) return true;
  if (value.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)) return true; // UUID
  if (value.match(/^(localhost|127\.0\.0\.1|0\.0\.0\.0)/)) return true;
  if (value.match(/^https?:\/\/(localhost|127\.0\.0\.1)/)) return true;
  if (value === "your-api-key-here" || value === "xxx" || value === "TODO") return true;
  if (value.match(/^(test|demo|example|placeholder|dummy|fake|mock)/i)) return true;
  return false;
}

/**
 * Scan a single file for secret patterns
 */
function scanFileForSecrets(file: FileInfo): Finding[] {
  const findings: Finding[] = [];

  // Skip non-code files (but include .env files)
  if (!file.extension.match(/\.(js|jsx|ts|tsx|mjs|cjs|py|env|json|yaml|yml)$/)) {
    return findings;
  }

  let content: string;
  try {
    content = fs.readFileSync(file.absolutePath, "utf-8");
  } catch {
    return findings;
  }

  const lines = content.split("\n");

  for (const pattern of SECRET_PATTERNS) {
    // Reset regex state
    pattern.regex.lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = pattern.regex.exec(content)) !== null) {
      const value = match[0];

      // Skip false positives
      if (isFalsePositive(value, file.relativePath)) continue;

      // Find line number
      const upToMatch = content.substring(0, match.index);
      const lineNumber = upToMatch.split("\n").length;
      const lineContent = lines[lineNumber - 1] || "";

      // Extra validation: check entropy for generic patterns
      if (pattern.name === "Generic Secret Assignment") {
        const secretValue = value.match(/["']([^"']+)["']/)?.[1];
        if (secretValue && shannonEntropy(secretValue) < 3.5) continue;
      }

      findings.push({
        id: `secret-${pattern.name}-${file.relativePath}-${lineNumber}`,
        category: "exposed_secret",
        severity: pattern.severity,
        title: `${pattern.name} found in ${file.relativePath}`,
        description: pattern.description,
        filePath: file.relativePath,
        lineStart: lineNumber,
        lineEnd: lineNumber,
        codeSnippet: maskSecret(lineContent, value),
      });
    }
  }

  // Also check for high-entropy strings in assignments
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Match: const KEY = "long_random_string" or KEY=long_random_string
    const assignMatch = line.match(
      /(?:const|let|var|export)\s+\w*(?:key|secret|token|password|api)\w*\s*=\s*["']([^"']{20,})["']/i
    ) || line.match(
      /^[A-Z_]*(?:KEY|SECRET|TOKEN|PASSWORD|API)[A-Z_]*=(.{20,})$/i
    );

    if (assignMatch) {
      const value = assignMatch[1];
      if (shannonEntropy(value) > 4.5 && !isFalsePositive(value, file.relativePath)) {
        // Check we haven't already flagged this
        const alreadyFound = findings.some(
          (f) => f.filePath === file.relativePath && f.lineStart === i + 1
        );
        if (!alreadyFound) {
          findings.push({
            id: `secret-entropy-${file.relativePath}-${i + 1}`,
            category: "exposed_secret",
            severity: "warning",
            title: `Possible secret in ${file.relativePath}`,
            description:
              "This looks like a hardcoded secret based on its randomness. Use an environment variable instead.",
            filePath: file.relativePath,
            lineStart: i + 1,
            lineEnd: i + 1,
            codeSnippet: maskSecret(line, value),
          });
        }
      }
    }
  }

  return findings;
}

/**
 * Scan for dangerous API URL patterns in code
 */
function scanFileForAPIs(file: FileInfo): Finding[] {
  const findings: Finding[] = [];

  // Only scan client-side files
  if (file.context !== "client" && file.context !== "unknown") return findings;

  // Only JS/TS files
  if (!file.extension.match(/\.(js|jsx|ts|tsx|mjs)$/)) return findings;

  let content: string;
  try {
    content = fs.readFileSync(file.absolutePath, "utf-8");
  } catch {
    return findings;
  }

  // Quick check: does file contain "use server"? If so, skip
  if (content.includes('"use server"') || content.includes("'use server'")) return findings;

  const lines = content.split("\n");

  for (const apiPattern of DANGEROUS_API_PATTERNS) {
    for (const urlRegex of apiPattern.urlPatterns) {
      urlRegex.lastIndex = 0;
      let match: RegExpExecArray | null;

      while ((match = urlRegex.exec(content)) !== null) {
        const upToMatch = content.substring(0, match.index);
        const lineNumber = upToMatch.split("\n").length;

        // Get surrounding context (3 lines)
        const startLine = Math.max(0, lineNumber - 2);
        const endLine = Math.min(lines.length, lineNumber + 2);
        const snippet = lines.slice(startLine, endLine).join("\n");

        findings.push({
          id: `api-${apiPattern.name}-${file.relativePath}-${lineNumber}`,
          category: "dangerous_api_call",
          severity: apiPattern.severity,
          title: `${apiPattern.name} called from the browser`,
          description: apiPattern.description,
          filePath: file.relativePath,
          lineStart: lineNumber,
          lineEnd: lineNumber,
          codeSnippet: snippet,
        });
      }
    }
  }

  // Also detect NEXT_PUBLIC_ vars that look like secrets
  const publicEnvRegex = /process\.env\.NEXT_PUBLIC_\w*(SECRET|KEY|TOKEN|PASSWORD)\w*/gi;
  let envMatch: RegExpExecArray | null;
  while ((envMatch = publicEnvRegex.exec(content)) !== null) {
    const upToMatch = content.substring(0, envMatch.index);
    const lineNumber = upToMatch.split("\n").length;

    findings.push({
      id: `env-public-secret-${file.relativePath}-${lineNumber}`,
      category: "exposed_secret",
      severity: "critical",
      title: "Secret exposed via NEXT_PUBLIC_ variable",
      description:
        "Variables prefixed with NEXT_PUBLIC_ are sent to the browser. Your secret is visible to everyone.",
      filePath: file.relativePath,
      lineStart: lineNumber,
      lineEnd: lineNumber,
      codeSnippet: lines[lineNumber - 1] || "",
    });
  }

  return findings;
}

/**
 * Mask a secret in a code snippet for safe display
 */
function maskSecret(line: string, secret: string): string {
  if (secret.length <= 8) return line.replace(secret, "****");
  const visible = secret.substring(0, 4);
  return line.replace(secret, `${visible}${"*".repeat(Math.min(secret.length - 4, 20))}`);
}

/**
 * MAIN: Run pattern matching on all files
 */
export function runPatternMatching(files: FileInfo[]): {
  secretFindings: Finding[];
  apiFindings: Finding[];
} {
  const secretFindings: Finding[] = [];
  const apiFindings: Finding[] = [];

  for (const file of files) {
    secretFindings.push(...scanFileForSecrets(file));
    apiFindings.push(...scanFileForAPIs(file));
  }

  return { secretFindings, apiFindings };
}
