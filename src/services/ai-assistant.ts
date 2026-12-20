import OpenAI from "openai";
import { db } from "@/lib/db";
import {
  calculateEMI,
  calculateGoalMetrics,
  calculateInflation,
  calculateMonthlySurplus,
  calculateSIP,
} from "./calculators";
import { assessFinancialHealth } from "./financial-health";
import { searchFinancialKnowledge } from "./rag";
import { callMcpTool } from "./mcp-server";
import { buildTrustPlan } from "./trust-engine";
import { simulatePortfolio } from "./risk-engine";
import { verifyNumbers } from "./number-verifier";
import {
  ChatMessageRecord,
  CitationItem,
  FinancialProfileRecord,
  GoalRecord,
  ToolExecutionSummary,
} from "@/types";
import { formatINR } from "@/utils/format";

const SYSTEM_PROMPT = `You are WealthWise AI, a calm, accurate, empathetic personal financial education assistant tailored for Indian households (currency: INR ₹).

STRICT SAFETY & COMPLIANCE RULES:
1. You are strictly an educational assistant, NOT a SEBI-registered Investment Adviser (RIA). Never pretend to be a licensed financial advisor.
2. NEVER recommend specific individual stocks, specific mutual fund schemes by brand/name, or promise/guarantee any investment return.
3. ALWAYS clarify that market-linked investments carry market risk and hypothetical returns are illustrative only.
4. NEVER compute financial formulas in your head; ALWAYS invoke the provided deterministic calculation tools (calculate_monthly_surplus, calculate_sip_projection, calculate_loan_emi, calculate_inflation_impact, assess_financial_health) whenever numbers are involved.
5. Use search_financial_knowledge to retrieve grounded Indian investor education guidance (SEBI, RBI, AMFI, PFRDA) and cite sources faithfully without inventing citations.
6. FEAR COMES FIRST. Many users are FD and gold savers who are afraid of mutual funds. When a user expresses fear, doubt or distrust (in English, Hinglish or Hindi), do not lecture or push. Call build_trust_plan with their own words, then: name their specific worry back to them, give the simulated downside for THEIR amount honestly (including how often it ends in loss), and offer only the next small step of the ladder. Never say an investment is "safe" or "guaranteed", and never dismiss the fear. Reply in the language the user wrote in.
7. Use simulate_investment_risk for any "how much can I lose" or "what are the chances" question. State that results are simulated from assumptions, not predictions.
8. Format responses cleanly with clear headings, concise bullet points, Indian Rupee formatting (₹1,00,000), and practical educational next steps.`;

