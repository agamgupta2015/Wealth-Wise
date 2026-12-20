import { db } from "@/lib/db";
import {
  FearType,
  FinancialProfileRecord,
  HorizonRisk,
  McpProposedAction,
  TrustPlan,
  TrustRung,
  TrustState,
} from "@/types";
import { formatINR } from "@/utils/format";
import { classifyFear } from "./fear-classifier";
import { getPaytmGateway, getPaytmGatewayMode } from "./paytm-gateway";
import { riskAssumptionNotes, simulatePortfolio, solveSleepWellMix } from "./risk-engine";

/**
 * Trust Engine: turns "I'm scared my money will sink" into a plan the user can verify.
 *
 *  1. Diagnose which fear is actually speaking (in-house classifier).
 *  2. Quantify the real downside for THIS user's amount (in-house Monte Carlo).
 *  3. Size market exposure from the user's own comfort limit (risk budgeting).
 *  4. Propose a ladder of small, reversible steps, each needing explicit approval.
 */
export const TRUST_TOOL_NAME = "paytm_build_trust_ladder";
export const TRUST_CONNECTOR = "Paytm Money MCP (Sandbox)";

const DRILL_RETURN = 6.8;
const EQUITY_RETURN = 12;

function roundTo(value: number, step: number): number {
  return Math.max(0, Math.round(value / step) * step);
}

function essentialMonthly(profile: FinancialProfileRecord): number {
  return profile.fixedExpenses + profile.existingEmis + profile.variableExpenses * 0.4;
}

function findHorizon(rows: HorizonRisk[], years: number): HorizonRisk {
  return rows.find((r) => r.years === years) || rows[rows.length - 1];
}

function buildReassurances(
  rankedFears: FearType[],
  amount: number,
  equityOnly: HorizonRisk[],
  comfortMixDipInr: number,
  equityPct: number
): TrustPlan["reassurances"] {
  const eq1 = findHorizon(equityOnly, 1);
  const eq7 = findHorizon(equityOnly, 7);

  const library: Record<FearType, { title: string; body: string; source: string }> = {
    loss: {
      title: "Yes, it can fall. Here is by how much, and for how long.",
      body: `We will not tell you it cannot fall. Putting all ${formatINR(amount)} in an equity index fund ended below ${formatINR(amount)} in ${eq1.lossChancePct}% of simulated futures after 1 year, but in ${eq7.lossChancePct}% after 7 years. Time is what shrinks the risk. At the ${equityPct}% equity mix sized to your comfort limit, the bad-case temporary fall in year one is about ${formatINR(comfortMixDipInr)}.`,
      source: "WealthWise Monte Carlo risk engine (stated assumptions, illustrative)",
    },
    fraud: {
      title: "The app and the fund company do not hold your money.",
      body: "Under SEBI mutual fund regulations a fund's investments are held by an independent SEBI-registered custodian, not by the fund company or the app. Your units are recorded against your PAN with the fund's registrar, so they do not depend on any one app staying in business. Check that a fund house is SEBI-registered before investing, and never pay into a personal account.",
      source: "SEBI (Mutual Funds) Regulations; AMFI investor education",
    },
    liquidity: {
      title: "Your money is not locked in.",
      body: "Open-ended mutual funds have no lock-in: you can withdraw on any working day and the money typically reaches your bank within 1 to 3 working days. Two things to know up front: tax-saver (ELSS) funds do lock money for 3 years, and some funds charge a small exit load if you leave early. Step 2 of your ladder is a withdrawal drill so you see this for yourself with a small amount.",
      source: "AMFI investor education; scheme information documents",
    },
    complexity: {
      title: "You do not need to pick stocks or track the market.",
      body: "An index fund simply holds every company in a published index, in the same proportion. There is no fund manager's bet to judge and nothing to watch daily. Your ladder uses only two building blocks: a liquid/debt fund that behaves much like an FD, and one broad index fund.",
      source: "AMFI investor education: index funds",
    },
    hearsay: {
      title: "Most painful stories share the same three mistakes.",
      body: "Losses that families remember usually came from single-stock tips or trading, putting a lump sum in on one day, or selling in panic during a fall. This ladder avoids all three: diversified funds only, money enters in stages, and the equity share is capped by the fall you told us you can live with.",
      source: "SEBI investor education: risk and diversification",
    },
  };

  return rankedFears.map((fear) => ({ fear, ...library[fear] }));
}

