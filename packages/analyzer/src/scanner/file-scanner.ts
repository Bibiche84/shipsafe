// ============================================
// ShipSafe — Layer 1: File Scanner
// Analyzes project structure, detects framework
// Speed: < 1 second
// ============================================

import * as fs from "fs";
import * as path from "path";
import {
  DetectedFramework,
  Finding,
  FileContext,
} from "@shipsafe/shared";
import {
  FRAMEWORK_SIGNATURES,
  CLIENT_FILE_PATTERNS,
  SERVER_FILE_PATTERNS,
} from "@shipsafe/shared";

export interface FileInfo {
  relativePath: string;
  absolutePath: string;
  extension: string;
  size: number;
  context: FileContext;
}

export interface ProjectStructure {
  framework: DetectedFramework;
  files: FileInfo[];
  totalFiles: number;
  hasEnvFile: boolean;
  hasEnvExample: boolean;
  hasGitignore: boolean;
  envInGitignore: boolean;
  packageJson: Record<string, any> | null;
  findings: Finding[];
}

// Extensions we analyze
const ANALYZABLE_EXTENSIONS = new Set([
  ".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs",
  ".vue", ".svelte",
  ".py", ".rb",
  ".env", ".env.local", ".env.production",
]);

// Files/dirs to skip
const SKIP_DIRS = new Set([
  "node_modules", ".git", ".next", "dist", "build",
  ".vercel", ".turbo", "coverage", "__pycache__",
  ".svelte-kit", ".nuxt",
]);

const SKIP_FILES = new Set([
  "package-lock.json", "pnpm-lock.yaml", "yarn.lock",
]);

/**
 * Recursively scan project directory
 */
function walkDir(dir: string, basePath: string): FileInfo[] {
  const files: FileInfo[] = [];

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith(".") && entry.name !== ".env" && entry.name !== ".gitignore" && !entry.name.startsWith(".env")) {
      continue;
    }

    const fullPath = path.join(dir, entry.name);
    const relativePath = path.relative(basePath, fullPath);

    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      files.push(...walkDir(fullPath, basePath));
    } else {
      if (SKIP_FILES.has(entry.name)) continue;
      const ext = path.extname(entry.name).toLowerCase();
      
      // Only include files we care about + config files
      const isAnalyzable = ANALYZABLE_EXTENSIONS.has(ext) 
        || entry.name === "package.json"
        || entry.name === ".gitignore"
        || entry.name === ".env"
        || entry.name.startsWith(".env");

      if (!isAnalyzable && !ext.match(/\.(json|yaml|yml|toml|config)$/)) continue;

      const stat = fs.statSync(fullPath);
      files.push({
        relativePath,
        absolutePath: fullPath,
        extension: ext,
        size: stat.size,
        context: classifyFile(relativePath),
      });
    }
  }

  return files;
}

/**
 * Classify a file as client, server, or shared
 */
function classifyFile(relativePath: string): FileContext {
  const normalized = relativePath.replace(/\\/g, "/");

  for (const pattern of SERVER_FILE_PATTERNS) {
    if (pattern.test(normalized)) return "server";
  }
  for (const pattern of CLIENT_FILE_PATTERNS) {
    if (pattern.test(normalized)) return "client";
  }

  // Config files
  if (normalized.match(/\.(config|json|yaml|yml|toml)$/)) return "config";

  return "unknown";
}

/**
 * Detect the project framework from package.json and file presence
 */
function detectFramework(files: FileInfo[], packageJson: Record<string, any> | null): DetectedFramework {
  if (!packageJson) return "unknown";

  const allDeps = {
    ...packageJson.dependencies,
    ...packageJson.devDependencies,
  };
  const fileNames = new Set(files.map((f) => f.relativePath.replace(/\\/g, "/")));

  for (const [framework, { files: sigFiles, packages }] of Object.entries(FRAMEWORK_SIGNATURES)) {
    const hasFile = sigFiles.some((f) => fileNames.has(f));
    const hasPackage = packages.some((p) => p in allDeps);
    if (hasFile || hasPackage) return framework as DetectedFramework;
  }

  return "unknown";
}

/**
 * Check if .env is in .gitignore
 */
function checkGitignore(projectPath: string): boolean {
  const gitignorePath = path.join(projectPath, ".gitignore");
  if (!fs.existsSync(gitignorePath)) return false;

  const content = fs.readFileSync(gitignorePath, "utf-8");
  const lines = content.split("\n").map((l) => l.trim());
  return lines.some((l) => l === ".env" || l === ".env*" || l === ".env.local" || l === "*.env");
}

/**
 * MAIN: Scan project structure
 */
export function scanProjectStructure(projectPath: string): ProjectStructure {
  const files = walkDir(projectPath, projectPath);
  const findings: Finding[] = [];

  // Read package.json
  let packageJson: Record<string, any> | null = null;
  const pkgPath = path.join(projectPath, "package.json");
  if (fs.existsSync(pkgPath)) {
    try {
      packageJson = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
    } catch {
      packageJson = null;
    }
  }

  // Detect framework
  const framework = detectFramework(files, packageJson);

  // Check for env files
  const hasEnvFile = files.some((f) => f.relativePath === ".env" || f.relativePath === ".env.local");
  const hasEnvExample = files.some((f) =>
    f.relativePath === ".env.example" || f.relativePath === ".env.template"
  );
  const hasGitignore = files.some((f) => f.relativePath === ".gitignore");
  const envInGitignore = checkGitignore(projectPath);

  // --- Generate findings ---

  // .env committed to repo
  if (hasEnvFile && !envInGitignore) {
    findings.push({
      id: `struct-env-exposed-${Date.now()}`,
      category: "env_in_repo",
      severity: "critical",
      title: "Your .env file will be uploaded to GitHub",
      description:
        "Your .env file contains secrets and is not in .gitignore. Next time you push, all your keys go public.",
      filePath: ".env",
      lineStart: 1,
      lineEnd: 1,
      codeSnippet: "",
    });
  }

  // No .gitignore
  if (!hasGitignore) {
    findings.push({
      id: `struct-no-gitignore-${Date.now()}`,
      category: "gitignore_missing",
      severity: "critical",
      title: "No .gitignore file found",
      description:
        "Without a .gitignore, sensitive files like .env, node_modules, and build files could end up on GitHub.",
      filePath: ".gitignore",
      lineStart: 1,
      lineEnd: 1,
      codeSnippet: "",
    });
  }

  // No .env.example
  if (!hasEnvExample && hasEnvFile) {
    findings.push({
      id: `struct-no-env-example-${Date.now()}`,
      category: "missing_env",
      severity: "warning",
      title: "No .env.example file",
      description:
        "Without a .env.example, anyone setting up your project won't know which environment variables they need.",
      filePath: ".env.example",
      lineStart: 1,
      lineEnd: 1,
      codeSnippet: "",
    });
  }

  return {
    framework,
    files,
    totalFiles: files.length,
    hasEnvFile,
    hasEnvExample,
    hasGitignore,
    envInGitignore,
    packageJson,
    findings,
  };
}
