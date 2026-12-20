import { db } from "@/lib/db";
import {
  calculateGoalMetrics,
  calculateLoanPrepayment,
  calculateMonthlySurplus,
  calculateRD,
  calculateSIP,
} from "./calculators";
import { assessFinancialHealth } from "./financial-health";
import { McpProposedAction, McpWorkflowAnalysis } from "@/types";
import { formatINR } from "@/utils/format";
import { buildTrustPlan, executeTrustRung, TRUST_CONNECTOR, TRUST_TOOL_NAME } from "./trust-engine";

export const MCP_PROTOCOL_VERSION = "2024-11-05";

export interface McpToolDefinition {
  name: string;
  title: string;
  connector: string;
  description: string;
  painPoint: string;
  inputSchema: {
    type: "object";
    properties: Record<string, { type: string; description: string; default?: unknown }>;
    required?: string[];
  };
}

export const MCP_TOOLS: McpToolDefinition[] = [
  {
    name: "paytm_audit_sip_portfolio",
    title: "SIP Fee-Drag & Portfolio Rebalance X-Ray",
    connector: "Paytm Money MCP (Sandbox)",
    painPoint:
      "Investors unknowingly pay 1%+ extra annual fees on Regular plans or let equity/debt allocation drift dangerously without noticing.",
    description:
      "Audits user's tracked SIPs & holdings for asset-class drift against risk comfort, estimates 10-year expense-ratio fee drag (Regular vs. Direct plans), checks tax/exit-load rules, and proposes a safe cash-flow rebalancing plan.",
    inputSchema: {
      type: "object",
      properties: {
        assumedExpenseDragPct: {
          type: "number",
          description: "Illustrative annual Regular-vs-Direct fee difference % (default 1.0)",
          default: 1.0,
        },
      },
    },
  },
  {
    name: "paytm_scan_idle_cash_leak",
    title: "Idle Savings & Emergency Buffer Sweep",
    connector: "Account Aggregator MCP (Sandbox)",
    painPoint:
      "Savers leave lakhs idle in 3.5% bank accounts losing purchasing power to 6% inflation, yet hesitate to invest because they don't know what amount is truly safe.",
    description:
      "Verifies 6-month emergency shield first, isolates excess idle cash above essential liquidity, computes inflation drag, and proposes a safe 1-click sweep into emergency reserve or starter diversified allocation.",
    inputSchema: {
      type: "object",
      properties: {
        bankSavingsRatePct: {
          type: "number",
          description: "Current bank savings rate % (default 3.5)",
          default: 3.5,
        },
      },
    },
  },
  {
    name: "paytm_optimize_loan_vs_sip",
    title: "Loan Prepayment vs. SIP Arbitrage Optimizer",
    connector: "Paytm Loans & Credit MCP (Sandbox)",
    painPoint:
      "Borrowers struggle to decide whether extra monthly cash or a bonus should prepay a high-interest loan or go into a mutual fund SIP.",
    description:
      "Ranks user's active loans via Debt Avalanche (highest interest rate first), runs deterministic prepayment math vs. SIP projection, and proposes a high-impact principal prepayment.",
    inputSchema: {
      type: "object",
      properties: {
        extraMonthlyAmount: {
          type: "number",
          description: "Extra monthly INR to evaluate for prepayment vs SIP (default 5000)",
          default: 5000,
        },
      },
    },
  },
  {
    name: "paytm_build_salary_autopilot",
    title: "Salary-Day UPI AutoPay Wealth Router",
    connector: "NPCI UPI AutoPay MCP (Sandbox)",
    painPoint:
      "Users plan to save at month-end, forget after paying bills, and spend their surplus on everyday UPI transactions by Day 20.",
    description:
      "Calculates exact post-bill monthly surplus and constructs a Day 2 / Day 5 / Day 7 automated routing plan across Emergency Fund, Priority Goals, and Goal SIPs with 1-click sandbox simulation.",
    inputSchema: {
      type: "object",
      properties: {
        allocationCapPercent: {
          type: "number",
          description: "Percentage of disposable surplus to auto-route on salary week (default 75)",
          default: 75,
        },
      },
    },
  },
  {
    name: "paytm_detect_spending_leaks",
    title: "UPI Lifestyle Leak → SIP Converter",
    connector: "Paytm UPI Insights MCP (Sandbox)",
    painPoint:
      "Small recurring dining, shopping, and subscription spends quietly drain ₹5,000–₹12,000/month that could build major long-term wealth.",
    description:
      "Scans user's transaction history to identify top discretionary spending leaks and calculates the 10-year illustrative wealth unlocked by redirecting 20% into an automated goal SIP.",
    inputSchema: {
      type: "object",
      properties: {
        redirectPercent: {
          type: "number",
          description: "Percentage of discretionary spend to redirect to SIP (default 20)",
          default: 20,
        },
      },
    },
  },
  {
    name: TRUST_TOOL_NAME,
    title: "Fear-to-Confidence Trust Ladder",
    connector: TRUST_CONNECTOR,
    painPoint:
      "FD and gold savers avoid mutual funds because they fear the money will sink, get stuck, or be stolen, and nobody shows them the real size of that risk for their own amount.",
    description:
      "Diagnoses which fear is holding the user back, simulates the real downside for their amount, sizes market exposure from the fall they say they can tolerate, and proposes the next small, reversible step on a 4-step ladder.",
    inputSchema: {
      type: "object",
      properties: {
        fearText: {
          type: "string",
          description: "The user's worry in their own words (English, Hinglish or Hindi)",
        },
        amount: {
          type: "number",
          description: "INR the user is considering moving out of FD/savings",
        },
        sleepWellInr: {
          type: "number",
          description: "Largest temporary fall in INR the user can watch without panicking",
        },
      },
    },
  },
];

