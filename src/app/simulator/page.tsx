"use client";

import React, { useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { AlertTriangle, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { CHART_AXIS_TICK, CHART_GRID_STROKE, CHART_TOOLTIP_STYLE } from "@/components/charts/ChartTheme";
import {
  calculateEMI,
  calculateFD,
  calculateInflation,
  calculateLoanPrepayment,
  calculateLumpsum,
  calculateRD,
  calculateSIP,
} from "@/services/calculators";
import { formatCompactINR, formatINR } from "@/utils/format";
import styles from "./Simulator.module.css";

type CalcTab = "sip" | "lumpsum" | "fd" | "rd" | "inflation" | "emi" | "prepayment";

const CALC_TABS: Array<{ id: CalcTab; label: string }> = [
  { id: "sip", label: "SIP Calculator" },
  { id: "lumpsum", label: "Lumpsum" },
  { id: "fd", label: "Fixed Deposit (FD)" },
  { id: "rd", label: "Recurring Deposit (RD)" },
  { id: "inflation", label: "Inflation" },
  { id: "emi", label: "Loan EMI" },
  { id: "prepayment", label: "Loan Prepayment" },
];

function SliderControl({
  label,
  value,
  min,
  max,
  step,
  suffix = "",
  prefix = "",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  prefix?: string;
  onChange: (val: number) => void;
}) {
  return (
    <div className={styles.sliderBlock}>
      <div className={styles.sliderTop}>
        <label className={styles.sliderLabel}>{label}</label>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {prefix && <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>{prefix}</span>}
          <input
            type="number"
            className={`${styles.sliderNumInput} tabular-nums`}
            value={value}
            min={min}
            max={max}
            step={step}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (Number.isFinite(v)) onChange(Math.min(max, Math.max(min, v)));
            }}
          />
          {suffix && <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>{suffix}</span>}
        </div>
      </div>
      <input
        type="range"
        className="ww-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <div className={styles.sliderBounds}>
        <span>
          {prefix}
          {min.toLocaleString("en-IN")}
          {suffix}
        </span>
        <span>
          {prefix}
          {max.toLocaleString("en-IN")}
          {suffix}
        </span>
      </div>
    </div>
  );
}

