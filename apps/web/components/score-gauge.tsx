// ============================================
// ShipSafe — Score Gauge Component
// Animated circular production-readiness score
// ============================================

"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "../lib/language-context";

interface ScoreGaugeProps {
  score: number;
  size?: number;
  label?: string;
}

export function ScoreGauge({ score, size = 160, label }: ScoreGaugeProps) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const { t } = useLanguage();

  useEffect(() => {
    let current = 0;
    const step = score / 40;
    const interval = setInterval(() => {
      current += step;
      if (current >= score) {
        setAnimatedScore(score);
        clearInterval(interval);
      } else {
        setAnimatedScore(Math.round(current));
      }
    }, 25);
    return () => clearInterval(interval);
  }, [score]);

  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (animatedScore / 100) * circumference;

  const color =
    score >= 90 ? "#00FF88" :
    score >= 70 ? "#88FF00" :
    score >= 50 ? "#FFB800" :
    score >= 25 ? "#FF8800" : "#FF3366";

  const s = t.score;
  const statusLabel = label || (
    score >= 90 ? s.productionReady :
    score >= 70 ? s.almostThere :
    score >= 50 ? s.needsWork :
    score >= 25 ? s.atRisk : s.dangerous
  );

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Background circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#1A1A2E"
            strokeWidth="10"
          />
          {/* Progress circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            style={{
              transition: "stroke-dashoffset 1s ease-out",
              filter: `drop-shadow(0 0 8px ${color}40)`,
            }}
          />
          {/* Score number */}
          <text
            x={size / 2}
            y={size / 2 - 6}
            textAnchor="middle"
            fill={color}
            fontSize={size / 3.5}
            fontWeight="800"
            fontFamily="JetBrains Mono, monospace"
          >
            {animatedScore}
          </text>
          <text
            x={size / 2}
            y={size / 2 + 18}
            textAnchor="middle"
            fill="#555"
            fontSize="13"
            fontFamily="system-ui"
          >
            / 100
          </text>
        </svg>
      </div>
      <span
        className="text-sm font-semibold tracking-wide"
        style={{ color }}
      >
        {statusLabel}
      </span>
    </div>
  );
}