export const MCP_RESOURCES = [
  {
    uri: "wealthwise://profile/summary",
    name: "Financial Profile & 100-Point Health Score",
    mimeType: "application/json",
    description: "Authenticated user's income, expenses, EMIs, emergency fund, and deterministic health score.",
  },
  {
    uri: "wealthwise://portfolio/holdings",
    name: "Tracked Investment Portfolio",
    mimeType: "application/json",
    description: "User's active SIPs, mutual funds, FDs, PPF, and gold holdings.",
  },
  {
    uri: "wealthwise://loans/active",
    name: "Active Loans & EMIs",
    mimeType: "application/json",
    description: "User's outstanding loans, interest rates, EMIs, and remaining tenures.",
  },
  {
    uri: "wealthwise://goals/progress",
    name: "Financial Goals & Funding Gaps",
    mimeType: "application/json",
    description: "User's life goals enriched with required monthly savings and completion status.",
  },
];

const EQUITY_CATEGORIES = new Set(["Equity Mutual Funds", "Index Funds", "Direct Equity"]);
const DEBT_SAFE_CATEGORIES = new Set(["Fixed Deposits", "PPF / EPF", "Debt Funds", "NPS"]);

async function runPortfolioAudit(
  userId: string,
  args: Record<string, unknown>
): Promise<McpWorkflowAnalysis> {
  const [user, investments] = await Promise.all([
    db.findUserById(userId),
    db.listInvestments(userId),
  ]);

  const dragPct = Math.min(2.5, Math.max(0.25, Number(args.assumedExpenseDragPct) || 1.0));
  const totalVal = investments.reduce((s, i) => s + i.currentValue, 0);
  const totalSip = investments.reduce((s, i) => s + i.monthlySip, 0);

  const equityVal = investments
    .filter((i) => EQUITY_CATEGORIES.has(i.category))
    .reduce((s, i) => s + i.currentValue, 0);
  const debtVal = investments
    .filter((i) => DEBT_SAFE_CATEGORIES.has(i.category))
    .reduce((s, i) => s + i.currentValue, 0);
  const goldVal = investments
    .filter((i) => i.category === "Gold / SGB")
    .reduce((s, i) => s + i.currentValue, 0);

  const equityPct = totalVal > 0 ? Math.round((equityVal / totalVal) * 100) : 0;
  const debtPct = totalVal > 0 ? Math.round((debtVal / totalVal) * 100) : 0;
  const goldPct = totalVal > 0 ? Math.round((goldVal / totalVal) * 100) : 0;

  const riskProfile = user?.riskProfile || "Moderate";
  const targetEquity =
    riskProfile === "Conservative" ? 35 : riskProfile === "Growth" ? 75 : 55;
  const drift = equityPct - targetEquity;

  // Compute illustrative 10-year expense drag (Regular ~1.0% higher fee vs Direct plan)
  const effectiveMonthly = Math.max(totalSip, 5000);
  const direct10 = calculateSIP({ monthlyInvestment: effectiveMonthly, years: 10, annualReturnRate: 11.5 });
  const regular10 = calculateSIP({
    monthlyInvestment: effectiveMonthly,
    years: 10,
    annualReturnRate: Math.max(4, 11.5 - dragPct),
  });
  const tenYearFeeDrag = Math.max(0, direct10.estimatedFutureValue - regular10.estimatedFutureValue);

  const findings: string[] = [];
  if (investments.length === 0) {
    findings.push("No tracked investment holdings found yet; this is an ideal time to set up a clean Direct low-cost core allocation.");
  } else {
    findings.push(
      `Current asset mix across ${investments.length} holdings: ${equityPct}% Equity, ${debtPct}% Fixed Income/Debt, and ${goldPct}% Gold/SGB (Total ${formatINR(totalVal)}).`
    );
    if (Math.abs(drift) >= 8) {
      findings.push(
        `Portfolio drift detected vs. your ${riskProfile} comfort target (~${targetEquity}% Equity): currently ${drift > 0 ? `+${drift}% overweight` : `${Math.abs(drift)}% underweight`} in equities.`
      );
    } else {
      findings.push(`Your Equity/Debt balance is well-aligned with your ${riskProfile} risk comfort (~${targetEquity}% Equity).`);
    }
    findings.push(
      `Fee-Drag X-Ray: Paying ${dragPct}% higher annual Regular-plan commission on ${formatINR(effectiveMonthly)}/mo SIPs could cost ~${formatINR(tenYearFeeDrag)} over 10 years (illustrative).`
    );
  }

  const rebalanceCategory =
    drift > 5 ? "Debt Funds" : "Index Funds";
  const rebalanceName =
    drift > 5
      ? "Short-Duration Liquid / Debt Rebalance Bucket (Direct)"
      : "Low-Cost Broad Market Index SIP (Direct)";
  const rebalanceSipAmount = Math.max(2500, Math.round(effectiveMonthly * 0.2));

  return {
    toolName: "paytm_audit_sip_portfolio",
    connector: "Paytm Money MCP (Sandbox)",
    headline:
      Math.abs(drift) >= 8
        ? `Portfolio Drift (${drift > 0 ? "+" : ""}${drift}% Equity) & ${formatINR(tenYearFeeDrag)} 10-Yr Fee-Drag Alert`
        : `Direct-Plan Fee Check: Save up to ${formatINR(tenYearFeeDrag)} Over 10 Yrs`,
    severity: Math.abs(drift) >= 10 ? "attention" : "opportunity",
    estimatedBenefitLabel: "Illustrative 10-Yr Fee Savings",
    estimatedBenefitInr: tenYearFeeDrag,
    findings,
    metrics: [
      { label: "Portfolio Value", value: formatINR(totalVal) },
      { label: "Equity / Debt / Gold", value: `${equityPct}% / ${debtPct}% / ${goldPct}%` },
      { label: "Active Monthly SIP", value: formatINR(totalSip) },
      { label: "10-Yr Fee Drag (1%)", value: formatINR(tenYearFeeDrag) },
    ],
    proposedAction: {
      actionType: "rebalance_sip_split",
      label: `Approve Cash-Flow Rebalance (${formatINR(rebalanceSipAmount)}/mo)`,
      description: `Instead of selling existing units (which can trigger exit loads or STCG/LTCG taxes), add a tax-efficient ${formatINR(rebalanceSipAmount)}/mo Direct ${rebalanceCategory} SIP bucket to smoothly bring allocation back toward your ${riskProfile} target.`,
      safetyChecks: [
        "Tax-Aware Rule: Uses fresh monthly cash-flow rebalancing to avoid unnecessary capital gains tax or exit loads.",
        "SEBI Boundary: Educational category-level allocation only; never recommends specific named AMC schemes.",
        "Human Approval Required: Executes only in your WealthWise Sandbox ledger upon clicking Approve.",
      ],
      params: {
        name: rebalanceName,
        category: rebalanceCategory,
        monthlySip: rebalanceSipAmount,
        expectedReturnRate: drift > 5 ? 7.2 : 11.5,
      },
    },
    disclaimer:
      "Educational portfolio audit only. Not a SEBI-registered investment adviser. Verify scheme exit loads and tax rules before switching any real mutual fund.",
  };
}

