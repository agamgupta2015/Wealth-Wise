import { NumberVerification } from "@/types";

/**
 * Grounding check for model-written answers.
 *
 * A language model can state a rupee figure or percentage that no calculator produced.
 * This verifier extracts every such figure from a reply and checks that it can be traced
 * to the evidence the model was given (tool results, the user's profile, retrieved
 * passages, the user's own message). Figures that cannot be traced are reported so the UI
 * can warn the user instead of presenting them as fact.
 */
const UNIT_MULTIPLIER: Record<string, number> = {
  k: 1e3,
  thousand: 1e3,
  l: 1e5,
  lac: 1e5,
  lakh: 1e5,
  lakhs: 1e5,
  cr: 1e7,
  crore: 1e7,
  crores: 1e7,
};

interface Figure {
  raw: string;
  value: number;
  kind: "rupee" | "percent";
  rounded: boolean;
}

const RUPEE_RE = /(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)\s*(crores?|cr|lakhs?|lac|thousand|k|l)?\b/gi;
const PERCENT_RE = /(\d+(?:\.\d+)?)\s*%/g;

function extractFigures(text: string): Figure[] {
  const figures: Figure[] = [];
  for (const m of text.matchAll(RUPEE_RE)) {
    const base = Number(m[1].replace(/,/g, ""));
    if (!Number.isFinite(base)) continue;
    const unit = (m[2] || "").toLowerCase();
    figures.push({
      raw: m[0].trim(),
      value: base * (UNIT_MULTIPLIER[unit] || 1),
      kind: "rupee",
      rounded: Boolean(unit),
    });
  }
  for (const m of text.matchAll(PERCENT_RE)) {
    const value = Number(m[1]);
    if (Number.isFinite(value)) figures.push({ raw: m[0].trim(), value, kind: "percent", rounded: false });
  }
  return figures;
}

function collectEvidenceNumbers(evidence: unknown, out: number[]): void {
  if (evidence === null || evidence === undefined) return;
  if (typeof evidence === "number") {
    if (Number.isFinite(evidence)) out.push(Math.abs(evidence));
    return;
  }
  if (typeof evidence === "string") {
    for (const f of extractFigures(evidence)) out.push(f.value);
    for (const m of evidence.matchAll(/\d[\d,]*(?:\.\d+)?/g)) {
      const n = Number(m[0].replace(/,/g, ""));
      if (Number.isFinite(n)) out.push(n);
    }
    return;
  }
  if (Array.isArray(evidence)) {
    for (const item of evidence) collectEvidenceNumbers(item, out);
    return;
  }
  if (typeof evidence === "object") {
    for (const value of Object.values(evidence as Record<string, unknown>)) {
      collectEvidenceNumbers(value, out);
    }
  }
}

function isGrounded(figure: Figure, evidence: number[]): boolean {
  if (figure.kind === "percent") {
    if (figure.value === 100 || figure.value === 0) return true;
    return evidence.some((e) => Math.abs(e - figure.value) <= 0.11);
  }
  // Model answers often round ("₹1.2 lakh" for ₹1,23,456), so unit-suffixed figures get slack.
  const tolerance = figure.rounded
    ? Math.max(1, figure.value * 0.05)
    : Math.max(1, figure.value * 0.006);
  return evidence.some((e) => Math.abs(e - figure.value) <= tolerance);
}

export function verifyNumbers(reply: string, evidence: unknown[]): NumberVerification {
  const figures = extractFigures(reply);
  const evidenceNumbers: number[] = [];
  collectEvidenceNumbers(evidence, evidenceNumbers);

  const unverified = new Set<string>();
  let verified = 0;
  for (const figure of figures) {
    if (isGrounded(figure, evidenceNumbers)) verified++;
    else unverified.add(figure.raw);
  }
  return { checked: figures.length, verified, unverified: Array.from(unverified) };
}
