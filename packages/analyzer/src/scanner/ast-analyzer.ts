// ============================================
// ShipSafe — Layer 3: AST Analyzer
// Deep code analysis using Babel parser
// Speed: < 15 seconds
// ============================================

import * as fs from "fs";
import { parse } from "@babel/parser";
import traverse from "@babel/traverse";
import * as t from "@babel/types";
import { Finding } from "@shipsafe/shared";
import { FileInfo } from "./file-scanner";

interface FetchCallInfo {
  url: string | null;
  hasAuthHeader: boolean;
  hasApiKey: boolean;
  line: number;
  rawCode: string;
}

/**
 * Parse a JS/TS file into an AST
 */
function parseFile(content: string, filePath: string) {
  const isTS = filePath.match(/\.tsx?$/);
  const isJSX = filePath.match(/\.[jt]sx$/);

  try {
    return parse(content, {
      sourceType: "module",
      plugins: [
        isTS ? "typescript" : null,
        isJSX || isTS ? "jsx" : null,
        "decorators-legacy",
        "classProperties",
        "optionalChaining",
        "nullishCoalescingOperator",
        "dynamicImport",
        "topLevelAwait",
      ].filter(Boolean) as any[],
      errorRecovery: true, // Don't fail on minor syntax issues
    });
  } catch {
    return null;
  }
}

/**
 * Extract string value from AST node (handles template literals, concatenation)
 */
function extractStringValue(node: t.Node): string | null {
  if (t.isStringLiteral(node)) return node.value;
  if (t.isTemplateLiteral(node)) {
    // Get the first quasi (static part)
    return node.quasis.map((q) => q.value.raw).join("*");
  }
  if (t.isBinaryExpression(node, { operator: "+" })) {
    const left = extractStringValue(node.left);
    const right = extractStringValue(node.right);
    if (left && right) return left + right;
    return left || right;
  }
  return null;
}

/**
 * Check if a fetch/axios call has auth headers
 */
function checkForAuthHeaders(node: t.ObjectExpression): {
  hasAuth: boolean;
  hasApiKey: boolean;
} {
  let hasAuth = false;
  let hasApiKey = false;

  for (const prop of node.properties) {
    if (!t.isObjectProperty(prop)) continue;
    const key = t.isIdentifier(prop.key) ? prop.key.name : 
                t.isStringLiteral(prop.key) ? prop.key.value : null;

    if (key === "headers" && t.isObjectExpression(prop.value)) {
      for (const headerProp of prop.value.properties) {
        if (!t.isObjectProperty(headerProp)) continue;
        const headerKey = t.isIdentifier(headerProp.key)
          ? headerProp.key.name
          : t.isStringLiteral(headerProp.key)
          ? headerProp.key.value
          : null;

        if (!headerKey) continue;
        const lowerKey = headerKey.toLowerCase();

        if (lowerKey === "authorization") hasAuth = true;
        if (lowerKey === "x-api-key" || lowerKey === "apikey" || lowerKey === "api-key") hasApiKey = true;

        // Check if value contains a secret pattern
        const val = extractStringValue(headerProp.value as t.Node);
        if (val && val.match(/sk-|Bearer\s+sk-|pk_live_|AKIA/)) hasAuth = true;
      }
    }
  }

  return { hasAuth, hasApiKey };
}

/**
 * Analyze a file's AST for dangerous patterns
 */