async function runIdleCashScan(
  userId: string,
  args: Record<string, unknown>
): Promise<McpWorkflowAnalysis> {
  const [profile, goals] = await Promise.all([
    db.getFinancialProfile(userId),
    db.listGoals(userId),
  ]);

  const bankRate = Number(args.bankSavingsRatePct) || 3.5;
  const fixed = profile?.fixedExpenses ?? 25000;
  const variable = profile?.variableExpenses ?? 12000;
  const emis = profile?.existingEmis ?? 15000;
  const currentSavings = profile?.currentSavings ?? 0;
  const emergencyFund = profile?.emergencyFund ?? 0;

  const essentialMonthly = fixed + emis + variable * 0.4;
  const target6Mo = Math.round(essentialMonthly * 6);
  const emergencyGap = Math.max(0, target6Mo - emergencyFund);

  // Keep 1 month of expenses liquid in savings account at all times
  const safeBufferToKeepInBank = Math.round(fixed + variable);
  const deployableIdleCash = Math.max(0, currentSavings - safeBufferToKeepInBank);

  const sweepAmount =
    emergencyGap > 0
      ? Math.min(deployableIdleCash, emergencyGap)
      : Math.round(deployableIdleCash * 0.5);

  // Compare leaving sweepAmount in 3.5% bank vs 7.0% liquid/FD ladder over 3 years
  const bank3Yr = Math.round(sweepAmount * Math.pow(1 + bankRate / 100, 3));
  const liquid3Yr = Math.round(sweepAmount * Math.pow(1 + 0.07, 3));
  const extraYield3Yr = Math.max(0, liquid3Yr - bank3Yr);

  const emergencyGoal = goals.find((g) => g.category === "Emergency Fund") || goals[0] || null;
  const targetGoalName = emergencyGoal?.name || "6-Month Emergency Shield";

  const findings = [
    `Liquid savings balance is ${formatINR(currentSavings)} while your Emergency Reserve sits at ${formatINR(emergencyFund)} (6-month target: ${formatINR(target6Mo)}).`,
    `After protecting 1 month of daily operating buffer (${formatINR(safeBufferToKeepInBank)}) in your bank account, ${formatINR(deployableIdleCash)} is safe excess cash.`,
    emergencyGap > 0
      ? `Safety-First Priority: Routing ${formatINR(sweepAmount)} fills ${Math.min(100, Math.round((sweepAmount / Math.max(1, emergencyGap)) * 100))}% of your remaining Emergency Shield gap before taking market risk.`
      : `Your 6-month Emergency Shield is complete! Moving ${formatINR(sweepAmount)} from ${bankRate}% idle cash to a ~7% liquid/FD ladder or goal bucket adds ~${formatINR(extraYield3Yr)} over 3 years (illustrative).`,
  ];

  return {
    toolName: "paytm_scan_idle_cash_leak",
    connector: "Account Aggregator MCP (Sandbox)",
    headline:
      sweepAmount > 0
        ? `Detected ${formatINR(deployableIdleCash)} Safe Deployable Cash Above Daily Buffer`
        : "Your Cash Reserves Are Tightly Allocated: No Idle Cash Leak",
    severity: sweepAmount > 25000 ? "opportunity" : "healthy",
    estimatedBenefitLabel: "3-Yr Illustrative Extra Yield",
    estimatedBenefitInr: extraYield3Yr,
    findings,
    metrics: [
      { label: "Current Bank Savings", value: formatINR(currentSavings) },
      { label: "6-Mo Emergency Target", value: formatINR(target6Mo) },
      { label: "Emergency Gap", value: formatINR(emergencyGap) },
      { label: "Safe Sweep Amount", value: formatINR(sweepAmount) },
    ],
    proposedAction: {
      actionType: "sweep_idle_cash_to_goal",
      label:
        sweepAmount > 0
          ? `Approve Safe Sweep of ${formatINR(sweepAmount)} → ${targetGoalName}`
          : "Create ₹10,000 Starter Emergency Reserve Sweep",
      description:
        sweepAmount > 0
          ? `Transfers ${formatINR(sweepAmount)} from idle bank savings into your "${targetGoalName}" goal & emergency fund while keeping ${formatINR(safeBufferToKeepInBank)} untouched for monthly bills.`
          : "Logs a starter ₹10,000 emergency reserve contribution toward your 6-month safety net.",
      safetyChecks: [
        `Daily Cash Shield: Keeps ${formatINR(safeBufferToKeepInBank)} liquid in your primary bank account.`,
        "DICGC / Liquidity Alignment: Recommends liquid, low-volatility instruments for emergency reserves.",
        "Reversible Sandbox Execution: Updates your WealthWise profile, goal & ledger with full audit log.",
      ],
      params: {
        amount: sweepAmount > 0 ? sweepAmount : 10000,
        goalId: emergencyGoal?._id || null,
        goalName: targetGoalName,
      },
    },
    disclaimer:
      "Illustrative cash-flow analysis. Real bank transfers require explicit RBI Account Aggregator & UPI authentication.",
  };
}

