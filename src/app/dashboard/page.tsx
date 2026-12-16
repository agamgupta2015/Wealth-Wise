"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  Wallet,
  TrendingDown,
  Landmark,
  CreditCard,
  PiggyBank,
  TrendingUp,
  Percent,
  HeartPulse,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Info,
  RefreshCw,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { HealthScoreRing } from "@/components/dashboard/HealthScoreRing";
import { CHART_AXIS_TICK, CHART_GRID_STROKE, CHART_TOOLTIP_STYLE } from "@/components/charts/ChartTheme";
import { useToast } from "@/components/ui/ToastProvider";
import { DashboardSummary } from "@/types";
import { formatCompactINR, formatDateShort, formatINR } from "@/utils/format";
import styles from "./Dashboard.module.css";

export default function DashboardPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/dashboard/summary", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load dashboard summary");
      const json = (await res.json()) as DashboardSummary;
      setData(json);
    } catch {
      showToast("Unable to load dashboard metrics.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  async function handleSeedSampleData() {
    setSeeding(true);
    try {
      const res = await fetch("/api/demo/seed", { method: "POST" });
      if (!res.ok) throw new Error("Failed to load sample data");
      showToast("Sample financial data loaded into your account!", "success");
      await loadDashboard();
    } catch {
      showToast("Could not load sample data.", "error");
    } finally {
      setSeeding(false);
    }
  }

  return (
    <AppShell>
      <div className="ww-page-header">
        <div>
          <h1 className="ww-page-title">Financial Overview</h1>
          <p className="ww-page-subtitle">
            Real-time snapshot of your income, cash flow, debt, investments, goals, and financial
            wellness score.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            className="ww-btn ww-btn-secondary ww-btn-sm"
            onClick={() => void loadDashboard()}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? "ww-spin" : ""} />
            Refresh
          </button>
          <Link href="/financial-health" className="ww-btn ww-btn-primary ww-btn-sm">
            Update Financial Profile
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      {loading && !data ? (
        <div className={styles.kpiGrid}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="ww-skeleton" style={{ height: 112 }} />
          ))}
        </div>
      ) : data ? (
        <>
          {/* Onboarding Banner for fresh accounts */}
          {(!data.profile || data.metrics.monthlyIncome === 0) && (
            <div className={styles.onboardingBanner}>
              <div>
                <h2 style={{ fontSize: "1.12rem", marginBottom: 4 }}>
                  Welcome to WealthWise! Let&apos;s personalize your dashboard
                </h2>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.88rem" }}>
                  Enter your monthly income, expenses, EMIs, and savings in Financial Health, or
                  load realistic sample data to explore all charts instantly.
                </p>
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Link href="/financial-health" className="ww-btn ww-btn-primary">
                  Start Assessment
                </Link>
                <button
                  type="button"
                  onClick={handleSeedSampleData}
                  disabled={seeding}
                  className="ww-btn ww-btn-secondary"
                >
                  <Sparkles size={16} />
                  {seeding ? "Loading Sample Data..." : "Load Sample Data"}
                </button>
              </div>
            </div>
          )}

          {/* 8 Required KPI Cards */}
          <div className={styles.kpiGrid}>
            <div className={styles.kpiCard}>
              <div className={styles.kpiHeader}>
                <span className={styles.kpiLabel}>Monthly Income</span>
                <span className={styles.kpiIcon} style={{ background: "#ECFDF5", color: "#059669" }}>
                  <Wallet size={17} />
                </span>
              </div>
              <div className={`${styles.kpiValue} tabular-nums`}>{formatINR(data.metrics.monthlyIncome)}</div>
              <div className={styles.kpiSub}>Net take-home per month</div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiHeader}>
                <span className={styles.kpiLabel}>Monthly Expenses</span>
                <span className={styles.kpiIcon} style={{ background: "#FFF1F2", color: "#E11D48" }}>
                  <TrendingDown size={17} />
                </span>
              </div>
              <div className={`${styles.kpiValue} tabular-nums`}>{formatINR(data.metrics.monthlyExpenses)}</div>
              <div className={styles.kpiSub}>Fixed + variable living costs</div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiHeader}>
                <span className={styles.kpiLabel}>Outstanding Loans</span>
                <span className={styles.kpiIcon} style={{ background: "#FFFBEB", color: "#D97706" }}>
                  <Landmark size={17} />
                </span>
              </div>
              <div className={`${styles.kpiValue} tabular-nums`}>{formatINR(data.metrics.totalOutstandingLoans)}</div>
              <div className={styles.kpiSub}>Total remaining debt principal</div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiHeader}>
                <span className={styles.kpiLabel}>Monthly EMI</span>
                <span className={styles.kpiIcon} style={{ background: "#EEF2FF", color: "#4F46E5" }}>
                  <CreditCard size={17} />
                </span>
              </div>
              <div className={`${styles.kpiValue} tabular-nums`}>{formatINR(data.metrics.monthlyEmi)}</div>
              <div className={styles.kpiSub}>DTI ratio: {data.health.debtToIncomeRatio}%</div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiHeader}>
                <span className={styles.kpiLabel}>Monthly Savings</span>
                <span className={styles.kpiIcon} style={{ background: "#E8F8FD", color: "#00BAF2" }}>
                  <PiggyBank size={17} />
                </span>
              </div>
              <div className={`${styles.kpiValue} tabular-nums`}>{formatINR(data.metrics.monthlySavings)}</div>
              <div className={styles.kpiSub}>Disposable surplus after EMIs</div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiHeader}>
                <span className={styles.kpiLabel}>Current Investments</span>
                <span className={styles.kpiIcon} style={{ background: "#E0F2FE", color: "#002970" }}>
                  <TrendingUp size={17} />
                </span>
              </div>
              <div className={`${styles.kpiValue} tabular-nums`}>{formatINR(data.metrics.currentInvestments)}</div>
              <div className={styles.kpiSub}>Net worth: {formatCompactINR(data.metrics.netWorth)}</div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiHeader}>
                <span className={styles.kpiLabel}>Monthly Savings Rate</span>
                <span className={styles.kpiIcon} style={{ background: "#ECFDF5", color: "#059669" }}>
                  <Percent size={17} />
                </span>
              </div>
              <div className={`${styles.kpiValue} tabular-nums`}>{data.metrics.monthlySavingsRate}%</div>
              <div className={styles.kpiSub}>Target benchmark: ≥ 20%</div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiHeader}>
                <span className={styles.kpiLabel}>Financial Health Score</span>
                <span className={styles.kpiIcon} style={{ background: "#E8F8FD", color: "#002970" }}>
                  <HeartPulse size={17} />
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                <span className={`${styles.kpiValue} tabular-nums`}>
                  {data.metrics.financialHealthScore}
                </span>
                <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>/ 100</span>
                <span
                  className={`ww-badge ${
                    data.metrics.financialHealthScore >= 75
                      ? "ww-badge-success"
                      : data.metrics.financialHealthScore >= 50
                        ? "ww-badge-warning"
                        : "ww-badge-danger"
                  }`}
                >
                  {data.metrics.healthGrade}
                </span>
              </div>
              <div className={styles.kpiSub}>Emergency cover: {data.metrics.emergencyFundMonths} mos</div>
            </div>
          </div>

          {/* Charts Row 1: Income vs Expense + Investment Allocation */}
          <div className={styles.chartsRow}>
            <div className="ww-card">
              <div className={styles.cardHeader}>
                <div>
                  <h2 className={styles.cardTitle}>Income vs. Expenses &amp; Surplus Trend</h2>
                  <p className={styles.cardDesc}>6-month cash flow computed from your stored activity</p>
                </div>
                <Link href="/transactions" className="ww-btn ww-btn-ghost ww-btn-sm">
                  View Ledger <ArrowRight size={14} />
                </Link>
              </div>
              <div className={styles.chartWrap}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.incomeVsExpense} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00BAF2" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#00BAF2" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#E11D48" stopOpacity={0.18} />
                        <stop offset="95%" stopColor="#E11D48" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} />
                    <XAxis dataKey="month" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                    <YAxis
                      width={78}
                      tick={CHART_AXIS_TICK}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => formatCompactINR(Number(v))}
                    />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(val) => formatINR(Number(val))}
                    />
                    <Legend wrapperStyle={{ fontSize: "0.8rem" }} />
                    <Area
                      type="monotone"
                      dataKey="income"
                      name="Income"
                      stroke="#00BAF2"
                      strokeWidth={2.5}
                      fill="url(#incomeGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="expenses"
                      name="Expenses"
                      stroke="#E11D48"
                      strokeWidth={2.2}
                      fill="url(#expenseGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="savings"
                      name="Net Savings"
                      stroke="#002970"
                      strokeWidth={2.2}
                      fill="transparent"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="ww-card">
              <div className={styles.cardHeader}>
                <div>
                  <h2 className={styles.cardTitle}>Investment Allocation</h2>
                  <p className={styles.cardDesc}>Distribution across your tracked asset classes</p>
                </div>
                <Link href="/profile" className="ww-btn ww-btn-ghost ww-btn-sm">
                  Manage <ArrowRight size={14} />
                </Link>
              </div>

              {data.investmentAllocation.length > 0 ? (
                <div className={styles.allocWrap}>
                  <div style={{ width: "100%", height: 220 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.investmentAllocation}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={56}
                          outerRadius={84}
                          paddingAngle={3}
                        >
                          {data.investmentAllocation.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} stroke="none" />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={CHART_TOOLTIP_STYLE}
                          formatter={(val) => formatINR(Number(val))}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className={styles.allocLegend}>
                    {data.investmentAllocation.map((item) => (
                      <div key={item.name} className={styles.allocRow}>
                        <div className={styles.allocLeft}>
                          <span className={styles.allocDot} style={{ background: item.color }} />
                          <span className={styles.allocName}>{item.name}</span>
                        </div>
                        <span className={`${styles.allocVal} tabular-nums`}>
                          {item.percentage}% ({formatCompactINR(item.value)})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="ww-empty">
                  <p>No individual investment holdings tracked yet.</p>
                  <Link href="/profile" className="ww-btn ww-btn-secondary ww-btn-sm">
                    Add Portfolio Holdings
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Row 2: Monthly Cash-Flow Bar Chart + Financial Health Ring & Insights */}
          <div className={styles.secondaryRow}>
            <div className="ww-card">
              <div className={styles.cardHeader}>
                <div>
                  <h2 className={styles.cardTitle}>Monthly Cash-Flow Composition</h2>
                  <p className={styles.cardDesc}>Expenses vs. EMI commitments vs. retained savings</p>
                </div>
              </div>
              <div className={styles.chartWrap}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.incomeVsExpense} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} />
                    <XAxis dataKey="month" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                    <YAxis
                      width={78}
                      tick={CHART_AXIS_TICK}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => formatCompactINR(Number(v))}
                    />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(val) => formatINR(Number(val))}
                    />
                    <Legend wrapperStyle={{ fontSize: "0.8rem" }} />
                    <Bar dataKey="expenses" name="Expenses" fill="#E11D48" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="emi" name="EMIs" fill="#002970" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="savings" name="Savings" fill="#00BAF2" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="ww-card">
              <div className={styles.cardHeader}>
                <div>
                  <h2 className={styles.cardTitle}>Personalized Financial Insights</h2>
                  <p className={styles.cardDesc}>Generated deterministically from your profile</p>
                </div>
                <HealthScoreRing
                  score={data.metrics.financialHealthScore}
                  grade={data.metrics.healthGrade}
                  size={84}
                />
              </div>

              <div className={styles.insightList}>
                {data.insights.map((ins) => (
                  <div
                    key={ins.id}
                    className={`${styles.insightItem} ${
                      ins.type === "positive"
                        ? styles.insightPositive
                        : ins.type === "warning"
                          ? styles.insightWarning
                          : styles.insightInfo
                    }`}
                  >
                    <div style={{ marginTop: 2 }}>
                      {ins.type === "positive" && <CheckCircle2 size={17} color="#059669" />}
                      {ins.type === "warning" && <AlertTriangle size={17} color="#D97706" />}
                      {ins.type === "info" && <Info size={17} color="#00BAF2" />}
                    </div>
                    <div>
                      <div className={styles.insightTitle}>
                        <span>{ins.title}</span>
                        {ins.metric && (
                          <span className="ww-badge ww-badge-muted tabular-nums">{ins.metric}</span>
                        )}
                      </div>
                      <p className={styles.insightDesc}>{ins.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Row 3: Financial Goal Progress + Recent Activity */}
          <div className={styles.secondaryRow}>
            <div className="ww-card">
              <div className={styles.cardHeader}>
                <div>
                  <h2 className={styles.cardTitle}>Financial Goal Progress</h2>
                  <p className={styles.cardDesc}>Tracking your active savings milestones</p>
                </div>
                <Link href="/goals" className="ww-btn ww-btn-ghost ww-btn-sm">
                  Manage Goals <ArrowRight size={14} />
                </Link>
              </div>

              {data.goals.length > 0 ? (
                <div className={styles.goalList}>
                  {data.goals.slice(0, 4).map((goal) => (
                    <div key={goal._id} className={styles.goalItem}>
                      <div className={styles.goalTop}>
                        <div>
                          <div className={styles.goalName}>{goal.name}</div>
                          <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                            {goal.category} · Target {formatDateShort(goal.targetDate)}
                          </span>
                        </div>
                        <span
                          className={`ww-badge ${
                            goal.status === "Completed"
                              ? "ww-badge-success"
                              : goal.status === "On Track"
                                ? "ww-badge-teal"
                                : "ww-badge-warning"
                          }`}
                        >
                          {goal.progressPercentage}%
                        </span>
                      </div>
                      <div className="ww-progress-track">
                        <div
                          className="ww-progress-fill"
                          style={{ width: `${Math.min(100, goal.progressPercentage)}%` }}
                        />
                      </div>
                      <div className={styles.goalAmounts}>
                        <span className="tabular-nums">
                          Saved: {formatINR(goal.currentSaved)} / {formatINR(goal.targetAmount)}
                        </span>
                        <span className="tabular-nums">
                          Monthly: {formatINR(goal.monthlyContribution)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="ww-empty">
                  <p>No financial goals created yet.</p>
                  <Link href="/goals" className="ww-btn ww-btn-primary ww-btn-sm">
                    Create Your First Goal
                  </Link>
                </div>
              )}
            </div>

            <div className="ww-card">
              <div className={styles.cardHeader}>
                <div>
                  <h2 className={styles.cardTitle}>Recent Financial Activity</h2>
                  <p className={styles.cardDesc}>Latest recorded income, expenses, EMIs &amp; SIPs</p>
                </div>
                <Link href="/transactions" className="ww-btn ww-btn-ghost ww-btn-sm">
                  All Activity <ArrowRight size={14} />
                </Link>
              </div>

              {data.recentTransactions.length > 0 ? (
                <div className="ww-table-wrap">
                  <table className="ww-table">
                    <thead>
                      <tr>
                        <th>Activity</th>
                        <th>Date</th>
                        <th style={{ textAlign: "right" }}>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recentTransactions.map((tx) => (
                        <tr key={tx._id}>
                          <td>
                            <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>{tx.title}</div>
                            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                              {tx.category} · {tx.paymentMethod || "UPI"}
                            </div>
                          </td>
                          <td style={{ fontSize: "0.82rem", color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                            {formatDateShort(tx.date)}
                          </td>
                          <td style={{ textAlign: "right", whiteSpace: "nowrap" }} className="tabular-nums">
                            <span
                              className={
                                tx.type === "income"
                                  ? styles.txAmountPositive
                                  : tx.type === "investment"
                                    ? styles.txAmountInvest
                                    : styles.txAmountNegative
                              }
                            >
                              {tx.type === "income" ? "+" : "-"}
                              {formatINR(tx.amount)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="ww-empty">
                  <p>No transactions recorded yet.</p>
                  <Link href="/transactions" className="ww-btn ww-btn-secondary ww-btn-sm">
                    Record Transaction
                  </Link>
                </div>
              )}
            </div>
          </div>
        </>
      ) : null}
    </AppShell>
  );
}