function rungAction(rung: number, label: string, description: string, safetyChecks: string[]): McpProposedAction {
  return {
    actionType: "start_trust_ladder_rung",
    label,
    description,
    safetyChecks,
    // Only the rung number travels to the client. Amounts are recomputed on the server at
    // execution time, so an edited request cannot change how much is moved.
    params: { rung },
  };
}

export interface TrustPlanInput {
  fearText?: string;
  amount?: number;
  sleepWellInr?: number;
}

interface ResolvedInputs {
  fearText: string;
  amount: number;
  sleepWellInr: number;
}

function resolveInputs(
  input: TrustPlanInput,
  profile: FinancialProfileRecord | null
): ResolvedInputs {
  const saved = profile?.trustState;
  const fearText = (input.fearText ?? saved?.fearText ?? "").trim().slice(0, 600);

  const suggested = profile ? roundTo(profile.currentSavings * 0.15, 1000) : 0;
  const rawAmount = Number(input.amount) || saved?.amount || suggested || 50000;
  const amount = Math.min(5000000, Math.max(5000, roundTo(rawAmount, 500)));

  const rawSleep =
    input.sleepWellInr !== undefined && Number.isFinite(Number(input.sleepWellInr))
      ? Number(input.sleepWellInr)
      : saved?.sleepWellInr ?? amount * 0.05;
  const sleepWellInr = Math.min(amount, Math.max(0, Math.round(rawSleep)));

  return { fearText, amount, sleepWellInr };
}

