"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  Brain,
  Footprints,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { CHART_AXIS_TICK, CHART_GRID_STROKE, CHART_TOOLTIP_STYLE } from "@/components/charts/ChartTheme";
import { TrustPlan, TrustRung } from "@/types";
import { formatCompactINR, formatINR } from "@/utils/format";
import styles from "./Trust.module.css";

const SAMPLE_WORRIES = [
  "Paisa doob gaya to kya hoga?",
  "Company bhaag gayi to mera paisa kahan jayega?",
  "Emergency me paisa lock to nahi ho jayega?",
  "Mujhe samajh nahi aata kaun sa fund lu",
  "Papa bolte hain share market jua hai",
];

export default function TrustLadderPage() {
  const { showToast } = useToast();
  const [plan, setPlan] = useState<TrustPlan | null>(null);
  const [loadingSaved, setLoadingSaved] = useState(true);
  const [building, setBuilding] = useState(false);

  const [fearText, setFearText] = useState("");
  const [amount, setAmount] = useState(50000);
  const [sleepPct, setSleepPct] = useState(5);

  const [pendingRung, setPendingRung] = useState<TrustRung | null>(null);
  const [executing, setExecuting] = useState(false);
  const [showAssumptions, setShowAssumptions] = useState(false);

  const sleepWellInr = Math.round((amount * sleepPct) / 100);

  const applyPlan = useCallback((next: TrustPlan) => {
    setPlan(next);
    setFearText(next.inputs.fearText);
    setAmount(next.inputs.amount);
    setSleepPct(
      next.inputs.amount > 0
        ? Math.min(20, Math.round((next.inputs.sleepWellInr / next.inputs.amount) * 100))
        : 5
    );
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/trust", { cache: "no-store" });
        const data = await res.json();
        if (res.ok && data.plan) applyPlan(data.plan as TrustPlan);
      } catch {
        // No saved plan is a normal first-visit state.
      } finally {
        setLoadingSaved(false);
      }
    })();
  }, [applyPlan]);

  async function handleBuild() {
    setBuilding(true);
    try {
      const res = await fetch("/api/trust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fearText, amount, sleepWellInr }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not build your plan");
      applyPlan(data.plan as TrustPlan);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not build your plan", "error");
    } finally {
      setBuilding(false);
    }
  }

  async function handleApprove() {
    if (!pendingRung?.action) return;
    setExecuting(true);
    try {
      const res = await fetch("/api/mcp/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pendingRung.action),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Step could not be completed");
      showToast(data.message || "Step completed in the Paytm sandbox.", "success");
      setPendingRung(null);
      const refreshed = await fetch("/api/trust", { cache: "no-store" });
      const refreshedData = await refreshed.json();
      if (refreshed.ok && refreshedData.plan) applyPlan(refreshedData.plan as TrustPlan);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Step could not be completed", "error");
    } finally {
      setExecuting(false);
    }
  }

  const lossChart = plan
    ? plan.equityOnlyRisk.map((row, i) => ({
        years: row.years,
        allEquity: row.lossChancePct,
        comfortMix: plan.mixRisk[i]?.lossChancePct ?? 0,
      }))
    : [];

  return (
    <AppShell>
      <section className={styles.hero}>
        <span className={styles.heroTag}>
          <ShieldCheck size={13} />
          TRUST ENGINE · IN-HOUSE MODELS · PAYTM {plan?.gatewayMode === "live" ? "LIVE" : "SANDBOX"}
        </span>
        <h1 className={styles.heroTitle}>Trust Ladder: from &ldquo;paisa doob jayega&rdquo; to a first step</h1>
        <p className={styles.heroSub}>
          Tell us what worries you about mutual funds. We will show the real size of that risk for
          your own amount, including how often it ends in a loss, and suggest only one small,
          reversible step at a time.
        </p>
      </section>

      <div className="ww-card" style={{ marginBottom: 20 }}>
        <div className="ww-field">
          <label className="ww-label" htmlFor="fearText">
            What worries you? Write it your way (English, Hinglish or Hindi)
          </label>
          <textarea
            id="fearText"
            className="ww-textarea"
            rows={2}
            maxLength={600}
            value={fearText}
            placeholder="e.g. Mera paisa doob gaya to kya hoga?"
            onChange={(e) => setFearText(e.target.value)}
          />
        </div>
        <div className={styles.chips}>
          {SAMPLE_WORRIES.map((w) => (
            <button key={w} type="button" className={styles.chip} onClick={() => setFearText(w)}>
              {w}
            </button>
          ))}
        </div>

        <div className={styles.inputGrid}>
          <div className="ww-field">
            <label className="ww-label" htmlFor="amount">
              Money you are thinking of moving out of FD / savings (₹)
            </label>
            <input
              id="amount"
              type="number"
              className="ww-input tabular-nums"
              min={5000}
              max={5000000}
              step={1000}
              value={amount}
              onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
            />
          </div>
          <div className="ww-field">
            <label className="ww-label" htmlFor="sleep">
              Biggest temporary fall you could watch without panicking:{" "}
              <strong className="tabular-nums">{formatINR(sleepWellInr)}</strong> ({sleepPct}%)
            </label>
            <input
              id="sleep"
              type="range"
              min={0}
              max={20}
              step={1}
              value={sleepPct}
              className={styles.range}
              onChange={(e) => setSleepPct(Number(e.target.value))}
            />
          </div>
        </div>

        <button
          type="button"
          className="ww-btn ww-btn-primary"
          onClick={handleBuild}
          disabled={building || amount < 5000}
        >
          {building ? <Loader2 size={16} className="ww-spin" /> : <Sparkles size={16} />}
          <span>{building ? "Simulating 2,000 futures..." : plan ? "Update my plan" : "Show me the real risk"}</span>
        </button>
      </div>

      {loadingSaved && !plan && <div className="ww-skeleton" style={{ height: 160 }} />}

      {!loadingSaved && !plan && (
        <div className="ww-card ww-empty">
          <p>Nothing here yet. Tell us your worry above and we will build your ladder.</p>
        </div>
      )}

      {plan && (
        <>
          <div className={styles.twoCol}>
            <div className="ww-card">
              <h2 className={styles.cardTitle}>
                <Brain size={17} /> What we are hearing
              </h2>
              {plan.fear.lowSignal && (
                <p className={styles.note}>
                  We could not read a specific worry from your words, so we started with the most
                  common one. Add a little more detail for a better read.
                </p>
              )}
              <div className={styles.fearBars}>
                {plan.fear.ranked.map((f, i) => (
                  <div key={f.fear} className={styles.fearRow}>
                    <div className={styles.fearLabel}>
                      <span style={{ fontWeight: i === 0 ? 700 : 500 }}>{f.label}</span>
                      <span className="tabular-nums">{Math.round(f.probability * 100)}%</span>
                    </div>
                    <div className="ww-progress-track">
                      <div
                        className="ww-progress-fill"
                        style={{ width: `${Math.round(f.probability * 100)}%`, opacity: i === 0 ? 1 : 0.45 }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <p className={styles.modelNote}>Model: {plan.fear.model}. Runs on our server, no external AI call.</p>
            </div>

            <div className="ww-card">
              <h2 className={styles.cardTitle}>
                <ShieldCheck size={17} /> Straight answers to that worry
              </h2>
              {plan.reassurances.slice(0, 2).map((r) => (
                <div key={r.fear} className={styles.reassure}>
                  <div className={styles.reassureTitle}>{r.title}</div>
                  <p>{r.body}</p>
                  <div className={styles.source}>Source: {r.source}</div>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.twoCol}>
            <div className="ww-card">
              <h2 className={styles.cardTitle}>How often does it end in a loss?</h2>
              <p className={styles.note}>
                Share of 2,000 simulated futures where {formatINR(plan.inputs.amount)} is worth less
                than you put in. Lower is better.
              </p>
              <div className={styles.chartBox}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={lossChart} barGap={4}>
                    <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} vertical={false} />
                    <XAxis dataKey="years" tick={CHART_AXIS_TICK} tickFormatter={(y) => `${y} yr`} />
                    <YAxis width={44} tick={CHART_AXIS_TICK} tickFormatter={(v) => `${v}%`} />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      labelFormatter={(y) => `After ${y} year${Number(y) === 1 ? "" : "s"}`}
                      formatter={(v) => `${v}%`}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="allEquity" name="All in equity" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                    <Bar
                      dataKey="comfortMix"
                      name={`Your comfort mix (${plan.sleepWell.equityPct}% equity)`}
                      fill="#00BAF2"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="ww-card">
              <h2 className={styles.cardTitle}>Your comfort limit sets the mix</h2>
              <p className={styles.note}>
                Bad-case (1 in 20) temporary fall in the first year, by equity share. We pick the
                highest share that stays under your limit of {formatINR(plan.inputs.sleepWellInr)}:{" "}
                <strong>
                  {plan.sleepWell.equityPct}% index fund, {plan.sleepWell.debtPct}% debt fund
                </strong>
                .
              </p>
              <div className={styles.chartBox}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={plan.sleepWell.curve}>
                    <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} />
                    <XAxis dataKey="equityPct" tick={CHART_AXIS_TICK} tickFormatter={(v) => `${v}%`} />
                    <YAxis width={70} tick={CHART_AXIS_TICK} tickFormatter={(v) => formatCompactINR(Number(v))} />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      labelFormatter={(v) => `${v}% in equity`}
                      formatter={(v) => [formatINR(Number(v)), "Bad-case fall"]}
                    />
                    <ReferenceLine
                      y={plan.inputs.sleepWellInr}
                      stroke="#E11D48"
                      strokeDasharray="5 4"
                      label={{ value: "Your limit", position: "insideTopLeft", fill: "#E11D48", fontSize: 11 }}
                    />
                    <Line type="monotone" dataKey="badCaseDipInr" stroke="#002970" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="ww-card" style={{ marginBottom: 20 }}>
            <h2 className={styles.cardTitle}>
              What {formatINR(plan.inputs.amount)} could become at your comfort mix
            </h2>
            <div className="ww-table-wrap">
              <table className="ww-table">
                <thead>
                  <tr>
                    <th>After</th>
                    <th style={{ textAlign: "right" }}>Bad case (1 in 20)</th>
                    <th style={{ textAlign: "right" }}>Typical</th>
                    <th style={{ textAlign: "right" }}>Good case (1 in 20)</th>
                    <th style={{ textAlign: "right" }}>Bank FD at 7%</th>
                    <th style={{ textAlign: "right" }}>Beats FD</th>
                  </tr>
                </thead>
                <tbody>
                  {plan.mixRisk.map((row) => (
                    <tr key={row.years}>
                      <td>{row.years} yr</td>
                      <td className="tabular-nums" style={{ textAlign: "right" }}>{formatINR(row.badCase)}</td>
                      <td className="tabular-nums" style={{ textAlign: "right", fontWeight: 700 }}>{formatINR(row.typical)}</td>
                      <td className="tabular-nums" style={{ textAlign: "right" }}>{formatINR(row.goodCase)}</td>
                      <td className="tabular-nums" style={{ textAlign: "right" }}>{formatINR(row.fdValue)}</td>
                      <td className="tabular-nums" style={{ textAlign: "right" }}>{row.beatFdChancePct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <h2 className={styles.ladderHeading}>
            <Footprints size={18} /> Your ladder: one small step at a time
          </h2>
          <div className={styles.ladder}>
            {plan.ladder.map((rung) => (
              <article
                key={rung.rung}
                className={`${styles.rung} ${rung.status === "current" ? styles.rungCurrent : ""} ${
                  rung.status === "locked" ? styles.rungLocked : ""
                }`}
              >
                <div className={styles.rungHead}>
                  <div className={styles.rungNum}>
                    {rung.status === "done" ? <CheckCircle2 size={18} /> : rung.status === "locked" ? <Lock size={15} /> : rung.rung}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className={styles.rungTitle}>
                      Step {rung.rung}: {rung.title}
                    </div>
                    <div className={styles.rungMeta}>
                      {rung.instrument}
                      {rung.cadence !== "none" && (
                        <>
                          {" · "}
                          <span className="tabular-nums">
                            {formatINR(rung.amountInr)}
                            {rung.cadence === "monthly" ? "/month" : ""}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <span
                    className={`ww-badge ${
                      rung.status === "done" ? "ww-badge-success" : rung.status === "current" ? "ww-badge-info" : "ww-badge-muted"
                    }`}
                  >
                    {rung.status === "done" ? "Done" : rung.status === "current" ? "Your next step" : "Locked"}
                  </span>
                </div>

                <p className={styles.rungText}>{rung.why}</p>
                <p className={styles.rungText}>
                  <strong>The numbers:</strong> {rung.proof}
                </p>
                <p className={styles.rungText}>
                  <strong>How you get out:</strong> {rung.exitRule}
                </p>

                {rung.action && rung.status === "current" && (
                  <div className={styles.rungAction}>
                    <div className={styles.safety}>
                      {rung.action.safetyChecks.map((c, i) => (
                        <div key={i} className={styles.safetyItem}>
                          <ShieldCheck size={13} />
                          <span>{c}</span>
                        </div>
                      ))}
                    </div>
                    <button type="button" className="ww-btn ww-btn-primary ww-btn-sm" onClick={() => setPendingRung(rung)}>
                      <CheckCircle2 size={15} />
                      <span>Review &amp; approve</span>
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>

          <div className="ww-card" style={{ marginBottom: 16 }}>
            <button type="button" className="ww-btn ww-btn-ghost ww-btn-sm" onClick={() => setShowAssumptions((v) => !v)}>
              {showAssumptions ? "Hide" : "Show"} how these numbers are made
            </button>
            {showAssumptions && (
              <ul className={styles.assumptions}>
                {plan.assumptions.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="ww-disclaimer">
            <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{plan.disclaimer}</span>
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(pendingRung)}
        title={pendingRung ? `Approve step ${pendingRung.rung}?` : "Approve step?"}
        description={`${pendingRung?.action?.description || ""} This runs in the Paytm sandbox: it updates your WealthWise portfolio and ledger, and no real money moves.`}
        confirmLabel="Approve this step"
        danger={false}
        loading={executing}
        onConfirm={handleApprove}
        onCancel={() => setPendingRung(null)}
      />
    </AppShell>
  );
}