async function runLoanVsSipOptimizer(
  userId: string,
  args: Record<string, unknown>
): Promise<McpWorkflowAnalysis> {
  const loans = await db.listLoans(userId);
  const extraMonthly = Math.max(1000, Number(args.extraMonthlyAmount) || 5000);

  if (loans.length === 0) {
    const sip10 = calculateSIP({ monthlyInvestment: extraMonthly, years: 10, annualReturnRate: 11 });
    return {
      toolName: "paytm_optimize_loan_vs_sip",
      connector: "Paytm Loans & Credit MCP (Sandbox)",
      headline: "Zero Active Loans Detected: 100% of Surplus Can Compound",
      severity: "healthy",
      estimatedBenefitLabel: "10-Yr Illustrative SIP Corpus",
      estimatedBenefitInr: sip10.estimatedFutureValue,
      findings: [
        "Great balance sheet! You have no tracked active loans dragging down monthly cash flow.",
        `Deploying ${formatINR(extraMonthly)}/mo into a diversified SIP at an illustrative 11% return over 10 years could grow to ${formatINR(sip10.estimatedFutureValue)}.`,
      ],
      metrics: [
        { label: "Active Loans", value: "0" },
        { label: "Monthly Extra Cash", value: formatINR(extraMonthly) },
        { label: "10-Yr SIP Value (11%)", value: formatINR(sip10.estimatedFutureValue) },
      ],
      proposedAction: {
        actionType: "create_leak_recovery_sip",
        label: `Start ${formatINR(extraMonthly)}/mo Wealth Creation Goal`,
        description: `Creates a dedicated goal to channel your debt-free ${formatINR(extraMonthly)}/mo surplus.`,
        safetyChecks: [
          "Zero debt obligations found.",
          "Illustrative returns only; market-linked investments carry risk.",
        ],
        params: { monthlyAmount: extraMonthly, goalName: "Debt-Free Wealth Accelerator" },
      },
      disclaimer: "Illustrative debt vs. compounding analysis only.",
    };
  }

  // Debt Avalanche: highest interest rate loan first
  const sorted = [...loans].sort((a, b) => b.interestRate - a.interestRate);
  const targetLoan = sorted[0];
  const remainingYears = Math.max(1, Number((targetLoan.remainingMonths / 12).toFixed(1)));

  const prepay = calculateLoanPrepayment({
    loanAmount: Math.max(10000, targetLoan.outstandingBalance),
    annualRate: targetLoan.interestRate,
    tenureYears: remainingYears,
    extraMonthlyPayment: extraMonthly,
    annualLumpsumPrepayment: 0,
  });

  const rdSameTenure = calculateRD({
    monthlyDeposit: extraMonthly,
    annualRate: 7.0,
    years: remainingYears,
  });

  const lumpsumPrepayNow = Math.min(targetLoan.outstandingBalance, extraMonthly * 3);

  const findings = [
    `Debt Avalanche Priority: "${targetLoan.name}" carries your highest interest rate at ${targetLoan.interestRate}% p.a. (${formatINR(targetLoan.outstandingBalance)} remaining over ${targetLoan.remainingMonths} mos).`,
    `Adding ${formatINR(extraMonthly)}/mo extra principal cuts ${prepay.monthsSaved} months off this loan and delivers ${formatINR(prepay.interestSaved)} in guaranteed, risk-free interest savings!`,
    `Comparison vs. Safe Bank RD (~7% pre-tax): Prepaying a ${targetLoan.interestRate}% loan beats post-tax FD/RD returns risk-free (RD interest over same period: ~${formatINR(rdSameTenure.totalInterest)} pre-tax).`,
  ];

  return {
    toolName: "paytm_optimize_loan_vs_sip",
    connector: "Paytm Loans & Credit MCP (Sandbox)",
    headline: `Prepay "${targetLoan.name}" (${targetLoan.interestRate}%) to Save ${formatINR(prepay.interestSaved)} Guaranteed`,
    severity: targetLoan.interestRate >= 9 ? "attention" : "opportunity",
    estimatedBenefitLabel: "Guaranteed Interest Saved",
    estimatedBenefitInr: prepay.interestSaved,
    findings,
    metrics: [
      { label: "Highest-Rate Loan", value: `${targetLoan.interestRate}% p.a.` },
      { label: "Outstanding Balance", value: formatINR(targetLoan.outstandingBalance) },
      { label: "Interest Saved", value: formatINR(prepay.interestSaved) },
      { label: "Tenure Shaved", value: `${prepay.monthsSaved} months` },
    ],
    proposedAction: {
      actionType: "prepay_highest_rate_loan",
      label: `Approve ${formatINR(lumpsumPrepayNow)} Sandbox Principal Prepayment`,
      description: `Applies a ${formatINR(lumpsumPrepayNow)} principal prepayment directly to "${targetLoan.name}", reducing your outstanding balance from ${formatINR(targetLoan.outstandingBalance)} to ${formatINR(Math.max(0, targetLoan.outstandingBalance - lumpsumPrepayNow))} and recording the EMI/prepayment entry.`,
      safetyChecks: [
        "Debt Avalanche Verified: Targets highest-interest liability first for maximum rupee savings.",
        "RBI Prepayment Norm Check: Individual floating-rate home loans carry zero foreclosure penalty (confirm fixed/auto loan terms with lender).",
        "Human Approval Required: Modifies only your WealthWise Sandbox loan balance upon approval.",
      ],
      params: {
        loanId: targetLoan._id,
        loanName: targetLoan.name,
        prepayAmount: lumpsumPrepayNow,
      },
    },
    disclaimer:
      "Deterministic prepayment math. Always confirm lender prepayment fees and keep your emergency fund intact before prepaying loans.",
  };
}

