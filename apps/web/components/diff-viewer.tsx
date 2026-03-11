// ============================================
// ShipSafe — Diff Viewer Component
// Shows before/after code changes
// ============================================

"use client";

interface DiffViewerProps {
  diff: string;
  fileName: string;
}

export function DiffViewer({ diff, fileName }: DiffViewerProps) {
  const lines = diff.split("\n");

  return (
    <div className="rounded-xl overflow-hidden border border-gray-800">
      {/* File header */}
      <div
        className="px-4 py-2 border-b border-gray-800 flex items-center gap-2"
        style={{ background: "#0D0D14" }}
      >
        <span className="text-gray-500 text-xs">📁</span>
        <span
          className="text-xs text-gray-400"
          style={{ fontFamily: "JetBrains Mono, monospace" }}
        >
          {fileName}
        </span>
      </div>

      {/* Diff content */}
      <div
        className="p-0 overflow-x-auto"
        style={{ background: "#08080D" }}
      >
        {lines.map((line, i) => {
          const isAdded = line.startsWith("+") && !line.startsWith("+++");
          const isRemoved = line.startsWith("-") && !line.startsWith("---");
          const isHeader = line.startsWith("@@");
          const isMeta = line.startsWith("---") || line.startsWith("+++");

          if (isMeta) return null;

          let bgColor = "transparent";
          let textColor = "#666";
          let prefix = " ";

          if (isAdded) {
            bgColor = "#00FF8810";
            textColor = "#00FF88";
            prefix = "+";
          } else if (isRemoved) {
            bgColor = "#FF336610";
            textColor = "#FF3366";
            prefix = "-";
          } else if (isHeader) {
            bgColor = "#3B82F608";
            textColor = "#3B82F6";
          }

          return (
            <div
              key={i}
              className="px-4 py-0.5 flex"
              style={{
                background: bgColor,
                fontFamily: "JetBrains Mono, monospace",
                fontSize: "11px",
                lineHeight: "20px",
              }}
            >
              <span
                className="w-4 flex-shrink-0 text-center select-none"
                style={{ color: textColor, opacity: 0.6 }}
              >
                {isHeader ? "" : prefix}
              </span>
              <span style={{ color: textColor }}>
                {isAdded || isRemoved ? line.substring(1) : line}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