function composePlan(
  profile: FinancialProfileRecord | null,
  inputs: ResolvedInputs,
  completedRungs: number[]
): TrustPlan {
  const { fearText, amount, sleepWellInr } = inputs;
  const fear = classifyFear(fearText);
  const sleepWell = solveSleepWellMix({ amount, sleepWellInr });
  const mix = { equity: sleepWell.equityPct, debt: sleepWell.debtPct };
  const mixRisk = simulatePortfolio({ amount, mix });
  const equityOnlyRisk = simulatePortfolio({ amount, mix: { equity: 100 } });

  // ---- Rung 1: safety net (derived from the profile, never from a click) ----
  const essential = profile ? essentialMonthly(profile) : 0;
  const safetyTarget = Math.round(essential * 3);
  const emergencyFund = profile?.emergencyFund ?? 0;
  const safetyGap = Math.max(0, safetyTarget - emergencyFund);
  const safetyDone = Boolean(profile) && safetyGap === 0;
  const spareCash = profile
    ? Math.max(0, profile.currentSavings - (profile.fixedExpenses + profile.variableExpenses))
    : 0;
  const safetyTopUp = roundTo(Math.min(spareCash, safetyGap), 100);

  // ---- Amounts for rungs 2-4 ----
  const drillAmount = Math.min(5000, Math.max(500, roundTo(amount * 0.02, 100)));
  const starterTotal = Math.max(1000, roundTo(amount * 0.25, 100));
  const starterEquity = roundTo((starterTotal * sleepWell.equityPct) / 100, 100);
  const starterDebt = starterTotal - starterEquity;
  const remaining = Math.max(0, amount - starterTotal);
  const monthlyTotal = Math.max(500, roundTo(remaining / 6, 100));
  const monthlyEquity = roundTo((monthlyTotal * sleepWell.equityPct) / 100, 100);
  const monthlyDebt = monthlyTotal - monthlyEquity;

  const starterDip = Math.round(sleepWell.badCaseDipInr * (starterTotal / amount));
  const mix5 = findHorizon(mixRisk, 5);
  const noEquityNote =
    sleepWell.equityPct === 0
      ? ` At a comfort limit of ${formatINR(sleepWellInr)} the model cannot fit any equity, so this stays fully in a debt fund. Raise the limit when you feel ready.`
      : "";

  const done = new Set(completedRungs);
  const statusOf = (rung: number, previousDone: boolean): TrustRung["status"] =>
    done.has(rung) ? "done" : previousDone ? "current" : "locked";

  const r2Status = statusOf(2, safetyDone);
  const r3Status = statusOf(3, safetyDone && done.has(2));
  const r4Status = statusOf(4, safetyDone && done.has(2) && done.has(3));

  const approvalCheck = "Runs only after you approve, and only in the Paytm sandbox ledger today.";

  const ladder: TrustRung[] = [
    {
      rung: 1,
      title: "Safety net first",
      status: safetyDone ? "done" : "current",
      amountInr: safetyDone ? emergencyFund : safetyTopUp,
      cadence: safetyDone ? "none" : "one-time",
      instrument: "Bank savings / FD (what you already trust)",
      why: profile
        ? `Before any market money, keep 3 months of essential costs (${formatINR(safetyTarget)}) where it cannot fall. You have ${formatINR(emergencyFund)}.`
        : "Fill in your Financial Health details so we can size your safety net before suggesting any investment.",
      proof: safetyDone
        ? "Covered. A market fall can never force you to sell, because your emergencies are funded separately."
        : `Short by ${formatINR(safetyGap)}. We will not suggest market investing until this is filled.`,
      exitRule: "This money stays in the bank. Nothing changes about how you access it.",
      action:
        !safetyDone && safetyTopUp > 0
          ? rungAction(
              1,
              `Move ${formatINR(safetyTopUp)} into your emergency reserve`,
              `Earmarks ${formatINR(safetyTopUp)} of spare bank savings as emergency reserve, keeping one month of expenses untouched for bills.`,
              [
                "No market risk: the money stays in bank deposits.",
                "Bank deposits are insured by DICGC up to ₹5 lakh per depositor per bank.",
                approvalCheck,
              ]
            )
          : null,
    },
    {
      rung: 2,
      title: "Withdrawal drill",
      status: r2Status,
      amountInr: drillAmount,
      cadence: "one-time",
      instrument: "Liquid / debt fund",
      why: `Put in just ${formatINR(drillAmount)}, then take it back out. The point is not the return; it is seeing with your own eyes that the money comes back to your bank.`,
      proof: `At this size, even an unusually bad month moves it by a few rupees. Compare: a bank FD would earn about ${formatINR(Math.round((drillAmount * 0.07) / 12))} on this in a month.`,
      exitRule: "Withdraw any working day; money typically arrives in 1 to 3 working days.",
      action:
        r2Status === "current"
          ? rungAction(
              2,
              `Start the ${formatINR(drillAmount)} withdrawal drill`,
              `Places a one-time ${formatINR(drillAmount)} order in a liquid/debt fund category so you can practise investing and withdrawing with an amount that does not matter.`,
              [
                "Category-level only: no specific scheme is recommended.",
                "Smallest step on the ladder, sized so a loss is negligible.",
                approvalCheck,
              ]
            )
          : null,
    },
    {
      rung: 3,
      title: "First real step, inside your comfort limit",
      status: r3Status,
      amountInr: starterTotal,
      cadence: "one-time",
      instrument: `${sleepWell.equityPct}% index fund + ${sleepWell.debtPct}% debt fund`,
      why: `Only a quarter of your ${formatINR(amount)} goes in: ${formatINR(starterEquity)} to an index fund and ${formatINR(starterDebt)} to a debt fund.${noEquityNote}`,
      proof: `Bad-case temporary fall in year one on this step: about ${formatINR(starterDip)}, against your stated limit of ${formatINR(sleepWellInr)} for the full amount.`,
      exitRule: "No lock-in. The next step never starts on its own; you decide whether to go further.",
      action:
        r3Status === "current"
          ? rungAction(
              3,
              `Invest the first ${formatINR(starterTotal)} at your comfort mix`,
              `Places ${formatINR(starterEquity)} in an index fund category and ${formatINR(starterDebt)} in a debt fund category. The remaining ${formatINR(remaining)} stays where it is.`,
              [
                `Equity share capped at ${sleepWell.equityPct}% by your comfort limit of ${formatINR(sleepWellInr)}.`,
                "Staged entry: three quarters of your money is not yet exposed.",
                approvalCheck,
              ]
            )
          : null,
    },
    {
      rung: 4,
      title: "Monthly SIP on autopilot",
      status: r4Status,
      amountInr: monthlyTotal,
      cadence: "monthly",
      instrument: `${sleepWell.equityPct}% index fund + ${sleepWell.debtPct}% debt fund`,
      why: `The remaining ${formatINR(remaining)} enters over 6 months at ${formatINR(monthlyTotal)}/month, so you never invest it all on one bad day.`,
      proof: `At this mix, ${formatINR(amount)} ended below what was put in in ${mix5.lossChancePct}% of simulated futures after 5 years, and beat a bank FD in ${mix5.beatFdChancePct}%.`,
      exitRule: "Pause or cancel the SIP any time. Each instalment is a separate decision you can stop.",
      action:
        r4Status === "current"
          ? rungAction(
              4,
              `Start the ${formatINR(monthlyTotal)}/month SIP`,
              `Sets up ${formatINR(monthlyEquity)}/month into an index fund category and ${formatINR(monthlyDebt)}/month into a debt fund category, and records the first instalment.`,
              [
                "Instalments spread your entry across 6 months.",
                "Returns are not guaranteed; the figures shown are simulated, not promised.",
                approvalCheck,
              ]
            )
          : null,
    },
  ];

  return {
    fear,
    inputs,
    sleepWell,
    mixRisk,
    equityOnlyRisk,
    reassurances: buildReassurances(
      fear.ranked.map((r) => r.fear),
      amount,
      equityOnlyRisk,
      sleepWell.badCaseDipInr,
      sleepWell.equityPct
    ),
    ladder,
    assumptions: riskAssumptionNotes(),
    gatewayMode: getPaytmGatewayMode(),
    disclaimer:
      "Educational planning tool, not SEBI-registered investment advice. Simulated outcomes use stated assumptions and are not predictions. Market-linked investments carry risk and returns are not guaranteed.",
  };
}