async function runSalaryAutopilot(
  userId: string,
  args: Record<string, unknown>
): Promise<McpWorkflowAnalysis> {
  const [profile, goals] = await Promise.all([
    db.getFinancialProfile(userId),
    db.listGoals(userId),
  ]);

  const capPct = Math.min(90, Math.max(30, Number(args.allocationCapPercent) || 75));
  const surplus = calculateMonthlySurplus({
    monthlyIncome: profile?.monthlyIncome ?? 100000,
    fixedExpenses: profile?.fixedExpenses ?? 30000,
    variableExpenses: profile?.variableExpenses ?? 15000,
    existingEmis: profile?.existingEmis ?? 20000,
  });

  const routable = Math.max(0, Math.round((surplus.monthlySurplus * capPct) / 100));
  const bufferLeft = Math.max(0, surplus.monthlySurplus - routable);

  const enrichedGoals = goals.map(calculateGoalMetrics).filter((g) => g.status !== "Completed");
  const sortedGoals = enrichedGoals.sort((a, b) => {
    const rank = { High: 0, Medium: 1, Low: 2 };
    return rank[a.priority] - rank[b.priority];
  });

  const primaryGoal = sortedGoals[0] || null;
  const secondaryGoal = sortedGoals[1] || null;

  const day2Amt = primaryGoal ? Math.round(routable * 0.45) : Math.round(routable * 0.5);
  const day5Amt = secondaryGoal ? Math.round(routable * 0.35) : Math.round(routable * 0.3);
  const day7Amt = Math.max(0, routable - day2Amt - day5Amt);

  const annualAutomated = routable * 12;

  const findings = [
    `Your deterministic monthly surplus after expenses & EMIs is ${formatINR(surplus.monthlySurplus)} (${surplus.savingsRate}% savings rate).`,
    `Pay-Yourself-First Schedule (${capPct}% = ${formatINR(routable)}/mo auto-routed, keeping ${formatINR(bufferLeft)}/mo flex cash):`,
    `• Day 2 (UPI AutoPay #1): ${formatINR(day2Amt)} → ${primaryGoal ? primaryGoal.name : "Emergency Fund Shield"}`,
    `• Day 5 (UPI AutoPay #2): ${formatINR(day5Amt)} → ${secondaryGoal ? secondaryGoal.name : "Medium-Term Goal Bucket"}`,
    `• Day 7 (UPI AutoPay #3): ${formatINR(day7Amt)} → Long-Term Diversified Goal SIP`,
  ];

  return {
    toolName: "paytm_build_salary_autopilot",
    connector: "NPCI UPI AutoPay MCP (Sandbox)",
    headline: `Automate ${formatINR(routable)}/Month on Salary Week (${formatINR(annualAutomated)}/Yr Disciplined Savings)`,
    severity: routable > 0 ? "opportunity" : "attention",
    estimatedBenefitLabel: "Annual Automated Savings",
    estimatedBenefitInr: annualAutomated,
    findings,
    metrics: [
      { label: "Monthly Surplus", value: formatINR(surplus.monthlySurplus) },
      { label: "Auto-Routed (Day 2–7)", value: formatINR(routable) },
      { label: "Monthly Flex Buffer", value: formatINR(bufferLeft) },
      { label: "Annualized Discipline", value: formatINR(annualAutomated) },
    ],
    proposedAction: {
      actionType: "execute_salary_autopilot",
      label: `Simulate Salary-Day UPI AutoPay Run (${formatINR(routable)})`,
      description: `Executes this month's Salary-Day routing in Sandbox: credits your top goals (${primaryGoal ? primaryGoal.name : "Emergency Fund"}${secondaryGoal ? ` & ${secondaryGoal.name}` : ""}) and records automated UPI AutoPay entries in your Transactions ledger.`,
      safetyChecks: [
        `Flex Safety Cushion: Retains ${formatINR(bufferLeft)} unallocated each month for unexpected bills.`,
        "NPCI UPI AutoPay Mandate Cap: Supports instant pause/revoke anytime in Paytm.",
        "Transparent Sandbox Run: Persists real goal updates and ledger records for live demo verification.",
      ],
      params: {
        totalAmount: routable,
        splits: [
          {
            goalId: primaryGoal?._id || null,
            goalName: primaryGoal?.name || "Emergency Fund Shield",
            amount: day2Amt,
            day: "Day 2",
          },
          {
            goalId: secondaryGoal?._id || null,
            goalName: secondaryGoal?.name || "Goal Savings Bucket",
            amount: day5Amt,
            day: "Day 5",
          },
          {
            goalId: null,
            goalName: "Diversified Long-Term SIP",
            amount: day7Amt,
            day: "Day 7",
          },
        ],
      },
    },
    disclaimer:
      "Simulated NPCI UPI AutoPay orchestration in Sandbox. Live bank mandates require UPI PIN authorization.",
  };
}

