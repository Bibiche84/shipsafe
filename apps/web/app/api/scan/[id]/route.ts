// ============================================
// ShipSafe — /api/scan/[id]
// Poll scan status + fetch results
// ============================================

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createSupabaseServer } from "../../../../lib/supabase";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createSupabaseServer();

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

    // Fetch scan
    const { data: scan, error: scanError } = await supabase
      .from("scans")
      .select("*")
      .eq("id", params.id)
      .eq("user_id", user.id)
      .single();

    if (scanError || !scan) {
      return NextResponse.json({ error: "Scan not found" }, { status: 404 });
    }

    // If completed, also return findings and fixes
    if (scan.status === "completed" || scan.status === "failed") {
      const [findingsResult, fixesResult] = await Promise.all([
        supabase
          .from("findings")
          .select("*")
          .eq("scan_id", params.id)
          .order("severity", { ascending: true }),
        supabase
          .from("fixes")
          .select("*")
          .eq("scan_id", params.id),
      ]);

      // Map findings to Fix references
      const fixesByScanId = fixesResult.data ?? [];
      const findings = (findingsResult.data ?? []).map((f) => ({
        id: f.id,
        category: f.category,
        severity: f.severity,
        title: f.title,
        description: f.description,
        filePath: f.file_path,
        lineStart: f.line_start,
        lineEnd: f.line_end,
        codeSnippet: f.code_snippet ?? "",
        fix: f.has_fix
          ? fixesByScanId.find((fx) => fx.finding_id === f.id) ?? undefined
          : undefined,
      }));

      return NextResponse.json({ ...scan, findings, fixes: fixesByScanId });
    }

    return NextResponse.json(scan);
  } catch (error) {
    console.error("Scan poll error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
