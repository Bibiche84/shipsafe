// ============================================
// ShipSafe — Scan Progress Component
// Animated real-time scan status
// ============================================

"use client";

import { ScanStatus } from "@shipsafe/shared";
import { SCAN_PHASES } from "@shipsafe/shared";

interface ScanProgressProps {
  currentStatus: ScanStatus;
}

export function ScanProgress({ currentStatus }: ScanProgressProps) {
  const currentIndex = SCAN_PHASES.findIndex(
    (p) => p.status === currentStatus
  );

  return (
    <div className="w-full max-w-md mx-auto py-8">
      <div className="space-y-3">
        {SCAN_PHASES.map((phase, index) => {
          const isDone = index < currentIndex;
          const isActive = index === currentIndex;
          const isPending = index > currentIndex;

          return (
            <div
              key={phase.status}
              className="flex items-center gap-3 transition-all duration-500"
              style={{
                opacity: isPending ? 0.3 : 1,
                transform: isActive ? "translateX(4px)" : "none",
              }}
            >
              {/* Status icon */}
              <div className="w-5 h-5 flex items-center justify-center">
                {isDone && (
                  <span className="text-emerald-400 text-sm">✓</span>
                )}
                {isActive && (
                  <span className="text-amber-400 text-sm animate-spin">⟳</span>
                )}
                {isPending && (
                  <span className="text-gray-700 text-sm">○</span>
                )}
              </div>

              {/* Label */}
              <span
                className="text-xs"
                style={{
                  fontFamily: "JetBrains Mono, monospace",
                  color: isDone
                    ? "#00FF88"
                    : isActive
                    ? "#FFB800"
                    : "#444",
                }}
              >
                {phase.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Progress bar */}
      <div className="mt-6 h-1 bg-gray-800 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{
            width: `${((currentIndex + 1) / SCAN_PHASES.length) * 100}%`,
            background: "linear-gradient(90deg, #00FF88, #00CC6A)",
          }}
        />
      </div>
    </div>
  );
}
