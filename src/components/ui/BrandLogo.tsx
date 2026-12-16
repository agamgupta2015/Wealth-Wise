import React from "react";

interface BrandLogoProps {
  compact?: boolean;
  showTagline?: boolean;
  inverted?: boolean;
}

/**
 * Paytm-integrated WealthWise lockup:
 * Iconic Paytm two-tone wordmark ("Pay" Deep Navy + "tm" Electric Cyan) paired with WealthWise.
 */
export function BrandLogo({
  compact = false,
  showTagline = false,
  inverted = false,
}: BrandLogoProps) {
  const payColor = inverted ? "#FFFFFF" : "#002970";
  const tmColor = "#00BAF2";
  const dividerColor = inverted ? "rgba(255,255,255,0.28)" : "#CBD5E1";
  const subColor = inverted ? "#BAE6FD" : "#002970";
  const taglineColor = inverted ? "rgba(255,255,255,0.72)" : "#64748B";

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: compact ? 8 : 10 }}>
      <svg
        width={compact ? 30 : 34}
        height={compact ? 30 : 34}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="11" fill="#002970" />
        <path
          d="M10 25.5L15.6 17L20.8 22.8L27 13.5L30.5 16.8"
          stroke="#00BAF2"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="27" cy="13.5" r="2.9" fill="#00BAF2" stroke="#FFFFFF" strokeWidth="1.5" />
        <path
          d="M10 30H30"
          stroke="#FFFFFF"
          strokeOpacity="0.45"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.08 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: compact ? "1.02rem" : "1.16rem",
              letterSpacing: "-0.04em",
            }}
          >
            <span style={{ color: payColor }}>Pay</span>
            <span style={{ color: tmColor }}>tm</span>
          </span>
          <span
            style={{
              width: 1.5,
              height: compact ? 15 : 17,
              background: dividerColor,
              borderRadius: 2,
            }}
          />
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              fontSize: compact ? "0.94rem" : "1.04rem",
              letterSpacing: "-0.02em",
              color: subColor,
            }}
          >
            WealthWise
          </span>
        </div>
        {showTagline && (
          <span style={{ fontSize: "0.67rem", color: taglineColor, marginTop: 3, fontWeight: 500 }}>
            Investments &amp; Financial Wellness
          </span>
        )}
      </div>
    </div>
  );
}
