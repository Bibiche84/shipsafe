-- ============================================
-- ShipSafe — Database Schema
-- Supabase PostgreSQL
-- ============================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- -----------------------------------------------
-- USERS (extends Supabase auth.users)
-- -----------------------------------------------
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  github_username TEXT NOT NULL,
  github_access_token TEXT,  -- Encrypted, for repo access
  avatar_url TEXT,
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'team')),
  scans_used INTEGER NOT NULL DEFAULT 0,
  scans_limit INTEGER NOT NULL DEFAULT 3,  -- Free tier = 3/month
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------
-- REPOSITORIES
-- -----------------------------------------------
CREATE TABLE public.repositories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  github_id BIGINT NOT NULL,
  full_name TEXT NOT NULL,           -- "user/repo-name"
  default_branch TEXT NOT NULL DEFAULT 'main',
  language TEXT,
  private BOOLEAN NOT NULL DEFAULT false,
  last_scan_id UUID,
  last_score INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  UNIQUE(user_id, github_id)
);

-- -----------------------------------------------
-- SCANS
-- -----------------------------------------------
CREATE TABLE public.scans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  repo_id UUID NOT NULL REFERENCES public.repositories(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'queued' 
    CHECK (status IN ('queued','cloning','analyzing_structure','scanning_secrets',
                       'analyzing_apis','llm_analysis','generating_fixes','completed','failed')),
  score INTEGER,                     -- 0-100, null until completed
  framework TEXT,                    -- Detected framework
  total_files INTEGER DEFAULT 0,
  files_analyzed INTEGER DEFAULT 0,
  error_message TEXT,                -- If status = failed
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  duration_ms INTEGER
);

-- -----------------------------------------------
-- FINDINGS
-- -----------------------------------------------
CREATE TABLE public.findings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  scan_id UUID NOT NULL REFERENCES public.scans(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'warning', 'info')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  file_path TEXT NOT NULL,
  line_start INTEGER NOT NULL DEFAULT 1,
  line_end INTEGER NOT NULL DEFAULT 1,
  code_snippet TEXT,
  has_fix BOOLEAN NOT NULL DEFAULT false,
  fix_applied BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------
-- FIXES (auto-generated corrections)
-- -----------------------------------------------
CREATE TABLE public.fixes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  finding_id UUID NOT NULL REFERENCES public.findings(id) ON DELETE CASCADE,
  scan_id UUID NOT NULL REFERENCES public.scans(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  files_modified JSONB NOT NULL DEFAULT '[]',   -- [{path, diff, content}]
  files_created JSONB NOT NULL DEFAULT '[]',    -- [{path, content}]
  applied BOOLEAN NOT NULL DEFAULT false,
  applied_at TIMESTAMPTZ,
  apply_mode TEXT,                              -- 'pr', 'branch', 'zip'
  pr_url TEXT,                                  -- If applied via PR
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------
-- INDEXES
-- -----------------------------------------------
CREATE INDEX idx_repositories_user ON public.repositories(user_id);
CREATE INDEX idx_scans_repo ON public.scans(repo_id);
CREATE INDEX idx_scans_user ON public.scans(user_id);
CREATE INDEX idx_scans_status ON public.scans(status);
CREATE INDEX idx_findings_scan ON public.findings(scan_id);
CREATE INDEX idx_findings_severity ON public.findings(severity);
CREATE INDEX idx_fixes_scan ON public.fixes(scan_id);
CREATE INDEX idx_fixes_finding ON public.fixes(finding_id);

-- -----------------------------------------------
-- ROW LEVEL SECURITY
-- -----------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repositories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.findings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fixes ENABLE ROW LEVEL SECURITY;

-- Users can only see their own data
CREATE POLICY "Users see own profile" ON public.profiles
  FOR ALL USING (auth.uid() = id);

CREATE POLICY "Users see own repos" ON public.repositories
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users see own scans" ON public.scans
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users see own findings" ON public.findings
  FOR ALL USING (
    scan_id IN (SELECT id FROM public.scans WHERE user_id = auth.uid())
  );

CREATE POLICY "Users see own fixes" ON public.fixes
  FOR ALL USING (
    scan_id IN (SELECT id FROM public.scans WHERE user_id = auth.uid())
  );

-- -----------------------------------------------
-- FUNCTIONS
-- -----------------------------------------------

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER repositories_updated_at
  BEFORE UPDATE ON public.repositories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Reset scans_used monthly
CREATE OR REPLACE FUNCTION reset_monthly_scans()
RETURNS void AS $$
BEGIN
  UPDATE public.profiles SET scans_used = 0 WHERE plan = 'free';
END;
$$ LANGUAGE plpgsql;
