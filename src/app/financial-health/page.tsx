"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  Save,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Info,
  RotateCcw,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { HealthScoreRing } from "@/components/dashboard/HealthScoreRing";
import { CHART_AXIS_TICK, CHART_GRID_STROKE, CHART_TOOLTIP_STYLE } from "@/components/charts/ChartTheme";
import { useToast } from "@/components/ui/ToastProvider";
import { assessFinancialHealth, FinancialHealthInput } from "@/services/financial-health";
import { formatINR } from "@/utils/format";
import styles from "./Health.module.css";

const DEFAULT_FORM: FinancialHealthInput = {
  monthlyIncome: 100000,
  fixedExpenses: 25000,
  variableExpenses: 12000,
  existingEmis: 18000,
  currentSavings: 200000,
  existingInvestments: 500000,
  outstandingLoans: 900000,
  emergencyFund: 180000,
  dependents: 1,
  monthlyInvestmentContribution: 20000,
};

export default function FinancialHealthPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState<FinancialHealthInput>(DEFAULT_FORM);
  const [hasSavedProfile, setHasSavedProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/financial-profile", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.profile) {
          setHasSavedProfile(true);
          setForm({
            monthlyIncome: data.profile.monthlyIncome ?? 0,
            fixedExpenses: data.profile.fixedExpenses ?? 0,
            variableExpenses: data.profile.variableExpenses ?? 0,
            existingEmis: data.profile.existingEmis ?? 0,
            currentSavings: data.profile.currentSavings ?? 0,
            existingInvestments: data.profile.existingInvestments ?? 0,
            outstandingLoans: data.profile.outstandingLoans ?? 0,
            emergencyFund: data.profile.emergencyFund ?? 0,
            dependents: data.profile.dependents ?? 0,
            monthlyInvestmentContribution: data.profile.monthlyInvestmentContribution ?? 0,
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Deterministic, live-computed health report (zero LLM math)
  const report = useMemo(() => assessFinancialHealth(form), [form]);

  const chartData = useMemo(
    () =>
      report.indicators.map((ind) => ({
        name: ind.label.replace(" Ratio", "").replace(" Coverage", ""),
        score: ind.score,
        maxScore: ind.maxScore,
        pct: Math.round((ind.score / ind.maxScore) * 100),
        status: ind.status,
      })),
    [report]
  );

  function updateNumber(field: keyof FinancialHealthInput, raw: string) {
    const num = Math.max(0, Number(raw) || 0);
    setForm((prev) => ({ ...prev, [field]: num }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/financial-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save financial profile");
      }
      setHasSavedProfile(true);
      showToast("Financial profile saved! Dashboard & AI context updated.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not save profile", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell>
      <div className="ww-page-header">
        <div>
          <h1 className="ww-page-title">Financial Health Assessment</h1>
          <p className="ww-page-subtitle">
            Enter your monthly cash flows, reserves, investments, and loans to compute a transparent
            100-point wellness score.
          </p>
        </div>
        <span className={`ww-badge ${hasSavedProfile ? "ww-badge-success" : "ww-badge-warning"}`}>
          {hasSavedProfile ? "Synced to Profile" : "Draft: Save to Persist"}
        </span>
      </div>

      {loading ? (
        <div className="ww-grid-2">
          <div className="ww-skeleton" style={{ height: 480 }} />
          <div className="ww-skeleton" style={{ height: 480 }} />
        </div>
      ) : (
        <div className={styles.layoutGrid}>
          {/* Left: Interactive Financial Inputs Form */}
          <form onSubmit={handleSave} className="ww-card">
            <h2 style={{ fontSize: "1.1rem", marginBottom: 4 }}>Your Financial Inputs (₹ INR)</h2>
            <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: 16 }}>
              Your score recalculates live as you edit. Click Save to sync across your Dashboard and
              AI Assistant.
            </p>

            <div className={styles.formSectionTitle}>Monthly Cash Flow</div>
            <div className={styles.formGrid}>
              <div className="ww-field">
                <label className="ww-label" htmlFor="monthlyIncome">
                  Monthly Take-Home Income
                </label>
                <input
                  id="monthlyIncome"
                  type="number"
                  min={0}
                  step="any"
                  className="ww-input tabular-nums"
                  value={form.monthlyIncome}
                  onChange={(e) => updateNumber("monthlyIncome", e.target.value)}
                />
              </div>

              <div className="ww-field">
                <label className="ww-label" htmlFor="fixedExpenses">
                  Monthly Fixed Expenses
                </label>
                <input
                  id="fixedExpenses"
                  type="number"
                  min={0}
                  step="any"
                  className="ww-input tabular-nums"
                  value={form.fixedExpenses}
                  onChange={(e) => updateNumber("fixedExpenses", e.target.value)}
                />
              </div>

              <div className="ww-field">
                <label className="ww-label" htmlFor="variableExpenses">
                  Monthly Variable Expenses
                </label>
                <input
                  id="variableExpenses"
                  type="number"
                  min={0}
                  step="any"
                  className="ww-input tabular-nums"
                  value={form.variableExpenses}
                  onChange={(e) => updateNumber("variableExpenses", e.target.value)}
                />
              </div>

              <div className="ww-field">
                <label className="ww-label" htmlFor="existingEmis">
                  Existing Monthly EMIs
                </label>
                <input
                  id="existingEmis"
                  type="number"
                  min={0}
                  step="any"
                  className="ww-input tabular-nums"
                  value={form.existingEmis}
                  onChange={(e) => updateNumber("existingEmis", e.target.value)}
                />
              </div>
            </div>

            <div className={styles.formSectionTitle}>Assets, Reserves &amp; Liabilities</div>
            <div className={styles.formGrid}>
              <div className="ww-field">
                <label className="ww-label" htmlFor="emergencyFund">
                  Emergency Fund Amount
                </label>
                <input
                  id="emergencyFund"
                  type="number"
                  min={0}
                  step="any"
                  className="ww-input tabular-nums"
                  value={form.emergencyFund}
                  onChange={(e) => updateNumber("emergencyFund", e.target.value)}
                />
              </div>

              <div className="ww-field">
                <label className="ww-label" htmlFor="currentSavings">
                  Current Liquid Savings
                </label>
                <input
                  id="currentSavings"
                  type="number"
                  min={0}
                  step="any"
                  className="ww-input tabular-nums"
                  value={form.currentSavings}
                  onChange={(e) => updateNumber("currentSavings", e.target.value)}
                />
              </div>

              <div className="ww-field">
                <label className="ww-label" htmlFor="existingInvestments">
                  Existing Investments Total
                </label>
                <input
                  id="existingInvestments"
                  type="number"
                  min={0}
                  step="any"
                  className="ww-input tabular-nums"
                  value={form.existingInvestments}
                  onChange={(e) => updateNumber("existingInvestments", e.target.value)}
                />
              </div>

              <div className="ww-field">
                <label className="ww-label" htmlFor="outstandingLoans">
                  Total Outstanding Loans
                </label>
                <input
                  id="outstandingLoans"
                  type="number"
                  min={0}
                  step="any"
                  className="ww-input tabular-nums"
                  value={form.outstandingLoans}
                  onChange={(e) => updateNumber("outstandingLoans", e.target.value)}
                />
              </div>

              <div className="ww-field">
                <label className="ww-label" htmlFor="monthlyInvestmentContribution">
                  Monthly SIP / Investments
                </label>
                <input
                  id="monthlyInvestmentContribution"
                  type="number"
                  min={0}
                  step="any"
                  className="ww-input tabular-nums"
                  value={form.monthlyInvestmentContribution ?? 0}
                  onChange={(e) => updateNumber("monthlyInvestmentContribution", e.target.value)}
                />
              </div>

              <div className="ww-field">
                <label className="ww-label" htmlFor="dependents">
                  Financial Dependents (Optional)
                </label>
                <input
                  id="dependents"
                  type="number"
                  min={0}
                  max={15}
                  className="ww-input tabular-nums"
                  value={form.dependents ?? 0}
                  onChange={(e) => updateNumber("dependents", e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 22, flexWrap: "wrap" }}>
              <button type="submit" disabled={saving} className="ww-btn ww-btn-primary" style={{ flex: 1 }}>
                {saving ? <Loader2 size={16} className="ww-spin" /> : <Save size={16} />}
                <span>{saving ? "Saving Assessment..." : "Save Financial Profile"}</span>
              </button>
              <button
                type="button"
                className="ww-btn ww-btn-secondary"
                onClick={() => setForm(DEFAULT_FORM)}
                title="Load example figures"
              >
                <RotateCcw size={15} />
                Example
              </button>
            </div>

            <div className="ww-disclaimer" style={{ marginTop: 18 }}>
              <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Transparent Scoring Methodology: Savings Rate (25 pts) + Debt-to-Income (25 pts) +
                Emergency Fund Coverage (25 pts) + Investment Ratio (15 pts) + Net Asset Cushion (10
                pts) = 100 pts. All metrics are calculated deterministically.
              </span>
            </div>
          </form>

          {/* Right: Live Score Breakdown & Educational Recommendations */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div className="ww-card">
              <div className={styles.scoreHero}>
                <HealthScoreRing score={report.overallScore} grade={report.grade} size={154} />
                <div className={styles.scoreStats}>
                  <div className={styles.miniStat}>
                    <div className={styles.miniStatLabel}>Disposable Income</div>
                    <div
                      className={`${styles.miniStatVal} tabular-nums`}
                      style={{ color: report.disposableIncome >= 0 ? "#059669" : "#E11D48" }}
                    >
                      {formatINR(report.disposableIncome)}
                    </div>
                  </div>
                  <div className={styles.miniStat}>
                    <div className={styles.miniStatLabel}>Savings Percentage</div>
                    <div className={`${styles.miniStatVal} tabular-nums`}>{report.savingsPercentage}%</div>
                  </div>
                  <div className={styles.miniStat}>
                    <div className={styles.miniStatLabel}>Debt-to-Income</div>
                    <div className={`${styles.miniStatVal} tabular-nums`}>{report.debtToIncomeRatio}%</div>
                  </div>
                  <div className={styles.miniStat}>
                    <div className={styles.miniStatLabel}>Emergency Coverage</div>
                    <div className={`${styles.miniStatVal} tabular-nums`}>
                      {report.emergencyFundMonths} mos
                    </div>
                  </div>
                </div>
              </div>

              <h3 style={{ fontSize: "0.96rem", marginBottom: 12 }}>Score Pillar Breakdown (% of Max Points)</h3>
              <div style={{ width: "100%", height: 210 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} tick={CHART_AXIS_TICK} unit="%" />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={136}
                      tick={{ fill: "#334155", fontSize: 11.5 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(_val, _name, props) => {
                        const p = props?.payload as { score: number; maxScore: number; pct: number };
                        return [`${p.score}/${p.maxScore} pts (${p.pct}%)`, "Score"];
                      }}
                    />
                    <Bar dataKey="pct" radius={[0, 6, 6, 0]} barSize={18}>
                      {chartData.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={
                            entry.status === "Healthy"
                              ? "#059669"
                              : entry.status === "Needs Attention"
                                ? "#D97706"
                                : "#E11D48"
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Detailed Indicators */}
            <div className="ww-card">
              <h3 style={{ fontSize: "1.02rem" }}>Individual Financial Indicators</h3>
              <div className={styles.indicatorGrid}>
                {report.indicators.map((ind) => (
                  <div key={ind.id} className={styles.indicatorCard}>
                    <div className={styles.indicatorHead}>
                      <span className={styles.indicatorName}>{ind.label}</span>
                      <div className={styles.indicatorMeta}>
                        <span className="tabular-nums" style={{ fontWeight: 700 }}>
                          {ind.formattedValue}
                        </span>
                        <span style={{ color: "var(--text-muted)", fontSize: "0.76rem" }}>
                          ({ind.score}/{ind.maxScore} pts)
                        </span>
                        <span
                          className={`ww-badge ${
                            ind.status === "Healthy"
                              ? "ww-badge-success"
                              : ind.status === "Needs Attention"
                                ? "ww-badge-warning"
                                : "ww-badge-danger"
                          }`}
                        >
                          {ind.status}
                        </span>
                      </div>
                    </div>
                    <div className="ww-progress-track">
                      <div
                        className="ww-progress-fill"
                        style={{
                          width: `${Math.round((ind.score / ind.maxScore) * 100)}%`,
                          background:
                            ind.status === "Healthy"
                              ? "#059669"
                              : ind.status === "Needs Attention"
                                ? "#D97706"
                                : "#E11D48",
                        }}
                      />
                    </div>
                    <p className={styles.indicatorText}>{ind.explanation}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Improvement & Educational Action Plan */}
            <div className="ww-card">
              <h3 style={{ fontSize: "1.02rem", marginBottom: 6 }}>
                Areas to Improve &amp; Educational Next Steps
              </h3>
              {report.areasForImprovement.length > 0 ? (
                <div className={styles.suggestionList}>
                  {report.areasForImprovement.map((area, i) => (
                    <div key={i} className={styles.improveItem}>
                      <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{area}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="ww-alert ww-alert-success" style={{ marginTop: 8 }}>
                  <CheckCircle2 size={17} />
                  <span>All five financial health pillars are currently in the Healthy range!</span>
                </div>
              )}

              <div className={styles.suggestionList}>
                {report.educationalSuggestions.map((tip, i) => (
                  <div key={i} className={styles.suggestionItem}>
                    <Lightbulb size={16} style={{ color: "#00BAF2", flexShrink: 0, marginTop: 2 }} />
                    <span>{tip}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
