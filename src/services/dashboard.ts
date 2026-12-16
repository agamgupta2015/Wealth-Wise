import { db } from "@/lib/db";
import { DashboardSummary, FinancialTransactionRecord } from "@/types";
import { assessFinancialHealth } from "./financial-health";
import { calculateGoalMetrics } from "./calculators";
import { formatINR } from "@/utils/format";

const ALLOCATION_COLORS = [
  "#00BAF2",
  "#002970",
  "#059669",
  "#F59E0B",
  "#6366F1",
  "#0284C7",
  "#E11D48",
  "#0D9488",
];

function buildMonthlyCashflow(
  transactions: FinancialTransactionRecord[],
  fallbackProfile: { monthlyIncome: number; fixedExpenses: number; variableExpenses: number; existingEmis: number } | null
) {
  const now = new Date();
  const buckets = new Map<
    string,
    { label: string; income: number; expenses: number; emi: number; investment: number }
  >();

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
    buckets.set(key, { label, income: 0, expenses: 0, emi: 0, investment: 0 });
  }

  let matchedCount = 0;
  for (const tx of transactions) {
    const d = new Date(tx.date);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const bucket = buckets.get(key);
    if (!bucket) continue;
    matchedCount++;
    if (tx.type === "income") bucket.income += tx.amount;
    else if (tx.type === "expense") bucket.expenses += tx.amount;
    else if (tx.type === "emi") bucket.emi += tx.amount;
    else if (tx.type === "investment") bucket.investment += tx.amount;
  }

  // If user has no transactions yet, project baseline from their entered Financial Profile
  if (matchedCount === 0 && fallbackProfile && fallbackProfile.monthlyIncome > 0) {
    const entries = Array.from(buckets.values());
    const last = entries[entries.length - 1];
    if (last) {
      last.income = fallbackProfile.monthlyIncome;
      last.expenses = fallbackProfile.fixedExpenses + fallbackProfile.variableExpenses;
      last.emi = fallbackProfile.existingEmis;
    }
  }

  return Array.from(buckets.values()).map((b) => ({
    month: b.label,
    income: Math.round(b.income),
    expenses: Math.round(b.expenses),
    emi: Math.round(b.emi),
    savings: Math.round(Math.max(0, b.income - b.expenses - b.emi)),
  }));
}

