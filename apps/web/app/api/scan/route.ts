// ============================================
// ShipSafe — /api/scan
// Trigger a new project scan
// ============================================

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createSupabaseServer } from "../../../lib/supabase";
import { cloneRepo } from "../../../lib/github";
import { analyzeProject } from "@shipsafe/analyzer";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";

export async function POST(req: NextRequest) {
  try {
    const supabase = createSupabaseServer();

    // Get authenticated user
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace("Bearer ", "")
    );
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    // Check scan limit
    if (profile.plan === "free" && profile.scans_used >= profile.scans_limit) {
      return NextResponse.json(
        { error: "Scan limit reached. Upgrade to Pro for unlimited scans." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { repoFullName, branch } = body;

    if (!repoFullName) {
      return NextResponse.json({ error: "Repository name required" }, { status: 400 });
    }

    // Create or get repo record
    const { data: repo } = await supabase
      .from("repositories")
      .upsert(
        {
          user_id: user.id,
          github_id: 0,  // Will be updated
          full_name: repoFullName,
          default_branch: branch || "main",
        },
        { onConflict: "user_id,github_id" }
      )
      .select()
      .single();

    // Create scan record
    const { data: scan, error: scanError } = await supabase
      .from("scans")
      .insert({
        repo_id: repo?.id,
        user_id: user.id,
        status: "cloning",
      })
      .select()
      .single();

    if (scanError || !scan) {
      return NextResponse.json({ error: "Failed to create scan" }, { status: 500 });
    }

    // Clone and analyze in background
    // In production, this would be a BullMQ job
    processInBackground(
      scan.id,
      repoFullName,
      profile.github_access_token,
      user.id,
      supabase
    );

    // Increment scans used
    await supabase
      .from("profiles")
      .update({ scans_used: profile.scans_used + 1 })
      .eq("id", user.id);

    return NextResponse.json({
      scanId: scan.id,
      status: "cloning",
      message: "Scan started. Track progress with /api/scan/[id]",
    });
  } catch (error) {
    console.error("Scan error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/**
 * Background processing (would be BullMQ worker in production)
 */
async function processInBackground(
  scanId: string,
  repoFullName: string,
  accessToken: string,
  userId: string,
  supabase: any
) {
  const tmpDir = path.join(os.tmpdir(), `shipsafe-${scanId}`);

  try {
    // Update status
    const updateStatus = async (status: string) => {
      await supabase.from("scans").update({ status }).eq("id", scanId);
    };

    // Clone
    await updateStatus("cloning");
    fs.mkdirSync(tmpDir, { recursive: true });
    await cloneRepo(repoFullName, accessToken, tmpDir);

    // Analyze
    const result = await analyzeProject({
      projectPath: tmpDir,
      anthropicApiKey: process.env.ANTHROPIC_API_KEY,
      onProgress: async (status, progress, message) => {
        await updateStatus(status);
      },
    });

    // Save findings
    if (result.findings.length > 0) {
      await supabase.from("findings").insert(
        result.findings.map((f) => ({
          scan_id: scanId,
          category: f.category,
          severity: f.severity,
          title: f.title,
          description: f.description,
          file_path: f.filePath,
          line_start: f.lineStart,
          line_end: f.lineEnd,
          code_snippet: f.codeSnippet,
          has_fix: !!f.fix,
        }))
      );
    }

    // Save fixes
    if (result.fixes.length > 0) {
      await supabase.from("fixes").insert(
        result.fixes.map((f) => ({
          finding_id: f.findingId || null,
          scan_id: scanId,
          description: f.description,
          files_modified: f.filesModified,
          files_created: f.filesCreated,
        }))
      );
    }

    // Update scan as completed
    await supabase
      .from("scans")
      .update({
        status: "completed",
        score: result.score,
        framework: result.framework,
        total_files: result.totalFiles,
        files_analyzed: result.filesAnalyzed,
        completed_at: new Date().toISOString(),
        duration_ms: result.duration,
      })
      .eq("id", scanId);

    // Update repo last scan
    await supabase
      .from("repositories")
      .update({ last_scan_id: scanId, last_score: result.score })
      .eq("full_name", repoFullName)
      .eq("user_id", userId);

  } catch (error) {
    console.error("Background scan failed:", error);
    await supabase
      .from("scans")
      .update({
        status: "failed",
        error_message: String(error),
        completed_at: new Date().toISOString(),
      })
      .eq("id", scanId);
  } finally {
    // Cleanup
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {}
  }
}
