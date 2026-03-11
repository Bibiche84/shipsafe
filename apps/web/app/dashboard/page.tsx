// ============================================
// ShipSafe — Dashboard Page
// ============================================

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { LanguageSwitcher } from "../../components/language-switcher";
import { useLanguage } from "../../lib/language-context";
import { getAccessToken, createSupabaseBrowser } from "../../lib/supabase";

interface Repo {
  id: string;
  fullName: string;
  language: string | null;
  private: boolean;
  lastScore: number | null;
  lastScanId: string | null;
  pushedAt: string;
}

function scoreColor(score: number | null): string {
  if (score === null) return "#444";
  if (score >= 80) return "#00FF88";
  if (score >= 50) return "#FFB800";
  return "#FF3366";
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function DashboardPage() {
  const [repos, setRepos] = useState<Repo[]>([]);
  const [scanning, setScanning] = useState<string | null>(null);
  const [scansRemaining, setScansRemaining] = useState<number>(0);
  const [userAvatar, setUserAvatar] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { t } = useLanguage();
  const d = t.dashboard;
  const router = useRouter();

  useEffect(() => {
    loadRepos();
  }, []);

  const loadRepos = async () => {
    try {
      const token = await getAccessToken();
      if (!token) {
        router.push("/login");
        return;
      }

      const res = await fetch("/api/repos", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        router.push("/login");
        return;
      }

      if (!res.ok) throw new Error("Failed to load repos");

      const data = await res.json();
      setRepos(data.repos);
      setScansRemaining(data.scansRemaining);
      setUserAvatar(data.user?.avatarUrl ?? null);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  const handleScan = async (repoFullName: string, repoId: string) => {
    setScanning(repoId);
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ repoFullName }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error ?? "Scan failed");
        setScanning(null);
        return;
      }

      const { scanId } = await res.json();
      router.push(`/dashboard/repos/${scanId}`);
    } catch (err) {
      alert(String(err));
      setScanning(null);
    }
  };

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowser();
    await supabase.auth.signOut();
    router.push("/login");
  };

  return (
    <div className="min-h-screen">
      {/* Top bar */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-[#1A1A2E] sticky top-0 bg-[#08080D]/90 backdrop-blur-lg z-50">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black text-black"
            style={{ background: "linear-gradient(135deg, #00FF88, #00CC6A)" }}>
            S
          </div>
          <span className="font-extrabold tracking-tight">ShipSafe</span>
        </div>
        <div className="flex items-center gap-3">
          <LanguageSwitcher />
          <div className="text-xs text-gray-500 font-mono px-3 py-1 rounded-full border border-[#1A1A2E]">
            {d.scansRemaining(scansRemaining)}
          </div>
          {userAvatar ? (
            <button onClick={handleSignOut}>
              <img src={userAvatar} alt="avatar" className="w-8 h-8 rounded-full" />
            </button>
          ) : (
            <button onClick={handleSignOut} className="w-8 h-8 rounded-full bg-gray-800 flex items-center justify-center text-xs font-bold">
              ?
            </button>
          )}
        </div>
      </header>

      {/* Content */}
      <main className="max-w-3xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">{d.yourProjects}</h1>
            <p className="text-sm text-gray-600 mt-1">{d.subtitle}</p>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card p-4 animate-pulse">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gray-800" />
                  <div className="flex-1">
                    <div className="h-3 bg-gray-800 rounded w-40 mb-2" />
                    <div className="h-2 bg-gray-800 rounded w-24" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="card p-4 border-red-500/20" style={{ background: "#FF336608" }}>
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        {/* Repo list */}
        {!loading && !error && (
          <div className="space-y-3">
            {repos.map((repo) => (
              <div
                key={repo.id}
                className="card p-4 flex items-center justify-between hover:border-[#2A2A4E] transition-all"
                onClick={() => repo.lastScanId && router.push(`/dashboard/repos/${repo.lastScanId}`)}
                style={{ cursor: repo.lastScanId ? "pointer" : "default" }}
              >
                <div className="flex items-center gap-4">
                  {/* Score badge */}
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{ background: `${scoreColor(repo.lastScore)}10` }}>
                    {repo.lastScore !== null ? (
                      <span className="text-sm font-extrabold font-mono" style={{ color: scoreColor(repo.lastScore) }}>
                        {repo.lastScore}
                      </span>
                    ) : (
                      <span className="text-gray-600 text-lg">—</span>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <div className="text-sm font-semibold">{repo.fullName}</div>
                      {repo.private && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded border border-[#1A1A2E] text-gray-600">
                          private
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-gray-600 flex items-center gap-2 mt-0.5">
                      {repo.language && <span>{repo.language}</span>}
                      {repo.language && <span>•</span>}
                      <span>{d.scanned(timeAgo(repo.pushedAt))}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleScan(repo.fullName, repo.id);
                  }}
                  disabled={scanning === repo.id}
                  className="px-4 py-2 text-xs font-bold rounded-lg transition-all shrink-0"
                  style={{
                    background: scanning === repo.id ? "#1A1A2E" : "linear-gradient(135deg, #00FF88, #00CC6A)",
                    color: scanning === repo.id ? "#00FF88" : "#000",
                    opacity: scanning === repo.id ? 0.7 : 1,
                  }}
                >
                  {scanning === repo.id ? d.scanning : repo.lastScore !== null ? d.rescan : d.scan}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Upgrade CTA */}
        <div className="mt-10 card p-6 text-center border-dashed">
          <p className="text-sm text-gray-500 mb-3">{d.upgradeCTA}</p>
          <button className="btn-primary px-6 py-2.5 text-xs">{d.upgradeBtn}</button>
        </div>
      </main>
    </div>
  );
}
