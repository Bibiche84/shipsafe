// ============================================
// ShipSafe — Finding Card Component
// Displays a single finding with no jargon
// ============================================

"use client";

import { useState } from "react";
import { Finding } from "@shipsafe/shared";
import { useLanguage } from "../lib/language-context";

interface FindingCardProps {
  finding: Finding;
  onFix?: (findingId: string) => void;
}

const severityStyle = {
  critical: {
    icon: "🔴",
    color: "#FF3366",
    bgColor: "#FF336610",
    borderColor: "#FF336640",
  },
  warning: {
    icon: "🟠",
    color: "#FFB800",
    bgColor: "#FFB80010",
    borderColor: "#FFB80040",
  },
  info: {
    icon: "🔵",
    color: "#3B82F6",
    bgColor: "#3B82F610",
    borderColor: "#3B82F640",
  },
};

export function FindingCard({ finding, onFix }: FindingCardProps) {
  const [expanded, setExpanded] = useState(false);
  const { t } = useLanguage();
  const style = severityStyle[finding.severity];
  const config = t.findings[finding.severity];

  return (
    <div
      className="rounded-xl border transition-all duration-200 hover:border-opacity-80"
      style={{
        background: style.bgColor,
        borderColor: style.borderColor,
        borderLeftWidth: "3px",
        borderLeftColor: style.color,
      }}
    >
      <div
        className="p-4 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-xs">{style.icon}</span>
            <span
              className="text-[10px] font-bold tracking-widest"
              style={{ color: style.color, fontFamily: "JetBrains Mono, monospace" }}
            >
              {config.label}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {finding.fix && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-medium">
                {t.findings.autoFixable}
              </span>
            )}
            <span className="text-gray-600 text-xs">
              {expanded ? "▲" : "▼"}
            </span>
          </div>
        </div>

        {/* Title */}
        <h3 className="text-sm font-semibold text-gray-200 mb-1">
          {finding.title}
        </h3>

        {/* Description */}
        <p className="text-xs text-gray-500 leading-relaxed">
          {finding.description}
        </p>
      </div>

      {/* Expanded: code snippet + fix button */}
      {expanded && (
        <div className="px-4 pb-4 border-t border-gray-800/50">
          {/* File location */}
          <div
            className="mt-3 text-[11px] text-gray-600 mb-2"
            style={{ fontFamily: "JetBrains Mono, monospace" }}
          >
            📁 {finding.filePath}:{finding.lineStart}
          </div>

          {/* Code snippet */}
          {finding.codeSnippet && (
            <pre
              className="p-3 rounded-lg text-[11px] overflow-x-auto mb-3"
              style={{
                background: "#0A0A0F",
                color: "#A8A8B8",
                fontFamily: "JetBrains Mono, monospace",
                lineHeight: 1.6,
              }}
            >
              {finding.codeSnippet}
            </pre>
          )}

          {/* Fix button */}
          {finding.fix && onFix && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onFix(finding.id);
              }}
              className="w-full py-2.5 rounded-lg text-xs font-bold tracking-wide transition-all duration-200"
              style={{
                background: `linear-gradient(135deg, ${style.color}, ${style.color}CC)`,
                color: "#000",
              }}
            >
              {t.findings.fixButton}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
