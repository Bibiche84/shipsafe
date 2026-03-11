// ============================================
// ShipSafe — Core Types
// ============================================

// --- Severity Levels ---
export type Severity = "critical" | "warning" | "info";

// --- Finding Categories ---
export type FindingCategory =
  | "exposed_secret"
  | "dangerous_api_call"
  | "missing_env"
  | "no_backend_proxy"
  | "no_input_validation"
  | "cors_misconfiguration"
  | "no_rate_limiting"
  | "insecure_architecture"
  | "env_in_repo"
  | "gitignore_missing";

// --- Framework Detection ---
export type DetectedFramework =
  | "nextjs"
  | "express"
  | "nuxt"
  | "sveltekit"
  | "remix"
  | "vite-react"
  | "cra"
  | "unknown";

// --- Scan Status ---
export type ScanStatus =
  | "queued"
  | "cloning"
  | "analyzing_structure"
  | "scanning_secrets"
  | "analyzing_apis"
  | "llm_analysis"
  | "generating_fixes"
  | "completed"
  | "failed";

// --- File Classification ---
export type FileContext = "client" | "server" | "shared" | "config" | "unknown";

// --- A single finding from the scan ---
export interface Finding {
  id: string;
  category: FindingCategory;
  severity: Severity;
  title: string;               // Human-friendly, no jargon
  description: string;          // "Here's what could happen"
  filePath: string;
  lineStart: number;
  lineEnd: number;
  codeSnippet: string;          // The problematic code
  fix?: Fix;                    // Auto-generated fix if available
}

// --- An auto-generated fix ---
export interface Fix {
  id: string;
  findingId: string;
  description: string;          // What this fix does
  filesModified: FileChange[];
  filesCreated: FileChange[];
}

export interface FileChange {
  path: string;
  content: string;
  diff?: string;                // Unified diff format
}

// --- Scan Result ---
export interface ScanResult {
  id: string;
  repoId: string;
  status: ScanStatus;
  score: number;                // 0-100 production readiness
  framework: DetectedFramework;
  totalFiles: number;
  filesAnalyzed: number;
  findings: Finding[];
  fixes: Fix[];
  startedAt: string;
  completedAt?: string;
  duration?: number;            // ms
}

// --- Repository ---
export interface Repository {
  id: string;
  userId: string;
  githubId: number;
  fullName: string;             // "user/repo"
  defaultBranch: string;
  language: string | null;
  lastScanId?: string;
  lastScore?: number;
  createdAt: string;
}

// --- User ---
export interface User {
  id: string;
  email: string;
  githubUsername: string;
  avatarUrl: string;
  plan: "free" | "pro" | "team";
  scansUsed: number;
  scansLimit: number;
  createdAt: string;
}

// --- API Request/Response Types ---
export interface ScanRequest {
  repoFullName: string;
  branch?: string;
}

export interface ApplyFixRequest {
  scanId: string;
  fixIds: string[];            // Which fixes to apply
  mode: "pr" | "branch" | "zip";
}

export interface ScanProgressEvent {
  scanId: string;
  status: ScanStatus;
  progress: number;            // 0-100
  message: string;
}

// --- Secret Pattern ---
export interface SecretPattern {
  name: string;
  provider: string;
  regex: RegExp;
  severity: Severity;
  description: string;
}

// --- Dangerous API Pattern ---
export interface DangerousAPIPattern {
  name: string;
  urlPatterns: RegExp[];
  headerPatterns?: RegExp[];
  mustBeServerSide: boolean;
  severity: Severity;
  description: string;
}
