// ============================================
// ShipSafe — Constants & Detection Patterns
// ============================================

import { SecretPattern, DangerousAPIPattern } from "./types";

// -----------------------------------------------
// SECRET DETECTION PATTERNS
// Based on TruffleHog + custom additions
// -----------------------------------------------
export const SECRET_PATTERNS: SecretPattern[] = [
  {
    name: "OpenAI API Key",
    provider: "OpenAI",
    regex: /sk-[a-zA-Z0-9]{20,}T3BlbkFJ[a-zA-Z0-9]{20,}|sk-proj-[a-zA-Z0-9_-]{40,}/g,
    severity: "critical",
    description: "Your OpenAI key is exposed. Anyone can use it and you'll pay the bill.",
  },
  {
    name: "OpenAI Legacy Key",
    provider: "OpenAI",
    regex: /sk-[a-zA-Z0-9]{48,}/g,
    severity: "critical",
    description: "Your OpenAI key is visible to anyone who visits your site.",
  },
  {
    name: "Stripe Secret Key",
    provider: "Stripe",
    regex: /sk_live_[a-zA-Z0-9]{24,}/g,
    severity: "critical",
    description: "Your Stripe secret key is exposed. Attackers could charge cards or access customer data.",
  },
  {
    name: "Stripe Publishable Key (live)",
    provider: "Stripe",
    regex: /pk_live_[a-zA-Z0-9]{24,}/g,
    severity: "warning",
    description: "Your live Stripe publishable key is hardcoded. Use environment variables instead.",
  },
  {
    name: "AWS Access Key",
    provider: "AWS",
    regex: /AKIA[0-9A-Z]{16}/g,
    severity: "critical",
    description: "Your AWS access key is exposed. Attackers could spin up servers on your account.",
  },
  {
    name: "AWS Secret Key",
    provider: "AWS",
    regex: /(?<![A-Za-z0-9/+=])[A-Za-z0-9/+=]{40}(?![A-Za-z0-9/+=])/g,
    severity: "info",
    description: "Potential AWS secret key detected. Verify this isn't a real credential.",
  },
  {
    name: "GitHub Token",
    provider: "GitHub",
    regex: /ghp_[a-zA-Z0-9]{36}|gho_[a-zA-Z0-9]{36}|github_pat_[a-zA-Z0-9_]{82}/g,
    severity: "critical",
    description: "Your GitHub token is exposed. Anyone could access your repositories.",
  },
  {
    name: "Google API Key",
    provider: "Google",
    regex: /AIza[0-9A-Za-z_-]{35}/g,
    severity: "critical",
    description: "Your Google API key is exposed. This could lead to unauthorized usage and charges.",
  },
  {
    name: "Supabase Service Role Key",
    provider: "Supabase",
    regex: /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[a-zA-Z0-9_-]{100,}/g,
    severity: "critical",
    description: "A Supabase service role key is exposed. This bypasses Row Level Security.",
  },
  {
    name: "Twilio API Key",
    provider: "Twilio",
    regex: /SK[a-f0-9]{32}/g,
    severity: "critical",
    description: "Your Twilio key is exposed. Attackers could send SMS on your behalf.",
  },
  {
    name: "SendGrid API Key",
    provider: "SendGrid",
    regex: /SG\.[a-zA-Z0-9_-]{22}\.[a-zA-Z0-9_-]{43}/g,
    severity: "critical",
    description: "Your SendGrid key is exposed. Attackers could send emails from your domain.",
  },
  {
    name: "Slack Token",
    provider: "Slack",
    regex: /xox[baprs]-[0-9a-zA-Z]{10,250}/g,
    severity: "critical",
    description: "A Slack token is exposed. Someone could read your messages or post as you.",
  },
  {
    name: "Private Key Block",
    provider: "Generic",
    regex: /-----BEGIN (?:RSA |EC |DSA )?PRIVATE KEY-----/g,
    severity: "critical",
    description: "A private key is committed. This is a serious security risk.",
  },
  {
    name: "Generic Secret Assignment",
    provider: "Generic",
    regex: /(?:password|secret|token|apikey|api_key)\s*[:=]\s*["'][a-zA-Z0-9_\-/.]{16,}["']/gi,
    severity: "warning",
    description: "A potential secret is hardcoded. Use environment variables instead.",
  },
];

// -----------------------------------------------
// DANGEROUS API CALL PATTERNS
// APIs that should NEVER be called from frontend
// -----------------------------------------------
export const DANGEROUS_API_PATTERNS: DangerousAPIPattern[] = [
  {
    name: "OpenAI API",
    urlPatterns: [/api\.openai\.com/i],
    headerPatterns: [/Authorization.*Bearer.*sk-/i],
    mustBeServerSide: true,
    severity: "critical",
    description: "OpenAI is being called from the browser. Your API key is visible to users.",
  },
  {
    name: "Anthropic API",
    urlPatterns: [/api\.anthropic\.com/i],
    headerPatterns: [/x-api-key/i],
    mustBeServerSide: true,
    severity: "critical",
    description: "Anthropic API is called from the browser. Move this to a backend route.",
  },
  {
    name: "Stripe Charges/Customers",
    urlPatterns: [
      /api\.stripe\.com\/v1\/charges/i,
      /api\.stripe\.com\/v1\/customers/i,
      /api\.stripe\.com\/v1\/payment_intents/i,
    ],
    mustBeServerSide: true,
    severity: "critical",
    description: "Stripe payment operations are in the browser. This is a PCI compliance violation.",
  },
  {
    name: "Twilio API",
    urlPatterns: [/api\.twilio\.com/i],
    mustBeServerSide: true,
    severity: "critical",
    description: "Twilio is called from the browser. Someone could send SMS on your behalf.",
  },
  {
    name: "SendGrid API",
    urlPatterns: [/api\.sendgrid\.com/i],
    mustBeServerSide: true,
    severity: "critical",
    description: "SendGrid is called from the browser. Move email sending to the server.",
  },
  {
    name: "AWS SDK Direct Call",
    urlPatterns: [
      /\.amazonaws\.com/i,
      /s3\.[a-z0-9-]+\.amazonaws/i,
    ],
    mustBeServerSide: true,
    severity: "critical",
    description: "AWS services are accessed directly from the browser. Use a backend proxy.",
  },
  {
    name: "Database Direct Access",
    urlPatterns: [
      /mongodb(\+srv)?:\/\//i,
      /postgres(ql)?:\/\//i,
      /mysql:\/\//i,
    ],
    mustBeServerSide: true,
    severity: "critical",
    description: "A database connection string is in frontend code. This is extremely dangerous.",
  },
];

// -----------------------------------------------
// FRAMEWORK DETECTION RULES
// -----------------------------------------------
export const FRAMEWORK_SIGNATURES: Record<string, { files: string[]; packages: string[] }> = {
  nextjs: {
    files: ["next.config.js", "next.config.mjs", "next.config.ts"],
    packages: ["next"],
  },
  nuxt: {
    files: ["nuxt.config.js", "nuxt.config.ts"],
    packages: ["nuxt"],
  },
  sveltekit: {
    files: ["svelte.config.js"],
    packages: ["@sveltejs/kit"],
  },
  remix: {
    files: ["remix.config.js"],
    packages: ["@remix-run/react"],
  },
  express: {
    files: [],
    packages: ["express"],
  },
  "vite-react": {
    files: ["vite.config.js", "vite.config.ts"],
    packages: ["vite", "react"],
  },
  cra: {
    files: [],
    packages: ["react-scripts"],
  },
};

// -----------------------------------------------
// CLIENT-SIDE FILE PATTERNS
// Used to determine if code runs in the browser
// -----------------------------------------------
export const CLIENT_FILE_PATTERNS: RegExp[] = [
  /^(?:src\/)?pages\/(?!api\/|_app|_document).+\.(tsx?|jsx?)$/,  // Next pages (not API)
  /^(?:src\/)?app\/(?!api\/).+\/page\.(tsx?|jsx?)$/,              // Next app router pages
  /^(?:src\/)?components?\/.+\.(tsx?|jsx?)$/,                      // Components
  /^(?:src\/)?hooks?\/.+\.(tsx?|jsx?)$/,                           // Hooks
  /^(?:src\/)?lib\/(?!server).+\.(tsx?|jsx?)$/,                    // Lib (not server)
  /^(?:src\/)?utils\/(?!server).+\.(tsx?|jsx?)$/,                  // Utils (not server)
  /^(?:src\/)?views?\/.+\.(tsx?|jsx?)$/,                           // Views
  /^(?:src\/)?screens?\/.+\.(tsx?|jsx?)$/,                         // Screens
];

export const SERVER_FILE_PATTERNS: RegExp[] = [
  /^(?:src\/)?pages\/api\/.+\.(tsx?|jsx?)$/,          // Next.js API routes
  /^(?:src\/)?app\/api\/.+\/route\.(tsx?|jsx?)$/,     // Next.js app router API
  /^(?:src\/)?server\/.+\.(tsx?|jsx?)$/,               // Server directory
  /^(?:src\/)?middleware\.(tsx?|jsx?)$/,                // Middleware
  /^(?:src\/)?app\/.+\/actions?\.(tsx?|jsx?)$/,        // Server actions
];

// -----------------------------------------------
// HUMAN-FRIENDLY MESSAGES
// No jargon, explains consequences
// -----------------------------------------------
export const FINDING_MESSAGES: Record<string, { title: string; consequence: string }> = {
  exposed_secret: {
    title: "A secret key is visible in your code",
    consequence: "Anyone who visits your site can steal this key and use it. You'll pay the bill.",
  },
  dangerous_api_call: {
    title: "A sensitive API is called from the browser",
    consequence: "Users can see and tamper with this request. Move it to a backend route.",
  },
  missing_env: {
    title: "No .env.example file found",
    consequence: "New developers won't know which environment variables they need to set up.",
  },
  no_backend_proxy: {
    title: "API calls go directly to external services",
    consequence: "Your app architecture is fragile. A backend proxy adds security and reliability.",
  },
  no_input_validation: {
    title: "Your API endpoints don't validate input",
    consequence: "Someone could send malicious data and break your app or access unauthorized data.",
  },
  env_in_repo: {
    title: "Your .env file is committed to Git",
    consequence: "All your secrets are in your Git history. Even if deleted, they can be recovered.",
  },
  gitignore_missing: {
    title: "No .gitignore file (or .env not listed)",
    consequence: "Your secrets will be uploaded to GitHub next time you push.",
  },
};

// -----------------------------------------------
// SCORE CALCULATION WEIGHTS
// -----------------------------------------------
export const SCORE_WEIGHTS: Record<string, number> = {
  critical: -20,    // Each critical finding
  warning: -8,      // Each warning
  info: -2,         // Each info
  has_env_example: 5,
  has_gitignore: 5,
  has_backend_routes: 10,
  no_secrets_exposed: 15,
  all_apis_proxied: 15,
};

export const SCAN_PHASES: { status: string; label: string; weight: number }[] = [
  { status: "cloning", label: "Cloning repository...", weight: 10 },
  { status: "analyzing_structure", label: "Analyzing project structure...", weight: 15 },
  { status: "scanning_secrets", label: "Scanning for exposed secrets...", weight: 25 },
  { status: "analyzing_apis", label: "Detecting dangerous API calls...", weight: 25 },
  { status: "llm_analysis", label: "AI is reviewing your architecture...", weight: 15 },
  { status: "generating_fixes", label: "Generating automatic fixes...", weight: 10 },
];
