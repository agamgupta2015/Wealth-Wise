"use client";

import React from "react";

interface HealthScoreRingProps {
  score: number;
  grade: string;
  size?: number;
}

export function HealthScoreRing({ score, grade, size = 152 }: HealthScoreRingProps) {
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, score));
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 80 ? "#059669" : clamped >= 65 ? "#00BAF2" : clamped >= 45 ? "#D97706" : "#E11D48";

  return (
    <div
      style={{
        position: "relative",
        width: size,
        height: size,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 600ms cubic-bezier(0.4, 0, 0.2, 1)" }}
        />
      </svg>
      <div
        style={{
          position: "absolute",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
        }}
      >
        <span
          className="tabular-nums"
          style={{ fontSize: size * 0.24, fontWeight: 800, lineHeight: 1, color: "#002970" }}
        >
          {clamped}
        </span>
        <span style={{ fontSize: "0.72rem", color: "#64748B", marginTop: 3 }}>out of 100</span>
        <span
          style={{
            marginTop: 4,
            fontSize: "0.68rem",
            fontWeight: 800,
            color: strokeColor,
            textTransform: "uppercase",
            letterSpacing: "0.05em",
          }}
        >
          {grade}
        </span>
      </div>
    </div>
  );
}