export async function getDashboardSummary(userId: string): Promise<DashboardSummary> {
  const [profile, transactions, goals, investments, loans, databaseMode] = await Promise.all([
    db.getFinancialProfile(userId),
    db.listTransactions(userId),
    db.listGoals(userId),
    db.listInvestments(userId),
    db.listLoans(userId),
    db.getMode(),
  ]);

  // Compute investment and loan totals dynamically from collections, falling back to profile values
  const investmentsTotal =
    investments.length > 0
      ? investments.reduce((sum, item) => sum + item.currentValue, 0)
      : profile?.existingInvestments ?? 0;

  const monthlySipTotal =
    investments.length > 0
      ? investments.reduce((sum, item) => sum + item.monthlySip, 0)
      : profile?.monthlyInvestmentContribution ?? 0;

  const loansTotal =
    loans.length > 0
      ? loans.reduce((sum, item) => sum + item.outstandingBalance, 0)
      : profile?.outstandingLoans ?? 0;

  const monthlyEmiFromLoans =
    loans.length > 0 ? loans.reduce((sum, item) => sum + item.monthlyEmi, 0) : 0;

  const monthlyIncome = profile?.monthlyIncome ?? 0;
  const fixedExpenses = profile?.fixedExpenses ?? 0;
  const variableExpenses = profile?.variableExpenses ?? 0;
  const monthlyExpenses = fixedExpenses + variableExpenses;
  const monthlyEmi = profile?.existingEmis ?? monthlyEmiFromLoans;
  const emergencyFund = profile?.emergencyFund ?? 0;
  const currentSavings = profile?.currentSavings ?? 0;

  const health = assessFinancialHealth({
    monthlyIncome,
    fixedExpenses,
    variableExpenses,
    existingEmis: monthlyEmi,
    currentSavings,
    existingInvestments: investmentsTotal,
    outstandingLoans: loansTotal,
    emergencyFund,
    dependents: profile?.dependents ?? 0,
    monthlyInvestmentContribution: monthlySipTotal,
  });

  // Investment Allocation Chart Data
  const allocMap = new Map<string, number>();
  for (const inv of investments) {
    allocMap.set(inv.category, (allocMap.get(inv.category) || 0) + inv.currentValue);
  }
  const allocTotal = Array.from(allocMap.values()).reduce((a, b) => a + b, 0);
  const investmentAllocation = Array.from(allocMap.entries()).map(([name, value], idx) => ({
    name,
    value: Math.round(value),
    percentage: allocTotal > 0 ? Number(((value / allocTotal) * 100).toFixed(1)) : 0,
    color: ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length],
  }));

  const enrichedGoals = goals.map(calculateGoalMetrics);
  const incomeVsExpense = buildMonthlyCashflow(transactions, profile);

  // Personalized Data-Driven Insights (zero hardcoded fake numbers)
  const insights: DashboardSummary["insights"] = [];

  if (!profile || monthlyIncome === 0) {
    insights.push({
      id: "setup-profile",
      type: "info",
      title: "Complete your Financial Health Profile",
      description:
        "Add your monthly income, expenses, EMIs, and savings to unlock personalized health scoring and AI surplus planning.",
    });
  } else {
    if (health.savingsPercentage >= 25) {
      insights.push({
        id: "strong-savings",
        type: "positive",
        title: "Strong Monthly Savings Momentum",
        description: `You retain ${health.savingsPercentage}% (${formatINR(health.disposableIncome)}/mo) after expenses and EMIs, exceeding the classic 20% savings benchmark.`,
        metric: `${health.savingsPercentage}%`,
      });
    } else if (health.savingsPercentage < 15) {
      insights.push({
        id: "low-savings",
        type: "warning",
        title: "Savings Rate Below 20% Benchmark",
        description: `Your monthly surplus is ${formatINR(health.disposableIncome)} (${health.savingsPercentage}%). Auditing variable expenses (${formatINR(variableExpenses)}/mo) could free up cash for goals.`,
        metric: `${health.savingsPercentage}%`,
      });
    }

    if (health.emergencyFundMonths < 6) {
      const gap = Math.max(0, Math.round((fixedExpenses + monthlyEmi + variableExpenses * 0.4) * 6 - emergencyFund));
      insights.push({
        id: "emergency-gap",
        type: "warning",
        title: "Strengthen Your 6-Month Emergency Buffer",
        description: `Your emergency fund covers ${health.emergencyFundMonths} months of core outflows. Adding ${formatINR(gap)} in liquid reserves reaches a full 6-month shield.`,
        metric: `${health.emergencyFundMonths} mos`,
      });
    } else {
      insights.push({
        id: "emergency-ready",
        type: "positive",
        title: "Emergency Reserve Well-Funded",
        description: `Your ${formatINR(emergencyFund)} emergency corpus covers ${health.emergencyFundMonths} months of essential costs, protecting your long-term investments from unexpected shocks.`,
        metric: `${health.emergencyFundMonths} mos`,
      });
    }

    if (health.debtToIncomeRatio > 30) {
      insights.push({
        id: "high-dti",
        type: "warning",
        title: "Elevated EMI-to-Income Ratio",
        description: `EMIs take up ${health.debtToIncomeRatio}% of monthly income. Use the Loan Prepayment Simulator to explore interest savings from extra principal payments.`,
        metric: `${health.debtToIncomeRatio}% DTI`,
      });
    }

    const behindGoals = enrichedGoals.filter((g) => g.status === "Behind Schedule");
    if (behindGoals.length > 0) {
      const top = behindGoals[0];
      insights.push({
        id: "goal-gap",
        type: "info",
        title: `Goal Attention: ${top.name}`,
        description: `At ${formatINR(top.monthlyContribution)}/mo, this goal is behind target date. Stepping up to ${formatINR(top.requiredMonthlySavings)}/mo brings it back on schedule.`,
        metric: `${top.progressPercentage}%`,
      });
    }
  }

  const aiMode = process.env.OPENAI_API_KEY?.trim() ? "openai" : "demo-rag";
  const vectorMode = process.env.CHROMA_URL?.trim()
    ? "chromadb"
    : process.env.OPENAI_API_KEY?.trim()
      ? "mongodb-embeddings"
      : "local-rag";

  const netWorth = currentSavings + investmentsTotal + emergencyFund - loansTotal;

  return {
    profile,
    metrics: {
      monthlyIncome,
      monthlyExpenses,
      totalOutstandingLoans: loansTotal,
      monthlyEmi,
      monthlySavings: health.disposableIncome,
      currentInvestments: investmentsTotal,
      monthlySavingsRate: health.savingsPercentage,
      financialHealthScore: health.overallScore,
      healthGrade: health.grade,
      emergencyFundMonths: health.emergencyFundMonths,
      netWorth,
    },
    health,
    incomeVsExpense,
    investmentAllocation,
    goals: enrichedGoals,
    recentTransactions: transactions.slice(0, 6),
    insights,
    systemStatus: {
      databaseMode,
      aiMode,
      vectorMode,
    },
  };
}