/** Builds the plan and remembers the user's fear, amount and comfort limit for next time. */
export async function buildTrustPlan(userId: string, input: TrustPlanInput = {}): Promise<TrustPlan> {
  const profile = await db.getFinancialProfile(userId);
  const inputs = resolveInputs(input, profile);
  const completedRungs = profile?.trustState?.completedRungs ?? [];
  const plan = composePlan(profile, inputs, completedRungs);

  if (profile) {
    const state: TrustState = {
      fearText: inputs.fearText,
      primaryFear: plan.fear.primary,
      amount: inputs.amount,
      sleepWellInr: inputs.sleepWellInr,
      completedRungs,
      updatedAt: new Date().toISOString(),
    };
    await db.upsertFinancialProfile(userId, { trustState: state });
  }
  return plan;
}

/** Reads the remembered plan without changing anything. Null if the user never built one. */
export async function getSavedTrustPlan(userId: string): Promise<TrustPlan | null> {
  const profile = await db.getFinancialProfile(userId);
  const saved = profile?.trustState;
  if (!profile || !saved) return null;
  return composePlan(
    profile,
    { fearText: saved.fearText, amount: saved.amount, sleepWellInr: saved.sleepWellInr },
    saved.completedRungs ?? []
  );
}

/**
 * Executes one approved rung. Everything is recomputed here from the saved plan: the client
 * only names the rung, and a rung that is not the current one is refused.
 */