export default function SimulatorPage() {
  const [tab, setTab] = useState<CalcTab>("sip");

  // SIP State
  const [sipMonthly, setSipMonthly] = useState(15000);
  const [sipYears, setSipYears] = useState(12);
  const [sipRate, setSipRate] = useState(12);
  const [sipStepUp, setSipStepUp] = useState(0);

  // Lumpsum State
  const [lumpPrincipal, setLumpPrincipal] = useState(500000);
  const [lumpYears, setLumpYears] = useState(10);
  const [lumpRate, setLumpRate] = useState(11);

  // FD State
  const [fdPrincipal, setFdPrincipal] = useState(300000);
  const [fdRate, setFdRate] = useState(7.25);
  const [fdYears, setFdYears] = useState(5);
  const [fdCompounding, setFdCompounding] = useState(4);

  // RD State
  const [rdMonthly, setRdMonthly] = useState(10000);
  const [rdRate, setRdRate] = useState(7.0);
  const [rdYears, setRdYears] = useState(5);

  // Inflation State
  const [infCost, setInfCost] = useState(1000000);
  const [infRate, setInfRate] = useState(6);
  const [infYears, setInfYears] = useState(15);

  // EMI & Prepayment State
  const [loanAmt, setLoanAmt] = useState(3500000);
  const [loanRate, setLoanRate] = useState(8.65);
  const [loanYears, setLoanYears] = useState(20);
  const [extraMonthly, setExtraMonthly] = useState(5000);
  const [annualLump, setAnnualLump] = useState(50000);

  // Deterministic Calculations
  const sipResult = useMemo(
    () =>
      calculateSIP({
        monthlyInvestment: sipMonthly,
        years: sipYears,
        annualReturnRate: sipRate,
        stepUpPercent: sipStepUp,
      }),
    [sipMonthly, sipYears, sipRate, sipStepUp]
  );

  const sipScenarios = useMemo(() => {
    const rates = [
      { label: "Conservative (Debt-Heavy)", rate: 8 },
      { label: "Moderate (Balanced)", rate: 11 },
      { label: "Your Assumed Rate", rate: sipRate },
      { label: "Illustrative Equity Growth", rate: 14 },
    ];
    return rates.map((s) => {
      const calc = calculateSIP({
        monthlyInvestment: sipMonthly,
        years: sipYears,
        annualReturnRate: s.rate,
        stepUpPercent: sipStepUp,
      });
      return { ...s, ...calc };
    });
  }, [sipMonthly, sipYears, sipRate, sipStepUp]);

  const lumpResult = useMemo(
    () => calculateLumpsum({ principal: lumpPrincipal, years: lumpYears, annualReturnRate: lumpRate }),
    [lumpPrincipal, lumpYears, lumpRate]
  );

  const fdResult = useMemo(
    () =>
      calculateFD({
        principal: fdPrincipal,
        annualRate: fdRate,
        years: fdYears,
        compoundingPerYear: fdCompounding,
      }),
    [fdPrincipal, fdRate, fdYears, fdCompounding]
  );

  const rdResult = useMemo(
    () => calculateRD({ monthlyDeposit: rdMonthly, annualRate: rdRate, years: rdYears }),
    [rdMonthly, rdRate, rdYears]
  );

  const infResult = useMemo(
    () => calculateInflation({ currentCost: infCost, annualInflationRate: infRate, years: infYears }),
    [infCost, infRate, infYears]
  );

  const emiResult = useMemo(
    () => calculateEMI({ loanAmount: loanAmt, annualRate: loanRate, tenureYears: loanYears }),
    [loanAmt, loanRate, loanYears]
  );

  const prepayResult = useMemo(
    () =>
      calculateLoanPrepayment({
        loanAmount: loanAmt,
        annualRate: loanRate,
        tenureYears: loanYears,
        extraMonthlyPayment: extraMonthly,
        annualLumpsumPrepayment: annualLump,
      }),
    [loanAmt, loanRate, loanYears, extraMonthly, annualLump]
  );

  return (
    <AppShell>
      <div className="ww-page-header">
        <div>
          <h1 className="ww-page-title">Investment &amp; Loan Simulator</h1>
          <p className="ww-page-subtitle">
            Explore compounding, fixed-income yields, inflation erosion, EMI amortization, and
            prepayment savings with deterministic math.
          </p>
        </div>
        <span className="ww-badge ww-badge-teal">
          <Sparkles size={13} />
          100% Deterministic Engine
        </span>
      </div>

      {/* Calculator Selector Tabs */}
      <div className={styles.tabStrip} role="tablist">
        {CALC_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`${styles.tab} ${tab === t.id ? styles.tabActive : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ================= SIP CALCULATOR ================= */}
      {tab === "sip" && (
        <>
          <div className={styles.simGrid}>
            <div className="ww-card">
              <h2 style={{ fontSize: "1.08rem", marginBottom: 18 }}>SIP Parameters</h2>
              <SliderControl
                label="Monthly Investment (SIP)"
                value={sipMonthly}
                min={500}
                max={200000}
                step={500}
                prefix="₹"
                onChange={setSipMonthly}
              />
              <SliderControl
                label="Investment Duration"
                value={sipYears}
                min={1}
                max={35}
                step={1}
                suffix=" yrs"
                onChange={setSipYears}
              />
              <SliderControl
                label="Expected Annual Return (Illustrative)"
                value={sipRate}
                min={4}
                max={20}
                step={0.5}
                suffix="%"
                onChange={setSipRate}
              />
              <SliderControl
                label="Annual Step-Up % (Optional)"
                value={sipStepUp}
                min={0}
                max={25}
                step={1}
                suffix="%"
                onChange={setSipStepUp}
              />

              <div className={styles.assumptionsBox}>
                <h4>Calculation Assumptions</h4>
                <ul>
                  {sipResult.assumptions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="ww-card">
              <div className={styles.resultHeroGrid}>
                <div className={styles.resultCard}>
                  <div className={styles.resultLabel}>Total Invested</div>
                  <div className={`${styles.resultValue} tabular-nums`}>
                    {formatINR(sipResult.totalInvested)}
                  </div>
                </div>
                <div className={styles.resultCard}>
                  <div className={styles.resultLabel}>Est. Wealth Generated</div>
                  <div className={`${styles.resultValue} tabular-nums`} style={{ color: "#059669" }}>
                    {formatINR(sipResult.estimatedWealthGained)}
                  </div>
                </div>
                <div className={`${styles.resultCard} ${styles.resultCardHighlight}`}>
                  <div className={styles.resultLabel}>Est. Future Value</div>
                  <div className={`${styles.resultValue} tabular-nums`}>
                    {formatINR(sipResult.estimatedFutureValue)}
                  </div>
                </div>
              </div>

              <div className={styles.chartBox}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sipResult.yearlyBreakdown}>
                    <defs>
                      <linearGradient id="sipValGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00BAF2" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#00BAF2" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} />
                    <XAxis dataKey="year" tick={CHART_AXIS_TICK} tickFormatter={(y) => `Yr ${y}`} />
                    <YAxis width={82} tick={CHART_AXIS_TICK} tickFormatter={(v) => formatCompactINR(Number(v))} />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      labelFormatter={(y) => `Year ${y}`}
                      formatter={(v) => formatINR(Number(v))}
                    />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="futureValue"
                      name="Projected Value"
                      stroke="#00BAF2"
                      strokeWidth={2.5}
                      fill="url(#sipValGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="invested"
                      name="Total Invested"
                      stroke="#002970"
                      strokeWidth={2}
                      fill="transparent"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="ww-disclaimer">
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{sipResult.disclaimer}</span>
              </div>
            </div>
          </div>

          {/* Scenario Comparison Table */}
          <div className={`ww-card ${styles.scenarioSection}`}>
            <h3 style={{ fontSize: "1.05rem", marginBottom: 4 }}>
              Multi-Scenario Return Comparison ({formatINR(sipMonthly)}/mo for {sipYears} yrs
              {sipStepUp > 0 ? `, +${sipStepUp}% step-up/yr` : ""})
            </h3>
            <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: 16 }}>
              Compare how different assumed annualized return rates impact long-term compounding.
            </p>
            <div className="ww-table-wrap">
              <table className="ww-table">
                <thead>
                  <tr>
                    <th>Scenario</th>
                    <th>Assumed Rate</th>
                    <th>Total Invested</th>
                    <th>Est. Wealth Gained</th>
                    <th style={{ textAlign: "right" }}>Est. Future Value</th>
                  </tr>
                </thead>
                <tbody>
                  {sipScenarios.map((sc) => (
                    <tr key={sc.label}>
                      <td style={{ fontWeight: 600 }}>{sc.label}</td>
                      <td>
                        <span className="ww-badge ww-badge-teal tabular-nums">{sc.rate}% p.a.</span>
                      </td>
                      <td className="tabular-nums">{formatINR(sc.totalInvested)}</td>
                      <td className="tabular-nums" style={{ color: "#059669" }}>
                        {formatINR(sc.estimatedWealthGained)}
                      </td>
                      <td className="tabular-nums" style={{ textAlign: "right", fontWeight: 700 }}>
                        {formatINR(sc.estimatedFutureValue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ================= LUMPSUM CALCULATOR ================= */}
      {tab === "lumpsum" && (
        <div className={styles.simGrid}>
          <div className="ww-card">
            <h2 style={{ fontSize: "1.08rem", marginBottom: 18 }}>Lumpsum Parameters</h2>
            <SliderControl label="One-Time Investment" value={lumpPrincipal} min={10000} max={10000000} step={10000} prefix="₹" onChange={setLumpPrincipal} />
            <SliderControl label="Duration" value={lumpYears} min={1} max={35} step={1} suffix=" yrs" onChange={setLumpYears} />
            <SliderControl label="Assumed Annual Return" value={lumpRate} min={4} max={20} step={0.5} suffix="%" onChange={setLumpRate} />
            <div className={styles.assumptionsBox}>
              <h4>Assumptions</h4>
              <ul>{lumpResult.assumptions.map((a, i) => <li key={i}>{a}</li>)}</ul>
            </div>
          </div>
          <div className="ww-card">
            <div className={styles.resultHeroGrid}>
              <div className={styles.resultCard}>
                <div className={styles.resultLabel}>Principal Invested</div>
                <div className={`${styles.resultValue} tabular-nums`}>{formatINR(lumpResult.totalInvested)}</div>
              </div>
              <div className={styles.resultCard}>
                <div className={styles.resultLabel}>Est. Wealth Gain</div>
                <div className={`${styles.resultValue} tabular-nums`} style={{ color: "#059669" }}>{formatINR(lumpResult.estimatedWealthGained)}</div>
              </div>
              <div className={`${styles.resultCard} ${styles.resultCardHighlight}`}>
                <div className={styles.resultLabel}>Est. Future Value</div>
                <div className={`${styles.resultValue} tabular-nums`}>{formatINR(lumpResult.estimatedFutureValue)}</div>
              </div>
            </div>
            <div className={styles.chartBox}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={lumpResult.yearlyBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} />
                  <XAxis dataKey="year" tick={CHART_AXIS_TICK} tickFormatter={(y) => `Yr ${y}`} />
                  <YAxis width={82} tick={CHART_AXIS_TICK} tickFormatter={(v) => formatCompactINR(Number(v))} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelFormatter={(y) => `Year ${y}`} formatter={(v) => formatINR(Number(v))} />
                  <Legend />
                  <Area type="monotone" dataKey="futureValue" name="Future Value" stroke="#00BAF2" fill="rgba(0,186,242,0.18)" strokeWidth={2.4} />
                  <Area type="monotone" dataKey="invested" name="Principal" stroke="#002970" fill="transparent" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="ww-disclaimer">
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{lumpResult.disclaimer}</span>
            </div>
          </div>
        </div>
      )}

      {/* ================= FD CALCULATOR ================= */}
      {tab === "fd" && (
        <div className={styles.simGrid}>
          <div className="ww-card">
            <h2 style={{ fontSize: "1.08rem", marginBottom: 18 }}>Fixed Deposit (FD) Parameters</h2>
            <SliderControl label="Deposit Principal" value={fdPrincipal} min={10000} max={10000000} step={10000} prefix="₹" onChange={setFdPrincipal} />
            <SliderControl label="Annual Interest Rate" value={fdRate} min={3} max={12} step={0.25} suffix="%" onChange={setFdRate} />
            <SliderControl label="Tenure" value={fdYears} min={1} max={20} step={1} suffix=" yrs" onChange={setFdYears} />
            <div className="ww-field" style={{ marginBottom: 12 }}>
              <label className="ww-label">Compounding Frequency</label>
              <select
                className="ww-select"
                value={fdCompounding}
                onChange={(e) => setFdCompounding(Number(e.target.value))}
              >
                <option value={4}>Quarterly (Standard Indian Bank FD)</option>
                <option value={12}>Monthly</option>
                <option value={2}>Half-Yearly</option>
                <option value={1}>Annually</option>
              </select>
            </div>
            <div className={styles.assumptionsBox}>
              <h4>Assumptions</h4>
              <ul>{fdResult.assumptions.map((a, i) => <li key={i}>{a}</li>)}</ul>
            </div>
          </div>
          <div className="ww-card">
            <div className={styles.resultHeroGrid}>
              <div className={styles.resultCard}>
                <div className={styles.resultLabel}>Total Interest Earned</div>
                <div className={`${styles.resultValue} tabular-nums`} style={{ color: "#059669" }}>{formatINR(fdResult.totalInterest)}</div>
              </div>
              <div className={styles.resultCard}>
                <div className={styles.resultLabel}>Effective Annual Yield</div>
                <div className={`${styles.resultValue} tabular-nums`}>{fdResult.effectiveAnnualYield}%</div>
              </div>
              <div className={`${styles.resultCard} ${styles.resultCardHighlight}`}>
                <div className={styles.resultLabel}>Maturity Value</div>
                <div className={`${styles.resultValue} tabular-nums`}>{formatINR(fdResult.maturityValue)}</div>
              </div>
            </div>
            <div className={styles.chartBox}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={fdResult.yearlyBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} />
                  <XAxis dataKey="year" tick={CHART_AXIS_TICK} tickFormatter={(y) => `Yr ${y}`} />
                  <YAxis width={82} tick={CHART_AXIS_TICK} tickFormatter={(v) => formatCompactINR(Number(v))} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelFormatter={(y) => `Year ${y}`} formatter={(v) => formatINR(Number(v))} />
                  <Legend />
                  <Bar dataKey="principal" name="Principal" stackId="fd" fill="#002970" />
                  <Bar dataKey="interestEarned" name="Interest Earned" stackId="fd" fill="#00BAF2" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="ww-disclaimer">
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{fdResult.disclaimer}</span>
            </div>
          </div>
        </div>
      )}

      {/* ================= RD CALCULATOR ================= */}
      {tab === "rd" && (
        <div className={styles.simGrid}>
          <div className="ww-card">
            <h2 style={{ fontSize: "1.08rem", marginBottom: 18 }}>Recurring Deposit (RD) Parameters</h2>
            <SliderControl label="Monthly Deposit" value={rdMonthly} min={500} max={200000} step={500} prefix="₹" onChange={setRdMonthly} />
            <SliderControl label="Annual Interest Rate" value={rdRate} min={3} max={12} step={0.25} suffix="%" onChange={setRdRate} />
            <SliderControl label="Tenure" value={rdYears} min={1} max={15} step={1} suffix=" yrs" onChange={setRdYears} />
            <div className={styles.assumptionsBox}>
              <h4>Assumptions</h4>
              <ul>{rdResult.assumptions.map((a, i) => <li key={i}>{a}</li>)}</ul>
            </div>
          </div>
          <div className="ww-card">
            <div className={styles.resultHeroGrid}>
              <div className={styles.resultCard}>
                <div className={styles.resultLabel}>Total Deposited</div>
                <div className={`${styles.resultValue} tabular-nums`}>{formatINR(rdResult.totalDeposited)}</div>
              </div>
              <div className={styles.resultCard}>
                <div className={styles.resultLabel}>Total Interest</div>
                <div className={`${styles.resultValue} tabular-nums`} style={{ color: "#059669" }}>{formatINR(rdResult.totalInterest)}</div>
              </div>
              <div className={`${styles.resultCard} ${styles.resultCardHighlight}`}>
                <div className={styles.resultLabel}>Maturity Value</div>
                <div className={`${styles.resultValue} tabular-nums`}>{formatINR(rdResult.maturityValue)}</div>
              </div>
            </div>
            <div className={styles.chartBox}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rdResult.yearlyBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} />
                  <XAxis dataKey="year" tick={CHART_AXIS_TICK} tickFormatter={(y) => `Yr ${y}`} />
                  <YAxis width={82} tick={CHART_AXIS_TICK} tickFormatter={(v) => formatCompactINR(Number(v))} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelFormatter={(y) => `Year ${y}`} formatter={(v) => formatINR(Number(v))} />
                  <Legend />
                  <Bar dataKey="invested" name="Deposited" stackId="rd" fill="#002970" />
                  <Bar dataKey="wealthGained" name="Interest" stackId="rd" fill="#00BAF2" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="ww-disclaimer">
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{rdResult.disclaimer}</span>
            </div>
          </div>
        </div>
      )}

      {/* ================= INFLATION CALCULATOR ================= */}
      {tab === "inflation" && (
        <div className={styles.simGrid}>
          <div className="ww-card">
            <h2 style={{ fontSize: "1.08rem", marginBottom: 18 }}>Inflation Impact Parameters</h2>
            <SliderControl label="Today's Goal / Expense Cost" value={infCost} min={10000} max={20000000} step={10000} prefix="₹" onChange={setInfCost} />
            <SliderControl label="Expected Annual Inflation" value={infRate} min={2} max={14} step={0.5} suffix="%" onChange={setInfRate} />
            <SliderControl label="Time Horizon" value={infYears} min={1} max={40} step={1} suffix=" yrs" onChange={setInfYears} />
            <div className={styles.assumptionsBox}>
              <h4>Assumptions</h4>
              <ul>{infResult.assumptions.map((a, i) => <li key={i}>{a}</li>)}</ul>
            </div>
          </div>
          <div className="ww-card">
            <div className={styles.resultHeroGrid}>
              <div className={styles.resultCard}>
                <div className={styles.resultLabel}>Today&apos;s Cost</div>
                <div className={`${styles.resultValue} tabular-nums`}>{formatINR(infResult.currentCost)}</div>
              </div>
              <div className={`${styles.resultCard} ${styles.resultCardHighlight}`}>
                <div className={styles.resultLabel}>Future Cost in {infYears} Yrs</div>
                <div className={`${styles.resultValue} tabular-nums`} style={{ color: "#FFFFFF" }}>{formatINR(infResult.futureCost)}</div>
              </div>
              <div className={styles.resultCard}>
                <div className={styles.resultLabel}>Purchasing Power of Idle Cash</div>
                <div className={`${styles.resultValue} tabular-nums`} style={{ color: "#E11D48" }}>
                  {formatINR(infResult.purchasingPowerOfTodayAmount)}
                </div>
              </div>
            </div>
            <div className={styles.chartBox}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={infResult.yearlyBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} />
                  <XAxis dataKey="year" tick={CHART_AXIS_TICK} tickFormatter={(y) => `Yr ${y}`} />
                  <YAxis width={82} tick={CHART_AXIS_TICK} tickFormatter={(v) => formatCompactINR(Number(v))} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelFormatter={(y) => `Year ${y}`} formatter={(v) => formatINR(Number(v))} />
                  <Legend />
                  <Line type="monotone" dataKey="futureCost" name="Inflation-Adjusted Cost" stroke="#D97706" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="todayEquivalentPower" name="Idle Cash Buying Power" stroke="#E11D48" strokeWidth={2.2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="ww-disclaimer">
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{infResult.disclaimer}</span>
            </div>
          </div>
        </div>
      )}

      {/* ================= LOAN EMI CALCULATOR ================= */}
      {tab === "emi" && (
        <div className={styles.simGrid}>
          <div className="ww-card">
            <h2 style={{ fontSize: "1.08rem", marginBottom: 18 }}>Loan EMI Parameters</h2>
            <SliderControl label="Loan Amount" value={loanAmt} min={50000} max={25000000} step={50000} prefix="₹" onChange={setLoanAmt} />
            <SliderControl label="Annual Interest Rate" value={loanRate} min={5} max={20} step={0.15} suffix="%" onChange={setLoanRate} />
            <SliderControl label="Loan Tenure" value={loanYears} min={1} max={30} step={1} suffix=" yrs" onChange={setLoanYears} />
            <div className={styles.assumptionsBox}>
              <h4>Assumptions</h4>
              <ul>{emiResult.assumptions.map((a, i) => <li key={i}>{a}</li>)}</ul>
            </div>
          </div>
          <div className="ww-card">
            <div className={styles.resultHeroGrid}>
              <div className={`${styles.resultCard} ${styles.resultCardHighlight}`}>
                <div className={styles.resultLabel}>Monthly EMI</div>
                <div className={`${styles.resultValue} tabular-nums`}>{formatINR(emiResult.monthlyEmi)}</div>
              </div>
              <div className={styles.resultCard}>
                <div className={styles.resultLabel}>Total Interest Payable</div>
                <div className={`${styles.resultValue} tabular-nums`} style={{ color: "#E11D48" }}>{formatINR(emiResult.totalInterest)}</div>
              </div>
              <div className={styles.resultCard}>
                <div className={styles.resultLabel}>Total Amount Payable</div>
                <div className={`${styles.resultValue} tabular-nums`}>{formatINR(emiResult.totalPayment)}</div>
              </div>
            </div>
            <div className={styles.chartBox}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={emiResult.yearlySchedule}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} />
                  <XAxis dataKey="year" tick={CHART_AXIS_TICK} tickFormatter={(y) => `Yr ${y}`} />
                  <YAxis width={82} tick={CHART_AXIS_TICK} tickFormatter={(v) => formatCompactINR(Number(v))} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelFormatter={(y) => `Year ${y}`} formatter={(v) => formatINR(Number(v))} />
                  <Legend />
                  <Bar dataKey="principalPaid" name="Principal Paid" stackId="emi" fill="#00BAF2" />
                  <Bar dataKey="interestPaid" name="Interest Paid" stackId="emi" fill="#002970" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="ww-disclaimer">
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{emiResult.disclaimer}</span>
            </div>
          </div>
        </div>
      )}

      {/* ================= LOAN PREPAYMENT CALCULATOR ================= */}
      {tab === "prepayment" && (
        <div className={styles.simGrid}>
          <div className="ww-card">
            <h2 style={{ fontSize: "1.08rem", marginBottom: 18 }}>Loan Prepayment Strategy</h2>
            <SliderControl label="Loan Amount" value={loanAmt} min={100000} max={25000000} step={50000} prefix="₹" onChange={setLoanAmt} />
            <SliderControl label="Interest Rate" value={loanRate} min={5} max={20} step={0.15} suffix="%" onChange={setLoanRate} />
            <SliderControl label="Original Tenure" value={loanYears} min={2} max={30} step={1} suffix=" yrs" onChange={setLoanYears} />
            <SliderControl label="Extra Monthly Principal Payment" value={extraMonthly} min={0} max={100000} step={1000} prefix="₹" onChange={setExtraMonthly} />
            <SliderControl label="Annual Lumpsum Prepayment" value={annualLump} min={0} max={1000000} step={10000} prefix="₹" onChange={setAnnualLump} />
            <div className={styles.assumptionsBox}>
              <h4>Assumptions</h4>
              <ul>{prepayResult.assumptions.map((a, i) => <li key={i}>{a}</li>)}</ul>
            </div>
          </div>
          <div className="ww-card">
            <div className={styles.resultHeroGrid}>
              <div className={`${styles.resultCard} ${styles.resultCardHighlight}`}>
                <div className={styles.resultLabel}>Total Interest Saved</div>
                <div className={`${styles.resultValue} tabular-nums`} style={{ color: "#34D399" }}>
                  {formatINR(prepayResult.interestSaved)}
                </div>
              </div>
              <div className={styles.resultCard}>
                <div className={styles.resultLabel}>Tenure Reduced By</div>
                <div className={`${styles.resultValue} tabular-nums`} style={{ color: "#059669" }}>
                  {Math.floor(prepayResult.monthsSaved / 12)}y {prepayResult.monthsSaved % 12}m
                </div>
              </div>
              <div className={styles.resultCard}>
                <div className={styles.resultLabel}>Base Monthly EMI</div>
                <div className={`${styles.resultValue} tabular-nums`}>{formatINR(prepayResult.baseMonthlyEmi)}</div>
              </div>
            </div>
            <div className={styles.chartBox}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={prepayResult.yearlyComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} />
                  <XAxis dataKey="year" tick={CHART_AXIS_TICK} tickFormatter={(y) => `Yr ${y}`} />
                  <YAxis width={82} tick={CHART_AXIS_TICK} tickFormatter={(v) => formatCompactINR(Number(v))} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelFormatter={(y) => `Year ${y}`} formatter={(v) => formatINR(Number(v))} />
                  <Legend />
                  <Area type="monotone" dataKey="originalBalance" name="Original Balance" stroke="#E11D48" fill="rgba(225,29,72,0.12)" strokeWidth={2.2} />
                  <Area type="monotone" dataKey="prepaidBalance" name="With Prepayment" stroke="#00BAF2" fill="rgba(0,186,242,0.2)" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="ww-disclaimer">
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{prepayResult.disclaimer}</span>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