async function runSpendingLeakDetector(
  userId: string,
  args: Record<string, unknown>
): Promise<McpWorkflowAnalysis> {
  const transactions = await db.listTransactions(userId);
  const redirectPct = Math.min(50, Math.max(10, Number(args.redirectPercent) || 20));

  const discretionarySet = new Set(["Lifestyle", "Dining", "Shopping", "Travel", "Entertainment"]);
  const catTotals = new Map<string, { sum: number; months: Set<string> }>();

  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const d = new Date(tx.date);
    const monthKey = `${d.getFullYear()}-${d.getMonth()}`;
    const entry = catTotals.get(tx.category) || { sum: 0, months: new Set<string>() };
    entry.sum += tx.amount;
    entry.months.add(monthKey);
    catTotals.set(tx.category, entry);
  }

  let topCategory = "Lifestyle";
  let avgMonthly = 11000;

  const ranked = Array.from(catTotals.entries())
    .map(([category, info]) => ({
      category,
      isDiscretionary: discretionarySet.has(category),
      avgMonthly: Math.round(info.sum / Math.max(1, info.months.size)),
    }))
    .sort((a, b) => {
      if (a.isDiscretionary !== b.isDiscretionary) return a.isDiscretionary ? -1 : 1;
      return b.avgMonthly - a.avgMonthly;
    });

  if (ranked.length > 0) {
    topCategory = ranked[0].category;
    avgMonthly = ranked[0].avgMonthly;
  }

  const recoverableMonthly = Math.max(500, Math.round((avgMonthly * redirectPct) / 100));
  const sip10 = calculateSIP({
    monthlyInvestment: recoverableMonthly,
    years: 10,
    annualReturnRate: 11.5,
  });

  const findings = [
    `Top discretionary spend pattern detected in "${topCategory}": averaging ${formatINR(avgMonthly)}/month across your transaction history.`,
    `Trimming just ${redirectPct}% (${formatINR(recoverableMonthly)}/month, roughly ₹${Math.round(recoverableMonthly / 30)}/day) without hurting essentials frees up ${formatINR(recoverableMonthly * 12)}/year.`,
    `Redirecting ${formatINR(recoverableMonthly)}/month into a 10-year diversified SIP at an illustrative 11.5% return could build ~${formatINR(sip10.estimatedFutureValue)} (invested: ${formatINR(sip10.totalInvested)}).`,
  ];

  return {
    toolName: "paytm_detect_spending_leaks",
    connector: "Paytm UPI Insights MCP (Sandbox)",
    headline: `Redirect ${redirectPct}% of "${topCategory}" (${formatINR(recoverableMonthly)}/mo) → ~${formatINR(sip10.estimatedFutureValue)} in 10 Yrs*`,
    severity: "opportunity",
    estimatedBenefitLabel: "10-Yr Illustrative SIP Value",
    estimatedBenefitInr: sip10.estimatedFutureValue,
    findings,
    metrics: [
      { label: "Top Variable Category", value: topCategory },
      { label: "Avg Monthly Spend", value: formatINR(avgMonthly) },
      { label: `Recoverable (${redirectPct}%)`, value: `${formatINR(recoverableMonthly)}/mo` },
      { label: "10-Yr Illustrative Value", value: formatINR(sip10.estimatedFutureValue) },
    ],
    proposedAction: {
      actionType: "create_leak_recovery_sip",
      label: `Convert ${formatINR(recoverableMonthly)}/mo into a New Wealth Goal`,
      description: `Creates a dedicated "Smart Spend-Redirect Goal" funded at ${formatINR(recoverableMonthly)}/month (target ${formatINR(sip10.estimatedFutureValue)} over 10 years) so small everyday savings actually get invested.`,
      safetyChecks: [
        `Gentle ${redirectPct}% Nudge: Preserves ${100 - redirectPct}% of your "${topCategory}" enjoyment budget.`,
        "Illustrative Compounding: Clearly notes market-linked returns are not guaranteed.",
        "Persisted in Goals: Appears immediately on your Goals & Dashboard screens.",
      ],
      params: {
        monthlyAmount: recoverableMonthly,
        goalName: `${topCategory} Smart-Redirect Wealth Goal`,
        targetAmount: sip10.estimatedFutureValue,
      },
    },
    disclaimer:
      "*Illustrative 10-year compounding projection at 11.5% p.a. Market-linked investments carry risk and returns are not guaranteed.",
  };
}

async function runTrustLadder(
  userId: string,
  args: Record<string, unknown>
): Promise<McpWorkflowAnalysis> {
  const plan = await buildTrustPlan(userId, {
    fearText: typeof args.fearText === "string" ? args.fearText : undefined,
    amount: args.amount !== undefined ? Number(args.amount) : undefined,
    sleepWellInr: args.sleepWellInr !== undefined ? Number(args.sleepWellInr) : undefined,
  });

  const next = plan.ladder.find((r) => r.status === "current" && r.action);
  const doneCount = plan.ladder.filter((r) => r.status === "done").length;
  const equity1 = plan.equityOnlyRisk.find((r) => r.years === 1) || plan.equityOnlyRisk[0];
  const equity7 = plan.equityOnlyRisk.find((r) => r.years === 7) || plan.equityOnlyRisk[plan.equityOnlyRisk.length - 1];
  const primaryLabel = plan.fear.ranked[0].label;

  return {
    toolName: TRUST_TOOL_NAME,
    connector: TRUST_CONNECTOR,
    headline: next
      ? `Trust Ladder step ${next.rung} of 4 ready: ${next.title}`
      : doneCount === 4
        ? "Trust Ladder complete: all 4 steps done"
        : "Trust Ladder: finish your safety net to unlock the next step",
    severity: next ? "opportunity" : doneCount === 4 ? "healthy" : "attention",
    estimatedBenefitLabel: "Bad-Case Year-One Fall at Your Mix",
    estimatedBenefitInr: plan.sleepWell.badCaseDipInr,
    findings: [
      `Main worry detected: "${primaryLabel}"${plan.fear.lowSignal ? " (default; tell us more for a better read)" : ""}.`,
      plan.reassurances[0].body,
      `All-equity for comparison: below the amount put in in ${equity1.lossChancePct}% of simulated futures after 1 year, ${equity7.lossChancePct}% after 7 years.`,
      `Sized to your comfort limit of ${formatINR(plan.inputs.sleepWellInr)}: ${plan.sleepWell.equityPct}% index fund, ${plan.sleepWell.debtPct}% debt fund.`,
    ],
    metrics: [
      { label: "Amount Considered", value: formatINR(plan.inputs.amount) },
      { label: "Comfort Limit", value: formatINR(plan.inputs.sleepWellInr) },
      { label: "Comfort Mix (Equity/Debt)", value: `${plan.sleepWell.equityPct}% / ${plan.sleepWell.debtPct}%` },
      { label: "Ladder Progress", value: `${doneCount} of 4 steps` },
    ],
    proposedAction: next?.action ?? {
      actionType: "start_trust_ladder_rung",
      label: "No step to approve right now",
      description:
        doneCount === 4
          ? "Every step of the ladder is complete."
          : "Build your 3-month safety net first; the next step unlocks automatically.",
      safetyChecks: ["Nothing will be executed."],
      params: { rung: 0 },
    },
    disclaimer: plan.disclaimer,
  };
}