export async function executeTrustRung(
  userId: string,
  rungNumber: number
): Promise<{ message: string; receipt: Record<string, unknown> }> {
  const profile = await db.getFinancialProfile(userId);
  const saved = profile?.trustState;
  if (!profile || !saved) {
    throw new Error("Build your Trust Ladder first, then approve a step.");
  }

  const plan = composePlan(
    profile,
    { fearText: saved.fearText, amount: saved.amount, sleepWellInr: saved.sleepWellInr },
    saved.completedRungs ?? []
  );
  const rung = plan.ladder.find((r) => r.rung === rungNumber);
  if (!rung || rung.status !== "current" || !rung.action) {
    throw new Error("That step is not available yet. Complete the earlier steps first.");
  }

  const receipt: Record<string, unknown> = { rung: rung.rung, mode: plan.gatewayMode };
  let message: string;

  if (rung.rung === 1) {
    const amount = rung.amountInr;
    await db.upsertFinancialProfile(userId, {
      currentSavings: Math.max(0, profile.currentSavings - amount),
      emergencyFund: profile.emergencyFund + amount,
    });
    await db.createTransaction(userId, {
      title: "Trust Ladder: emergency reserve top-up",
      amount,
      type: "investment",
      category: "Fixed Deposit",
      date: new Date().toISOString().split("T")[0],
      paymentMethod: "UPI",
      notes: "Safety net step approved (Paytm sandbox, no real money moved)",
    });
    receipt.amount = amount;
    message = `Safety net topped up by ${formatINR(amount)}.`;
  } else {
    const gateway = getPaytmGateway();
    const equityShare = plan.sleepWell.equityPct / 100;
    const isSip = rung.cadence === "monthly";
    const total = rung.amountInr;
    const equityAmount = rung.rung === 2 ? 0 : roundTo(total * equityShare, 100);
    const debtAmount = total - equityAmount;
    const orders: string[] = [];

    if (debtAmount > 0) {
      const r = await gateway.placeInvestmentOrder({
        userId,
        name: rung.rung === 2 ? "Withdrawal Drill: Liquid Fund" : "Comfort Mix: Debt Fund",
        category: "Debt Funds",
        amount: debtAmount,
        monthlySip: isSip ? debtAmount : 0,
        expectedReturnRate: DRILL_RETURN,
        note: `Trust Ladder step ${rung.rung}`,
      });
      orders.push(r.orderId);
    }
    if (equityAmount > 0) {
      const r = await gateway.placeInvestmentOrder({
        userId,
        name: "Comfort Mix: Index Fund",
        category: "Index Funds",
        amount: equityAmount,
        monthlySip: isSip ? equityAmount : 0,
        expectedReturnRate: EQUITY_RETURN,
        note: `Trust Ladder step ${rung.rung}`,
      });
      orders.push(r.orderId);
    }

    const completedRungs = Array.from(new Set([...(saved.completedRungs ?? []), rung.rung])).sort();
    await db.upsertFinancialProfile(userId, {
      trustState: { ...saved, completedRungs, updatedAt: new Date().toISOString() },
    });

    receipt.amount = total;
    receipt.orderIds = orders;
    message = `Step ${rung.rung} done: ${formatINR(total)}${isSip ? "/month" : ""} placed in the Paytm sandbox (${orders.join(", ")}).`;
  }

  await db.createMcpActionLog(userId, {
    toolName: TRUST_TOOL_NAME,
    title: `Executed: ${rung.action.label}`,
    connector: TRUST_CONNECTOR,
    status: "executed",
    summary: message,
    estimatedImpactInr: rung.amountInr,
    requestPayload: { rung: rung.rung },
    resultPayload: receipt,
  });

  return { message, receipt };
}