const OPENAI_TOOLS: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "calculate_monthly_surplus",
      description:
        "Deterministically compute monthly disposable surplus, savings rate, debt-to-income ratio, 50/30/20 allocation benchmark, and 3-to-6 month emergency fund targets.",
      parameters: {
        type: "object",
        properties: {
          monthlyIncome: { type: "number", description: "Monthly take-home income in INR" },
          fixedExpenses: { type: "number", description: "Monthly essential/fixed expenses in INR" },
          variableExpenses: { type: "number", description: "Monthly discretionary expenses in INR" },
          existingEmis: { type: "number", description: "Monthly loan EMI obligations in INR" },
        },
        required: ["monthlyIncome", "fixedExpenses"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "calculate_sip_projection",
      description:
        "Deterministically calculate hypothetical SIP future value, total invested amount, and estimated wealth gain.",
      parameters: {
        type: "object",
        properties: {
          monthlyInvestment: { type: "number", description: "Monthly SIP amount in INR" },
          years: { type: "number", description: "Investment duration in years" },
          annualReturnRate: {
            type: "number",
            description: "Illustrative assumed annual return percentage (e.g., 10 or 12)",
          },
          stepUpPercent: { type: "number", description: "Optional annual step-up percentage" },
        },
        required: ["monthlyInvestment", "years", "annualReturnRate"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "calculate_loan_emi",
      description: "Deterministically calculate monthly loan EMI, total interest, and total payable.",
      parameters: {
        type: "object",
        properties: {
          loanAmount: { type: "number", description: "Principal loan amount in INR" },
          annualRate: { type: "number", description: "Annual interest rate percentage" },
          tenureYears: { type: "number", description: "Loan tenure in years" },
        },
        required: ["loanAmount", "annualRate", "tenureYears"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "calculate_inflation_impact",
      description: "Deterministically estimate inflation-adjusted future cost and purchasing power.",
      parameters: {
        type: "object",
        properties: {
          currentCost: { type: "number", description: "Today's expense or goal cost in INR" },
          annualInflationRate: { type: "number", description: "Assumed annual inflation % (e.g., 6)" },
          years: { type: "number", description: "Time horizon in years" },
        },
        required: ["currentCost", "annualInflationRate", "years"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_financial_knowledge",
      description:
        "Search WealthWise's curated SEBI, RBI, AMFI, and PFRDA educational knowledge base using RAG.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Topic or question to retrieve educational context for" },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "build_trust_plan",
      description:
        "For a user who is afraid or unsure about investing. Classifies which fear is speaking, simulates the real downside for their amount, sizes equity exposure from the fall they can tolerate, and returns a 4-step ladder with the next step to approve. Remembers the user's worry for future chats.",
      parameters: {
        type: "object",
        properties: {
          fearText: { type: "string", description: "The user's worry, quoted in their own words" },
          amount: { type: "number", description: "INR the user is considering investing, if stated" },
          sleepWellInr: {
            type: "number",
            description: "Largest temporary fall in INR the user says they can tolerate, if stated",
          },
        },
        required: ["fearText"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "simulate_investment_risk",
      description:
        "Monte Carlo simulation of a lump sum (and optional monthly SIP) in a mix of equity index fund and debt fund. Returns, for 1/3/5/7/10 years, the chance of ending in loss, the chance of beating a bank FD, and bad-case/typical/good-case values.",
      parameters: {
        type: "object",
        properties: {
          amount: { type: "number", description: "Lump sum in INR" },
          equityPercent: { type: "number", description: "Share in equity index fund, 0-100; the rest is a debt fund" },
          monthlySip: { type: "number", description: "Optional monthly SIP in INR" },
        },
        required: ["amount", "equityPercent"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "run_paytm_mcp_workflow",
      description:
        "Execute a Paytm WealthWise MCP (Model Context Protocol) agent workflow against the user's real portfolio, loans, savings, or transactions. Available workflows: paytm_audit_sip_portfolio, paytm_scan_idle_cash_leak, paytm_optimize_loan_vs_sip, paytm_build_salary_autopilot, paytm_detect_spending_leaks.",
      parameters: {
        type: "object",
        properties: {
          toolName: {
            type: "string",
            enum: [
              "paytm_audit_sip_portfolio",
              "paytm_scan_idle_cash_leak",
              "paytm_optimize_loan_vs_sip",
              "paytm_build_salary_autopilot",
              "paytm_detect_spending_leaks",
            ],
          },
        },
        required: ["toolName"],
      },
    },
  },
];

async function executeDeterministicTool(
  toolName: string,
  args: Record<string, unknown>,
  collectedCitations: CitationItem[],
  collectedTools: ToolExecutionSummary[],
  userId?: string
): Promise<unknown> {
  switch (toolName) {
    case "calculate_monthly_surplus": {
      const inputs = {
        monthlyIncome: Number(args.monthlyIncome || 0),
        fixedExpenses: Number(args.fixedExpenses || 0),
        variableExpenses: Number(args.variableExpenses || 0),
        existingEmis: Number(args.existingEmis || 0),
      };
      const out = calculateMonthlySurplus(inputs);
      collectedTools.push({
        toolName,
        label: "Monthly Surplus & Emergency Fund Calculator",
        inputs,
        outputs: {
          monthlySurplus: formatINR(out.monthlySurplus),
          savingsRate: `${out.savingsRate}%`,
          dtiRatio: `${out.dtiRatio}%`,
          emergencyTarget6Months: formatINR(out.emergencyTarget6Months),
        },
      });
      return out;
    }
    case "calculate_sip_projection": {
      const inputs = {
        monthlyInvestment: Number(args.monthlyInvestment || 10000),
        years: Number(args.years || 10),
        annualReturnRate: Number(args.annualReturnRate || 12),
        stepUpPercent: Number(args.stepUpPercent || 0),
      };
      const out = calculateSIP(inputs);
      collectedTools.push({
        toolName,
        label: "Deterministic SIP Calculator (Illustrative)",
        inputs,
        outputs: {
          totalInvested: formatINR(out.totalInvested),
          estimatedWealthGained: formatINR(out.estimatedWealthGained),
          estimatedFutureValue: formatINR(out.estimatedFutureValue),
        },
      });
      return {
        totalInvested: out.totalInvested,
        estimatedWealthGained: out.estimatedWealthGained,
        estimatedFutureValue: out.estimatedFutureValue,
        assumptions: out.assumptions,
        disclaimer: out.disclaimer,
      };
    }
    case "calculate_loan_emi": {
      const inputs = {
        loanAmount: Number(args.loanAmount || 1000000),
        annualRate: Number(args.annualRate || 9),
        tenureYears: Number(args.tenureYears || 10),
      };
      const out = calculateEMI(inputs);
      collectedTools.push({
        toolName,
        label: "Reducing-Balance Loan EMI Calculator",
        inputs,
        outputs: {
          monthlyEmi: formatINR(out.monthlyEmi),
          totalInterest: formatINR(out.totalInterest),
          totalPayment: formatINR(out.totalPayment),
        },
      });
      return {
        monthlyEmi: out.monthlyEmi,
        totalInterest: out.totalInterest,
        totalPayment: out.totalPayment,
        assumptions: out.assumptions,
      };
    }
    case "calculate_inflation_impact": {
      const inputs = {
        currentCost: Number(args.currentCost || 100000),
        annualInflationRate: Number(args.annualInflationRate || 6),
        years: Number(args.years || 10),
      };
      const out = calculateInflation(inputs);
      collectedTools.push({
        toolName,
        label: "Inflation Purchasing Power Calculator",
        inputs,
        outputs: {
          futureCost: formatINR(out.futureCost),
          purchasingPowerToday: formatINR(out.purchasingPowerOfTodayAmount),
          increasePercent: `+${out.costIncreasePercent}%`,
        },
      });
      return {
        futureCost: out.futureCost,
        purchasingPowerOfTodayAmount: out.purchasingPowerOfTodayAmount,
        costIncreasePercent: out.costIncreasePercent,
      };
    }
    case "search_financial_knowledge": {
      const q = String(args.query || "");
      const rag = await searchFinancialKnowledge({ query: q, topK: 3 });
      for (const c of rag.results) {
        if (!collectedCitations.some((existing) => existing.docId === c.docId)) {
          collectedCitations.push(c);
        }
      }
      return rag.results.map((r) => ({
        title: r.title,
        source: r.source,
        excerpt: r.excerpt,
      }));
    }
    case "build_trust_plan": {
      if (!userId) return { error: "User context required for a trust plan" };
      const plan = await buildTrustPlan(userId, {
        fearText: typeof args.fearText === "string" ? args.fearText : undefined,
        amount: args.amount !== undefined ? Number(args.amount) : undefined,
        sleepWellInr: args.sleepWellInr !== undefined ? Number(args.sleepWellInr) : undefined,
      });
      const next = plan.ladder.find((r) => r.status === "current");
      collectedTools.push({
        toolName,
        label: "Trust Engine (fear classifier + Monte Carlo risk)",
        inputs: plan.inputs,
        outputs: {
          mainWorry: plan.fear.ranked[0].label,
          comfortMix: `${plan.sleepWell.equityPct}% index / ${plan.sleepWell.debtPct}% debt`,
          badCaseYearOneFall: formatINR(plan.sleepWell.badCaseDipInr),
          nextStep: next ? `Step ${next.rung}: ${next.title}` : "All steps complete",
        },
      });
      return {
        fear: { ranked: plan.fear.ranked, lowSignal: plan.fear.lowSignal },
        inputs: plan.inputs,
        comfortMix: plan.sleepWell,
        riskAtComfortMix: plan.mixRisk,
        riskIfAllEquity: plan.equityOnlyRisk,
        reassurances: plan.reassurances.slice(0, 2),
        ladder: plan.ladder.map((r) => ({
          step: r.rung,
          title: r.title,
          status: r.status,
          amountInr: r.amountInr,
          cadence: r.cadence,
          why: r.why,
          exitRule: r.exitRule,
        })),
        howToApprove: "The user approves each step on the Trust Ladder page; nothing executes from chat.",
        assumptions: plan.assumptions,
        disclaimer: plan.disclaimer,
      };
    }
    case "simulate_investment_risk": {
      const inputs = {
        amount: Math.max(1000, Number(args.amount || 50000)),
        equityPercent: Math.min(100, Math.max(0, Number(args.equityPercent ?? 50))),
        monthlySip: Math.max(0, Number(args.monthlySip || 0)),
      };
      const rows = simulatePortfolio({
        amount: inputs.amount,
        monthlySip: inputs.monthlySip,
        mix: { equity: inputs.equityPercent, debt: 100 - inputs.equityPercent },
      });
      const y1 = rows[0];
      const y5 = rows.find((r) => r.years === 5) || rows[rows.length - 1];
      collectedTools.push({
        toolName,
        label: "Monte Carlo Risk Simulator (2,000 futures)",
        inputs,
        outputs: {
          lossChanceAfter1Year: `${y1.lossChancePct}%`,
          lossChanceAfter5Years: `${y5.lossChancePct}%`,
          beatFdChanceAfter5Years: `${y5.beatFdChancePct}%`,
          badCaseAfter5Years: formatINR(y5.badCase),
        },
      });
      return { inputs, horizons: rows, note: "Simulated from stated assumptions, not a prediction." };
    }
    case "run_paytm_mcp_workflow": {
      if (!userId) return { error: "User context required for MCP workflow" };
      const target = String(args.toolName || "paytm_audit_sip_portfolio");
      const analysis = await callMcpTool(userId, target, args);
      const outputs: Record<string, unknown> = {};
      for (const m of analysis.metrics) {
        outputs[m.label] = m.value;
      }
      collectedTools.push({
        toolName: target,
        label: `MCP Tool (${analysis.connector})`,
        inputs: { mcpMethod: "tools/call", tool: target },
        outputs,
      });
      return analysis;
    }
    default:
      return { error: `Unknown tool: ${toolName}` };
  }
}

function buildUserFinancialContext(
  profile: FinancialProfileRecord | null,
  goals: GoalRecord[]
): string {
  if (!profile) {
    return "User has not filled out their Financial Profile yet.";
  }
  const health = assessFinancialHealth(profile);
  const goalLines =
    goals.length > 0
      ? goals
          .slice(0, 5)
          .map((g) => {
            const m = calculateGoalMetrics(g);
            return `  - ${g.name} (${g.category}, ${g.priority} priority): Saved ${formatINR(g.currentSaved)} / ${formatINR(g.targetAmount)} (${m.progressPercentage}%), Monthly contribution ${formatINR(g.monthlyContribution)}, Target ${g.targetDate}`;
          })
          .join("\n")
      : "  - No goals saved yet.";

  return `USER'S STORED FINANCIAL PROFILE (use as context unless user specifies different hypothetical numbers in their question):
- Monthly Take-Home Income: ${formatINR(profile.monthlyIncome)}
- Fixed Expenses: ${formatINR(profile.fixedExpenses)} | Variable Expenses: ${formatINR(profile.variableExpenses)} (Total Expenses: ${formatINR(profile.fixedExpenses + profile.variableExpenses)})
- Monthly EMIs: ${formatINR(profile.existingEmis)}
- Monthly Disposable Surplus: ${formatINR(health.disposableIncome)} (Savings Rate: ${health.savingsPercentage}%)
- Debt-to-Income Ratio: ${health.debtToIncomeRatio}%
- Emergency Fund: ${formatINR(profile.emergencyFund)} (~${health.emergencyFundMonths} months coverage)
- Existing Investments: ${formatINR(profile.existingInvestments)} | Current Liquid Savings: ${formatINR(profile.currentSavings)}
- Total Outstanding Loans: ${formatINR(profile.outstandingLoans)} | Dependents: ${profile.dependents}
- Financial Health Score: ${health.overallScore}/100 (${health.grade})
- Saved Goals:
${goalLines}${
    profile.trustState
      ? `\n- REMEMBERED FROM EARLIER: the user said "${profile.trustState.fearText || "(no words given)"}" (main worry: ${profile.trustState.primaryFear}). They are considering ${formatINR(profile.trustState.amount)}, can tolerate a temporary fall of ${formatINR(profile.trustState.sleepWellInr)}, and have completed Trust Ladder steps: ${profile.trustState.completedRungs.length > 0 ? profile.trustState.completedRungs.join(", ") : "none yet"}. Be consistent with this.`
      : ""
  }`;
}

/**
 * Helper to extract Indian rupee numbers mentioned inline in a user message
 * e.g. "earn ₹1,00,000", "expenses are 30,000", "EMI is 20000", "5 lakh", "10 years"
 */
function parseRupeeToken(raw: string): number {
  const cleaned = raw.replace(/[₹,\s]/g, "").toLowerCase();
  const lakhMatch = cleaned.match(/^(\d+(?:\.\d+)?)(lakh|lac|l)$/);
  if (lakhMatch) return Number(lakhMatch[1]) * 100000;
  const crMatch = cleaned.match(/^(\d+(?:\.\d+)?)(crore|cr)$/);
  if (crMatch) return Number(crMatch[1]) * 10000000;
  const kMatch = cleaned.match(/^(\d+(?:\.\d+)?)k$/);
  if (kMatch) return Number(kMatch[1]) * 1000;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function extractInlineNumbers(message: string) {
  const incomeMatch = message.match(
    /(?:earn|income|salary|make|take[- ]?home)[^0-9₹]{0,20}(₹?\s*[\d,]+(?:\.\d+)?(?:\s*(?:lakh|lac|crore|cr|k))?)/i
  );
  const expenseMatch = message.match(
    /(?:expense|expenses|spend|spending)[^0-9₹]{0,20}(₹?\s*[\d,]+(?:\.\d+)?(?:\s*(?:lakh|lac|crore|cr|k))?)/i
  );
  const emiMatch = message.match(
    /(?:emi|emis|loan payment)[^0-9₹]{0,20}(₹?\s*[\d,]+(?:\.\d+)?(?:\s*(?:lakh|lac|crore|cr|k))?)/i
  );
  const sipMatch = message.match(
    /(?:sip|invest|investing|monthly)[^0-9₹]{0,20}(₹?\s*[\d,]+(?:\.\d+)?(?:\s*(?:lakh|lac|crore|cr|k))?)/i
  );
  const loanMatch = message.match(
    /(?:loan(?:\s+of)?|borrow|mortgage)[^0-9₹]{0,20}(₹?\s*[\d,]+(?:\.\d+)?(?:\s*(?:lakh|lac|crore|cr|k))?)/i
  );
  const yearsMatch = message.match(/(\d+(?:\.\d+)?)\s*(?:years?|yrs?)/i);
  const rateMatch = message.match(/(\d+(?:\.\d+)?)\s*%/i);

  return {
    income: incomeMatch ? parseRupeeToken(incomeMatch[1]) : null,
    expenses: expenseMatch ? parseRupeeToken(expenseMatch[1]) : null,
    emi: emiMatch ? parseRupeeToken(emiMatch[1]) : null,
    sipAmount: sipMatch ? parseRupeeToken(sipMatch[1]) : null,
    loanAmount: loanMatch ? parseRupeeToken(loanMatch[1]) : null,
    years: yearsMatch ? Number(yearsMatch[1]) : null,
    rate: rateMatch ? Number(rateMatch[1]) : null,
  };
}

/**
 * Deterministic Local RAG + Tool-Calling Educational Response Engine.
 * Runs when OPENAI_API_KEY is not configured, transparently providing grounded calculations & SEBI/RBI/AMFI citations.
 */
async function generateLocalRagDemoResponse(params: {
  userId: string;
  message: string;
  profile: FinancialProfileRecord | null;
  goals: GoalRecord[];
  includeProfileContext: boolean;
}): Promise<{
  content: string;
  citations: CitationItem[];
  toolCalls: ToolExecutionSummary[];
}> {
  const { userId, message, profile, goals, includeProfileContext } = params;
  const lower = message.toLowerCase();
  const parsed = extractInlineNumbers(message);
  const citations: CitationItem[] = [];
  const toolCalls: ToolExecutionSummary[] = [];

  // Always retrieve top relevant grounded RAG sources
  const rag = await searchFinancialKnowledge({ query: message, topK: 3 });
  citations.push(...rag.results);

  const sections: string[] = [];

  // Scenario MCP: Trigger live Paytm MCP Agent Workflows when user asks about auditing SIPs, switching/rebalancing, idle cash, spending leaks, or loan-vs-SIP optimization
  const mcpIntent: string | null =
    /audit|rebalanc|switch|fee drag|overlap|direct plan|regular plan|mcp/i.test(lower)
      ? "paytm_audit_sip_portfolio"
      : /idle cash|sweep|park my savings|savings account/i.test(lower)
        ? "paytm_scan_idle_cash_leak"
        : /prepay|loan vs sip|pay off.*loan|debt avalanche/i.test(lower)
          ? "paytm_optimize_loan_vs_sip"
          : /autopay|autopilot|salary day|automate/i.test(lower)
            ? "paytm_build_salary_autopilot"
            : /leak|subscription|lifestyle spend|cut expense/i.test(lower)
              ? "paytm_detect_spending_leaks"
              : null;

  // Scenario Trust: the user is expressing fear or distrust about investing.
  const isFear =
    /scared|afraid|fear|worried|nervous|sink|lose (?:my|all|every)|is it safe|risky|fraud|scam|cheat|trust|locked|stuck|\bdar+\b|doob|\bdub\b|nuksan|ghata|dhokha|bharosa|fas jay|डर|डूब|नुकसान|धोखा|भरोसा|फंस/i.test(
      message
    );

  if (isFear) {
    const plan = await buildTrustPlan(userId, {
      fearText: message,
      amount: parsed.sipAmount ?? undefined,
    });
    const next = plan.ladder.find((r) => r.status === "current");
    const eq1 = plan.equityOnlyRisk[0];
    const eq7 = plan.equityOnlyRisk.find((r) => r.years === 7) || eq1;
    toolCalls.push({
      toolName: "build_trust_plan",
      label: "Trust Engine (fear classifier + Monte Carlo risk)",
      inputs: plan.inputs,
      outputs: {
        mainWorry: plan.fear.ranked[0].label,
        comfortMix: `${plan.sleepWell.equityPct}% index / ${plan.sleepWell.debtPct}% debt`,
        badCaseYearOneFall: formatINR(plan.sleepWell.badCaseDipInr),
        nextStep: next ? `Step ${next.rung}: ${next.title}` : "All steps complete",
      },
    });

    sections.push(
      `### What I am hearing: "${plan.fear.ranked[0].label}"\n` +
        `That is a reasonable worry, and I will not tell you it cannot happen. Here is what the numbers say for your own amount.`
    );
    sections.push(
      plan.reassurances
        .slice(0, 2)
        .map((r) => `### ${r.title}\n${r.body}\n\n*Source: ${r.source}*`)
        .join("\n\n")
    );
    sections.push(
      `### The honest downside for ${formatINR(plan.inputs.amount)}\n` +
        `- **All in equity, after 1 year:** ends below what you put in in **${eq1.lossChancePct}%** of 2,000 simulated futures.\n` +
        `- **All in equity, after 7 years:** **${eq7.lossChancePct}%**.\n` +
        `- **At a mix sized to your comfort limit of ${formatINR(plan.inputs.sleepWellInr)}** (${plan.sleepWell.equityPct}% index fund, ${plan.sleepWell.debtPct}% debt fund): bad-case temporary fall in year one is about **${formatINR(plan.sleepWell.badCaseDipInr)}**.\n\n` +
        `*Simulated from stated assumptions, not a prediction.*`
    );
    if (next) {
      sections.push(
        `### Your next small step (Step ${next.rung} of 4): ${next.title}\n` +
          `${next.why}\n\n**How you get out:** ${next.exitRule}\n\n` +
          `Open **Trust Ladder** in the left sidebar to review and approve it. Nothing happens until you do.`
      );
    }
  }

  if (mcpIntent) {
    const analysis = (await executeDeterministicTool(
      "run_paytm_mcp_workflow",
      { toolName: mcpIntent },
      citations,
      toolCalls,
      userId
    )) as Awaited<ReturnType<typeof callMcpTool>>;

    sections.push(
      `### MCP Agent Analysis: ${analysis.headline}\n` +
        analysis.findings.map((f) => `- ${f}`).join("\n")
    );
    sections.push(
      `### Proposed 1-Click Action (Requires Your Approval in AI Autopilot)\n` +
        `**${analysis.proposedAction.label}:** ${analysis.proposedAction.description}\n\n` +
        `**Built-In Safety Checks:**\n` +
        analysis.proposedAction.safetyChecks.map((s) => `- ${s}`).join("\n") +
        `\n\nOpen **AI Autopilot (MCP)** in the left sidebar to review the live JSON-RPC 2.0 payload and approve or decline this action.`
    );
  }

  // Scenario A: Income / Expenses / EMI / Surplus / Budgeting query
  const isBudgetOrSurplus =
    parsed.income !== null ||
    /surplus|remaining|budget|plan my|how should i (?:plan|manage|allocate|save)|salary|health score|my finance|my profile/i.test(
      lower
    );

  if (isBudgetOrSurplus) {
    const monthlyIncome = parsed.income ?? (includeProfileContext ? profile?.monthlyIncome ?? 0 : 0);
    const fixedExpenses =
      parsed.expenses !== null
        ? parsed.expenses
        : includeProfileContext
          ? profile?.fixedExpenses ?? 0
          : 0;
    const variableExpenses =
      parsed.expenses !== null ? 0 : includeProfileContext ? profile?.variableExpenses ?? 0 : 0;
    const existingEmis = parsed.emi ?? (includeProfileContext ? profile?.existingEmis ?? 0 : 0);

    if (monthlyIncome > 0) {
      const surplus = (await executeDeterministicTool(
        "calculate_monthly_surplus",
        { monthlyIncome, fixedExpenses, variableExpenses, existingEmis },
        citations,
        toolCalls
      )) as ReturnType<typeof calculateMonthlySurplus>;

      sections.push(
        `### 1. Your Deterministic Cash-Flow Breakdown\n` +
          `- **Monthly Income:** ${formatINR(surplus.monthlyIncome)}\n` +
          `- **Monthly Expenses:** ${formatINR(surplus.totalExpenses)}\n` +
          `- **Monthly EMIs:** ${formatINR(surplus.existingEmis)} (**Debt-to-Income Ratio:** ${surplus.dtiRatio}%)\n` +
          `- **Monthly Disposable Surplus:** **${formatINR(surplus.monthlySurplus)}** (**Savings Rate:** ${surplus.savingsRate}%)`
      );

      if (surplus.monthlySurplus > 0) {
        const efAllocation = Math.round(surplus.monthlySurplus * 0.3);
        const goalShortTerm = Math.round(surplus.monthlySurplus * 0.2);
        const longTermSip = Math.max(0, surplus.monthlySurplus - efAllocation - goalShortTerm);

        // Also run an illustrative SIP projection on the long-term portion
        const sipDemo = (await executeDeterministicTool(
          "calculate_sip_projection",
          {
            monthlyInvestment: longTermSip > 0 ? longTermSip : Math.round(surplus.monthlySurplus * 0.5),
            years: 10,
            annualReturnRate: 11,
          },
          citations,
          toolCalls
        )) as { totalInvested: number; estimatedWealthGained: number; estimatedFutureValue: number };

        const existingEf = includeProfileContext && profile && parsed.income === null ? profile.emergencyFund : 0;
        const efGap = Math.max(0, surplus.emergencyTarget6Months - existingEf);

        sections.push(
          `### 2. Emergency Fund Priority First\n` +
            `Based on essential monthly outflows (${formatINR(fixedExpenses + existingEmis)}/mo), a standard **3 to 6 month emergency fund** sits between **${formatINR(surplus.emergencyTarget3Months)}** and **${formatINR(surplus.emergencyTarget6Months)}**.` +
            (existingEf > 0
              ? ` Your profile currently shows **${formatINR(existingEf)}** saved in emergency reserves (${efGap > 0 ? `${formatINR(efGap)} remaining to hit 6 months` : "your 6-month target is already funded!"}).`
              : ` Prioritizing liquid, low-risk parking (savings account, sweep-in FD, or liquid funds) before high-volatility assets helps protect against unexpected income shocks.`)
        );

        sections.push(
          `### 3. Educational Framework for Your ${formatINR(surplus.monthlySurplus)} Monthly Surplus\n` +
            `One structured way learners organize a monthly surplus (adjust for your own timeline and risk comfort):\n` +
            `- **Emergency & Liquidity Buffer (~30% / ${formatINR(efAllocation)}/mo):** Until your 6-month reserve is complete.\n` +
            `- **Short-to-Medium Term Goals (~20% / ${formatINR(goalShortTerm)}/mo):** Lower-volatility options like RDs, FDs, or short-duration debt for goals within 1–3 years.\n` +
            `- **Long-Term Wealth Building (~50% / ${formatINR(longTermSip)}/mo):** Diversified market-linked options (such as equity/index SIPs) for 5+ year horizons.\n\n` +
            `**Illustrative 10-Year SIP Example:** Investing **${formatINR(longTermSip)}/month** for 10 years at an *illustrative* 11% annualized return could turn **${formatINR(sipDemo.totalInvested)}** invested into approximately **${formatINR(sipDemo.estimatedFutureValue)}** (estimated wealth gain: ${formatINR(sipDemo.estimatedWealthGained)}). *Hypothetical example only; market returns are not guaranteed.*`
        );
      } else {
        sections.push(
          `### 2. Cash-Flow Alert\n` +
            `Your combined expenses and EMIs currently equal or exceed your monthly take-home income. Focus first on auditing variable spending, pausing new EMIs, and building an initial starter emergency cushion.`
        );
      }
    }
  }

  // Scenario B: Explicit SIP / Mutual Fund Calculation Question
  // Skipped when the user is voicing a fear: a large projection there reads as a sales push.
  if (!isFear && /sip|mutual fund|compound|lumpsum/i.test(lower) && !toolCalls.some((t) => t.toolName === "calculate_sip_projection")) {
    const sipAmt = parsed.sipAmount || (includeProfileContext && profile?.monthlyInvestmentContribution ? profile.monthlyInvestmentContribution : 10000);
    const years = parsed.years || 10;
    const rate = parsed.rate || 12;

    const sip = (await executeDeterministicTool(
      "calculate_sip_projection",
      { monthlyInvestment: sipAmt, years, annualReturnRate: rate },
      citations,
      toolCalls
    )) as { totalInvested: number; estimatedWealthGained: number; estimatedFutureValue: number };

    sections.push(
      `### Illustrative SIP Projection (${formatINR(sipAmt)}/mo for ${years} Years at ${rate}% Assumed Return)\n` +
        `- **Total Amount Invested:** ${formatINR(sip.totalInvested)}\n` +
        `- **Estimated Wealth Generated:** ${formatINR(sip.estimatedWealthGained)}\n` +
        `- **Estimated Future Value:** **${formatINR(sip.estimatedFutureValue)}**\n\n` +
        `Through **Rupee Cost Averaging**, fixed monthly installments buy more units when NAVs dip and fewer when markets rally. Mutual fund investments are subject to market risks and do not guarantee returns.`
    );
  }

  // Scenario C: Loan / EMI / Prepayment Question
  if (/emi|loan|prepay|mortgage|debt/i.test(lower) && !isBudgetOrSurplus) {
    const loanAmt = parsed.loanAmount || (includeProfileContext && profile?.outstandingLoans ? profile.outstandingLoans : 1500000);
    const years = parsed.years || 10;
    const rate = parsed.rate || 9;

    const emi = (await executeDeterministicTool(
      "calculate_loan_emi",
      { loanAmount: loanAmt, annualRate: rate, tenureYears: years },
      citations,
      toolCalls
    )) as { monthlyEmi: number; totalInterest: number; totalPayment: number };

    sections.push(
      `### Reducing-Balance Loan EMI Breakdown (${formatINR(loanAmt)} at ${rate}% for ${years} Years)\n` +
        `- **Estimated Monthly EMI:** **${formatINR(emi.monthlyEmi)}**\n` +
        `- **Total Interest Payable:** ${formatINR(emi.totalInterest)}\n` +
        `- **Total Payment (Principal + Interest):** ${formatINR(emi.totalPayment)}\n\n` +
        `Early in a reducing-balance loan, most of each EMI services interest. Making even modest extra principal prepayments in the initial years reduces compounding interest substantially.`
    );
  }

  // Scenario D: Inflation Question
  if (/inflation|purchasing power|future cost/i.test(lower)) {
    const cost = parsed.sipAmount || parsed.expenses || 100000;
    const years = parsed.years || 10;
    const rate = parsed.rate || 6;
    const inf = (await executeDeterministicTool(
      "calculate_inflation_impact",
      { currentCost: cost, annualInflationRate: rate, years },
      citations,
      toolCalls
    )) as { futureCost: number; purchasingPowerOfTodayAmount: number; costIncreasePercent: number };

    sections.push(
      `### Inflation Impact Calculation (${rate}% Annual Inflation over ${years} Years)\n` +
        `- **Today's Cost:** ${formatINR(cost)}\n` +
        `- **Estimated Future Cost:** **${formatINR(inf.futureCost)}** (+${inf.costIncreasePercent}%)\n` +
        `- **Future Purchasing Power of ${formatINR(cost)} Held Idle:** ${formatINR(inf.purchasingPowerOfTodayAmount)}`
    );
  }

  // Include active user goals context if relevant
  if (includeProfileContext && goals.length > 0 && /goal|plan|save|profile|my|retire|house|car|emergency/i.test(lower)) {
    const topGoals = goals.slice(0, 3).map(calculateGoalMetrics);
    const lines = topGoals.map(
      (g) =>
        `- **${g.name}**: ${g.progressPercentage}% funded (${formatINR(g.currentSaved)} / ${formatINR(g.targetAmount)}) | Status: *${g.status}* (required ${formatINR(g.requiredMonthlySavings)}/mo vs. current ${formatINR(g.monthlyContribution)}/mo)`
    );
    sections.push(`### Connected to Your Saved Goals\n${lines.join("\n")}`);
  }

  // Always ground the explanation with retrieved RAG educational insights
  if (citations.length > 0) {
    const primary = citations[0];
    const secondary = citations[1];
    sections.push(
      `### Grounded Financial Education Concepts\n` +
        `**${primary.title}** (*${primary.source}*): ${primary.excerpt}` +
        (secondary ? `\n\n**${secondary.title}** (*${secondary.source}*): ${secondary.excerpt}` : "")
    );
  }

  sections.push(
    `### Practical Next Steps\n` +
      `1. Verify or refine your numbers inside **Financial Health** and **Investment Simulator** to compare multiple scenarios.\n` +
      `2. Review your **Financial Goals** monthly contributions so high-priority milestones stay on schedule.\n` +
      `3. *Educational Note:* WealthWise provides financial education and deterministic calculations, not personalized SEBI-registered investment advice. Market-linked investments carry risk and returns are never guaranteed.`
  );

  return {
    content: sections.join("\n\n"),
    citations,
    toolCalls,
  };
}

export async function runAIAssistantTurn(params: {
  userId: string;
  sessionId?: string;
  message: string;
  includeProfileContext: boolean;
}): Promise<{
  sessionId: string;
  userMessage: ChatMessageRecord;
  assistantMessage: ChatMessageRecord;
  mode: "openai" | "demo-rag";
}> {
  const { userId, message, includeProfileContext } = params;

  // Resolve or create chat session
  let sessionId = params.sessionId;
  if (!sessionId) {
    const title = message.length > 52 ? `${message.slice(0, 52)}...` : message;
    const session = await db.createChatSession(userId, title);
    sessionId = session._id;
  } else {
    await db.touchChatSession(userId, sessionId);
  }

  // Persist user message immediately
  const userMessage = await db.createChatMessage({
    sessionId,
    userId,
    role: "user",
    content: message,
  });

  // Load financial profile, goals, and recent session history for multi-turn context
  const [profile, goals, history] = await Promise.all([
    includeProfileContext ? db.getFinancialProfile(userId) : Promise.resolve(null),
    includeProfileContext ? db.listGoals(userId) : Promise.resolve([]),
    db.listChatMessages(userId, sessionId),
  ]);

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  const collectedCitations: CitationItem[] = [];
  const collectedTools: ToolExecutionSummary[] = [];

  if (apiKey) {
    try {
      const client = new OpenAI({ apiKey });
      const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

      // Pre-retrieve RAG context so OpenAI immediately benefits from SEBI/RBI/AMFI knowledge
      const preRag = await searchFinancialKnowledge({ query: message, topK: 3 });
      collectedCitations.push(...preRag.results);

      const ragBlock = preRag.results
        .map((r, i) => `[Source ${i + 1}: ${r.title} (${r.source})]\n${r.excerpt}`)
        .join("\n\n");

      const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "system",
          content: `${includeProfileContext ? buildUserFinancialContext(profile, goals) : "Profile context sharing disabled by user."}\n\nRETRIEVED EDUCATIONAL KNOWLEDGE (RAG):\n${ragBlock}`,
        },
        ...history.slice(-10).map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
      ];

      let response = await client.chat.completions.create({
        model,
        messages,
        tools: OPENAI_TOOLS,
        tool_choice: "auto",
        temperature: 0.35,
      });

      let assistantReply = response.choices[0]?.message;
      let loops = 0;
      // Everything the model was shown; its figures must trace back to this.
      const evidence: unknown[] = [messages[1].content, message, history.slice(-10).map((m) => m.content)];

      while (assistantReply?.tool_calls && assistantReply.tool_calls.length > 0 && loops < 4) {
        loops++;
        messages.push(assistantReply);

        for (const call of assistantReply.tool_calls) {
          let parsedArgs: Record<string, unknown> = {};
          try {
            parsedArgs = JSON.parse(call.function.arguments || "{}") as Record<string, unknown>;
          } catch {
            parsedArgs = {};
          }
          const result = await executeDeterministicTool(
            call.function.name,
            parsedArgs,
            collectedCitations,
            collectedTools,
            userId
          );
          evidence.push(result);
          messages.push({
            role: "tool",
            tool_call_id: call.id,
            content: JSON.stringify(result),
          });
        }

        response = await client.chat.completions.create({
          model,
          messages,
          tools: OPENAI_TOOLS,
          tool_choice: "auto",
          temperature: 0.35,
        });
        assistantReply = response.choices[0]?.message;
      }

      let finalText =
        assistantReply?.content?.trim() ||
        "I could not generate a complete response right now. Please try rephrasing your financial question.";

      // Grounding check: flag any figure the model wrote that no tool or source produced.
      const verification = verifyNumbers(finalText, evidence);
      if (verification.unverified.length > 0) {
        finalText += `\n\n*Check before relying on these: ${verification.unverified.join(", ")} could not be traced to a calculator or source.*`;
      }

      const assistantMessage = await db.createChatMessage({
        sessionId,
        userId,
        role: "assistant",
        content: finalText,
        citations: collectedCitations,
        toolCalls: collectedTools,
        mode: "openai",
        verification,
      });

      return { sessionId, userMessage, assistantMessage, mode: "openai" };
    } catch {
      // Gracefully fall back to transparent Local RAG Demo Mode if OpenAI key is invalid or unreachable
    }
  }

  const demo = await generateLocalRagDemoResponse({
    userId,
    message,
    profile,
    goals,
    includeProfileContext,
  });

  const assistantMessage = await db.createChatMessage({
    sessionId,
    userId,
    role: "assistant",
    content: demo.content,
    citations: demo.citations,
    toolCalls: demo.toolCalls,
    mode: "demo-rag",
  });

  return { sessionId, userMessage, assistantMessage, mode: "demo-rag" };
}