export async function callMcpTool(
  userId: string,
  toolName: string,
  args: Record<string, unknown> = {}
): Promise<McpWorkflowAnalysis> {
  let analysis: McpWorkflowAnalysis;

  switch (toolName) {
    case "paytm_audit_sip_portfolio":
      analysis = await runPortfolioAudit(userId, args);
      break;
    case "paytm_scan_idle_cash_leak":
      analysis = await runIdleCashScan(userId, args);
      break;
    case "paytm_optimize_loan_vs_sip":
      analysis = await runLoanVsSipOptimizer(userId, args);
      break;
    case "paytm_build_salary_autopilot":
      analysis = await runSalaryAutopilot(userId, args);
      break;
    case "paytm_detect_spending_leaks":
      analysis = await runSpendingLeakDetector(userId, args);
      break;
    case TRUST_TOOL_NAME:
      analysis = await runTrustLadder(userId, args);
      break;
    default:
      throw new Error(`Unknown MCP tool: ${toolName}`);
  }

  await db.createMcpActionLog(userId, {
    toolName: analysis.toolName,
    title: analysis.headline,
    connector: analysis.connector,
    status: "analyzed",
    summary: analysis.findings[0] || analysis.headline,
    estimatedImpactInr: analysis.estimatedBenefitInr,
    requestPayload: args,
    resultPayload: {
      metrics: analysis.metrics,
      proposedAction: analysis.proposedAction.label,
    },
  });

  return analysis;
}

export async function readMcpResource(userId: string, uri: string) {
  switch (uri) {
    case "wealthwise://profile/summary": {
      const profile = await db.getFinancialProfile(userId);
      const health = profile ? assessFinancialHealth(profile) : null;
      return { uri, mimeType: "application/json", data: { profile, health } };
    }
    case "wealthwise://portfolio/holdings": {
      const investments = await db.listInvestments(userId);
      return { uri, mimeType: "application/json", data: { investments } };
    }
    case "wealthwise://loans/active": {
      const loans = await db.listLoans(userId);
      return { uri, mimeType: "application/json", data: { loans } };
    }
    case "wealthwise://goals/progress": {
      const goals = (await db.listGoals(userId)).map(calculateGoalMetrics);
      return { uri, mimeType: "application/json", data: { goals } };
    }
    default:
      throw new Error(`Unknown MCP resource URI: ${uri}`);
  }
}

/**
 * Human-in-the-Loop Execution Engine:
 * Runs ONLY after explicit user approval, updating real persisted records in Paytm Sandbox Mode.
 */