function analyzeFileAST(file: FileInfo): Finding[] {
  // Only analyze client-side JS/TS files
  if (file.context !== "client" && file.context !== "unknown") return [];
  if (!file.extension.match(/\.(js|jsx|ts|tsx|mjs)$/)) return [];

  let content: string;
  try {
    content = fs.readFileSync(file.absolutePath, "utf-8");
  } catch {
    return [];
  }

  // Skip server files
  if (content.includes('"use server"') || content.includes("'use server'")) return [];

  const ast = parseFile(content, file.relativePath);
  if (!ast) return [];

  const findings: Finding[] = [];
  const lines = content.split("\n");
  const fetchCalls: FetchCallInfo[] = [];

  traverse(ast, {
    // Detect fetch() calls
    CallExpression(path) {
      const { node } = path;
      const callee = node.callee;

      // fetch("url", { ... })
      if (t.isIdentifier(callee, { name: "fetch" })) {
        const urlArg = node.arguments[0];
        const url = extractStringValue(urlArg as t.Node);
        const optionsArg = node.arguments[1];

        let hasAuth = false;
        let hasApiKey = false;

        if (optionsArg && t.isObjectExpression(optionsArg)) {
          const result = checkForAuthHeaders(optionsArg);
          hasAuth = result.hasAuth;
          hasApiKey = result.hasApiKey;
        }

        if (url && isExternalAPI(url)) {
          fetchCalls.push({
            url,
            hasAuthHeader: hasAuth,
            hasApiKey,
            line: node.loc?.start.line || 0,
            rawCode: getCodeSnippet(lines, node.loc?.start.line || 0),
          });
        }
      }

      // axios.post("url", data, { headers }) or axios.get("url", { headers })
      if (
        t.isMemberExpression(callee) &&
        t.isIdentifier(callee.object, { name: "axios" })
      ) {
        const method = t.isIdentifier(callee.property) ? callee.property.name : null;
        if (method && ["get", "post", "put", "patch", "delete"].includes(method)) {
          const urlArg = node.arguments[0];
          const url = extractStringValue(urlArg as t.Node);

          if (url && isExternalAPI(url)) {
            fetchCalls.push({
              url,
              hasAuthHeader: false,
              hasApiKey: false,
              line: node.loc?.start.line || 0,
              rawCode: getCodeSnippet(lines, node.loc?.start.line || 0),
            });
          }
        }
      }
    },

    // Detect process.env.NEXT_PUBLIC_* with secret names
    MemberExpression(path) {
      const { node } = path;
      if (
        t.isMemberExpression(node.object) &&
        t.isIdentifier(node.object.object, { name: "process" }) &&
        t.isIdentifier(node.object.property, { name: "env" }) &&
        t.isIdentifier(node.property)
      ) {
        const envName = node.property.name;
        if (
          envName.startsWith("NEXT_PUBLIC_") &&
          envName.match(/SECRET|KEY|TOKEN|PASSWORD|PRIVATE/i) &&
          !envName.match(/PUBLISHABLE|PUBLIC_KEY|ANON/i) // Exclude known public keys
        ) {
          findings.push({
            id: `ast-public-secret-${file.relativePath}-${node.loc?.start.line}`,
            category: "exposed_secret",
            severity: "critical",
            title: `Secret "${envName}" is exposed to the browser`,
            description:
              `NEXT_PUBLIC_ variables are embedded in the JavaScript bundle. ` +
              `"${envName}" looks like a secret that should only be on the server.`,
            filePath: file.relativePath,
            lineStart: node.loc?.start.line || 1,
            lineEnd: node.loc?.end.line || 1,
            codeSnippet: getCodeSnippet(lines, node.loc?.start.line || 1),
          });
        }
      }
    },
  });

  // Generate findings from fetch calls
  for (const call of fetchCalls) {
    if (call.hasAuthHeader || call.hasApiKey) {
      findings.push({
        id: `ast-auth-fetch-${file.relativePath}-${call.line}`,
        category: "dangerous_api_call",
        severity: "critical",
        title: `Authenticated API call from the browser`,
        description:
          `A fetch call to "${maskUrl(call.url || "")}" includes authentication headers. ` +
          `This means your API credentials are visible to anyone using your app. ` +
          `Move this call to a backend API route.`,
        filePath: file.relativePath,
        lineStart: call.line,
        lineEnd: call.line + 5,
        codeSnippet: call.rawCode,
      });
    } else if (call.url) {
      findings.push({
        id: `ast-external-fetch-${file.relativePath}-${call.line}`,
        category: "no_backend_proxy",
        severity: "warning",
        title: `Direct API call to ${getDomain(call.url)} from the browser`,
        description:
          `Your app calls an external API directly from the browser. ` +
          `Consider using a backend proxy for better security and error handling.`,
        filePath: file.relativePath,
        lineStart: call.line,
        lineEnd: call.line + 5,
        codeSnippet: call.rawCode,
      });
    }
  }

  return findings;
}

/**
 * Check if a URL is an external API (not relative/local)
 */
function isExternalAPI(url: string): boolean {
  if (url.startsWith("/") || url.startsWith("./")) return false;
  if (url.startsWith("http://localhost") || url.startsWith("http://127.0.0.1")) return false;
  if (url.match(/^https?:\/\//)) return true;
  return false;
}

function getDomain(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url.substring(0, 30);
  }
}

function maskUrl(url: string): string {
  try {
    const u = new URL(url);
    return `${u.hostname}${u.pathname.substring(0, 20)}...`;
  } catch {
    return url.substring(0, 40);
  }
}

function getCodeSnippet(lines: string[], lineNum: number, context: number = 2): string {
  const start = Math.max(0, lineNum - context - 1);
  const end = Math.min(lines.length, lineNum + context);
  return lines.slice(start, end).join("\n");
}

/**
 * MAIN: Run AST analysis on all files
 */
export function runASTAnalysis(files: FileInfo[]): Finding[] {
  const allFindings: Finding[] = [];

  for (const file of files) {
    try {
      allFindings.push(...analyzeFileAST(file));
    } catch (error) {
      // Don't crash on individual file parse errors
      console.warn(`AST analysis failed for ${file.relativePath}:`, error);
    }
  }

  return allFindings;
}