export async function executeApprovedMcpAction(
  userId: string,
  action: McpProposedAction
): Promise<{ message: string; receipt: Record<string, unknown> }> {
  const today = new Date().toISOString().split("T")[0];

  switch (action.actionType) {
    case "rebalance_sip_split": {
      const name = String(action.params.name || "Direct Low-Cost Rebalance SIP");
      const category = (action.params.category || "Index Funds") as
        | "Index Funds"
        | "Debt Funds"
        | "Equity Mutual Funds";
      const monthlySip = Math.max(500, Number(action.params.monthlySip) || 5000);
      const expectedReturnRate = Number(action.params.expectedReturnRate) || 10;

      const inv = await db.createInvestment(userId, {
        name,
        category,
        investedAmount: monthlySip,
        currentValue: monthlySip,
        monthlySip,
        expectedReturnRate,
        notes: "Created via Paytm WealthWise MCP Cash-Flow Rebalance",
      });
      await db.createTransaction(userId, {
        title: `MCP Rebalance SIP: ${name}`,
        amount: monthlySip,
        type: "investment",
        category: "SIP",
        date: today,
        paymentMethod: "Auto-Debit",
        notes: "Approved via Paytm Money MCP Sandbox",
      });

      const msg = `Approved! Started ${formatINR(monthlySip)}/mo Direct ${category} rebalance bucket & logged first installment.`;
      await db.createMcpActionLog(userId, {
        toolName: "paytm_audit_sip_portfolio",
        title: `Executed: ${action.label}`,
        connector: "Paytm Money MCP (Sandbox)",
        status: "executed",
        summary: msg,
        estimatedImpactInr: monthlySip * 12,
        requestPayload: action.params,
        resultPayload: { investmentId: inv._id },
      });
      return { message: msg, receipt: { investmentId: inv._id, monthlySip } };
    }

    case "sweep_idle_cash_to_goal": {
      const amount = Math.max(1000, Number(action.params.amount) || 10000);
      const goalId = action.params.goalId ? String(action.params.goalId) : null;
      const goalName = String(action.params.goalName || "6-Month Emergency Shield");

      const profile = await db.getFinancialProfile(userId);
      if (profile) {
        await db.upsertFinancialProfile(userId, {
          currentSavings: Math.max(0, profile.currentSavings - amount),
          emergencyFund: profile.emergencyFund + amount,
        });
      }

      if (goalId) {
        const goals = await db.listGoals(userId);
        const match = goals.find((g) => g._id === goalId);
        if (match) {
          await db.updateGoal(userId, goalId, { currentSaved: match.currentSaved + amount });
        }
      }

      await db.createTransaction(userId, {
        title: `MCP Idle Cash Sweep → ${goalName}`,
        amount,
        type: "investment",
        category: "Fixed Deposit",
        date: today,
        paymentMethod: "UPI",
        notes: "Approved via Account Aggregator MCP Sandbox",
      });

      const msg = `Swept ${formatINR(amount)} from idle bank savings into "${goalName}" & Emergency Shield!`;
      await db.createMcpActionLog(userId, {
        toolName: "paytm_scan_idle_cash_leak",
        title: `Executed: ${action.label}`,
        connector: "Account Aggregator MCP (Sandbox)",
        status: "executed",
        summary: msg,
        estimatedImpactInr: amount,
        requestPayload: action.params,
        resultPayload: { sweptAmount: amount, goalName },
      });
      return { message: msg, receipt: { sweptAmount: amount, goalName } };
    }

    case "prepay_highest_rate_loan": {
      const loanId = String(action.params.loanId || "");
      const loanName = String(action.params.loanName || "Active Loan");
      const prepayAmount = Math.max(1000, Number(action.params.prepayAmount) || 15000);

      const loans = await db.listLoans(userId);
      const match = loans.find((l) => l._id === loanId);
      let newBalance = 0;
      if (match) {
        newBalance = Math.max(0, match.outstandingBalance - prepayAmount);
        await db.updateLoan(userId, loanId, {
          outstandingBalance: newBalance,
          remainingMonths: Math.max(0, match.remainingMonths - Math.max(1, Math.round(prepayAmount / Math.max(1, match.monthlyEmi)))),
        });
      }

      await db.createTransaction(userId, {
        title: `MCP Principal Prepayment: ${loanName}`,
        amount: prepayAmount,
        type: "emi",
        category: "Loan EMI",
        date: today,
        paymentMethod: "UPI",
        notes: "Debt Avalanche prepayment approved via Paytm Loans MCP Sandbox",
      });

      const msg = `Prepaid ${formatINR(prepayAmount)} toward "${loanName}"! New outstanding balance: ${formatINR(newBalance)}.`;
      await db.createMcpActionLog(userId, {
        toolName: "paytm_optimize_loan_vs_sip",
        title: `Executed: ${action.label}`,
        connector: "Paytm Loans & Credit MCP (Sandbox)",
        status: "executed",
        summary: msg,
        estimatedImpactInr: prepayAmount,
        requestPayload: action.params,
        resultPayload: { loanId, prepayAmount, newBalance },
      });
      return { message: msg, receipt: { loanId, prepayAmount, newBalance } };
    }

    case "execute_salary_autopilot": {
      const splits = (action.params.splits as Array<{
        goalId: string | null;
        goalName: string;
        amount: number;
        day: string;
      }>) || [];
      const goals = await db.listGoals(userId);
      let totalRouted = 0;

      for (const s of splits) {
        if (!s.amount || s.amount <= 0) continue;
        totalRouted += s.amount;
        if (s.goalId) {
          const match = goals.find((g) => g._id === s.goalId);
          if (match) {
            await db.updateGoal(userId, s.goalId, {
              currentSaved: match.currentSaved + s.amount,
            });
          }
        }
        await db.createTransaction(userId, {
          title: `UPI AutoPay (${s.day}): ${s.goalName}`,
          amount: s.amount,
          type: "investment",
          category: "SIP",
          date: today,
          paymentMethod: "Auto-Debit",
          notes: "Executed via NPCI UPI AutoPay MCP Sandbox",
        });
      }

      const msg = `Salary-Day Autopilot executed! Routed ${formatINR(totalRouted)} across ${splits.length} buckets via UPI AutoPay Sandbox.`;
      await db.createMcpActionLog(userId, {
        toolName: "paytm_build_salary_autopilot",
        title: `Executed: ${action.label}`,
        connector: "NPCI UPI AutoPay MCP (Sandbox)",
        status: "executed",
        summary: msg,
        estimatedImpactInr: totalRouted,
        requestPayload: action.params,
        resultPayload: { totalRouted, splitCount: splits.length },
      });
      return { message: msg, receipt: { totalRouted, splitCount: splits.length } };
    }

    case "create_leak_recovery_sip": {
      const monthlyAmount = Math.max(500, Number(action.params.monthlyAmount) || 2000);
      const goalName = String(action.params.goalName || "Smart Spend-Redirect Wealth Goal");
      const targetAmount = Math.max(
        monthlyAmount * 24,
        Number(action.params.targetAmount) || monthlyAmount * 120
      );
      const targetDate = new Date();
      targetDate.setFullYear(targetDate.getFullYear() + 10);

      const goal = await db.createGoal(userId, {
        name: goalName,
        category: "Wealth Creation",
        targetAmount,
        currentSaved: monthlyAmount,
        targetDate: targetDate.toISOString().split("T")[0],
        priority: "Medium",
        monthlyContribution: monthlyAmount,
        notes: "Created automatically from Paytm UPI Spending Leak MCP Scan",
      });

      const msg = `Created "${goalName}" at ${formatINR(monthlyAmount)}/mo with your first ${formatINR(monthlyAmount)} logged!`;
      await db.createMcpActionLog(userId, {
        toolName: "paytm_detect_spending_leaks",
        title: `Executed: ${action.label}`,
        connector: "Paytm UPI Insights MCP (Sandbox)",
        status: "executed",
        summary: msg,
        estimatedImpactInr: targetAmount,
        requestPayload: action.params,
        resultPayload: { goalId: goal._id, monthlyAmount },
      });
      return { message: msg, receipt: { goalId: goal._id, monthlyAmount } };
    }

    case "start_trust_ladder_rung": {
      // Amounts are recomputed server-side from the saved plan; the client only names the step.
      return executeTrustRung(userId, Number(action.params.rung));
    }

    default:
      throw new Error("Unsupported MCP action type");
  }
}
