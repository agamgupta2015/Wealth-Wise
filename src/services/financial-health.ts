import { FinancialHealthIndicator, FinancialHealthResult } from "@/types";
import { formatINR } from "@/utils/format";

export interface FinancialHealthInput {
  monthlyIncome: number;
  fixedExpenses: number;
  variableExpenses: number;
  existingEmis: number;
  currentSavings: number;
  existingInvestments: number;
  outstandingLoans: number;
  emergencyFund: number;
  dependents?: number;
  monthlyInvestmentContribution?: number;
}

/**
 * Transparent, deterministic 100-point Financial Health Assessment Engine.
 * Never delegates calculations to an LLM.
 *
 * Scoring Weights (Total = 100):
 *  1. Savings Rate                 -> 25 points
 *  2. Debt-to-Income Ratio (DTI)   -> 25 points
 *  3. Emergency Fund Coverage      -> 25 points
 *  4. Investment-to-Income Ratio   -> 15 points
 *  5. Net Asset Cushion            -> 10 points
 */
export function assessFinancialHealth(input: FinancialHealthInput): FinancialHealthResult {
  const monthlyIncome = Math.max(0, input.monthlyIncome);
  const fixedExpenses = Math.max(0, input.fixedExpenses);
  const variableExpenses = Math.max(0, input.variableExpenses);
  const existingEmis = Math.max(0, input.existingEmis);
  const currentSavings = Math.max(0, input.currentSavings);
  const existingInvestments = Math.max(0, input.existingInvestments);
  const outstandingLoans = Math.max(0, input.outstandingLoans);
  const emergencyFund = Math.max(0, input.emergencyFund);
  const dependents = Math.max(0, input.dependents ?? 0);
  const monthlyInvest = Math.max(0, input.monthlyInvestmentContribution ?? 0);

  const totalExpenses = fixedExpenses + variableExpenses;
  const totalMonthlyOutflow = totalExpenses + existingEmis;
  const disposableIncome = monthlyIncome - totalMonthlyOutflow;

  const savingsPercentage =
    monthlyIncome > 0 ? Number(((disposableIncome / monthlyIncome) * 100).toFixed(1)) : 0;
  const debtToIncomeRatio =
    monthlyIncome > 0 ? Number(((existingEmis / monthlyIncome) * 100).toFixed(1)) : 0;

  // Essential monthly obligations for emergency reserve calculation
  const essentialMonthlyNeed = Math.max(1, fixedExpenses + existingEmis + variableExpenses * 0.4);
  const emergencyFundMonths =
    totalMonthlyOutflow > 0 ? Number((emergencyFund / essentialMonthlyNeed).toFixed(1)) : 0;

  // Recommended target months adjusts for dependents (6 months baseline, +1 month per dependent up to 9)
  const targetEmergencyMonths = Math.min(9, 6 + (dependents > 0 ? Math.min(3, dependents) : 0));

  // Investment-to-Income Ratio: monthly investing % OR annualized corpus equivalent if monthly contribution not explicitly entered
  const annualIncome = monthlyIncome * 12;
  const monthlyInvestRate = monthlyIncome > 0 ? (monthlyInvest / monthlyIncome) * 100 : 0;
  const corpusToAnnualIncomePct =
    annualIncome > 0 ? (existingInvestments / annualIncome) * 100 : 0;
  const investmentToIncomeRatio = Number(
    (monthlyInvestRate > 0 ? monthlyInvestRate : Math.min(100, corpusToAnnualIncomePct / 4)).toFixed(1)
  );

  // 1. Savings Rate Score (Max 25)
  let savingsScore = 0;
  let savingsStatus: FinancialHealthIndicator["status"] = "Critical";
  if (monthlyIncome > 0) {
    if (savingsPercentage >= 30) {
      savingsScore = 25;
      savingsStatus = "Healthy";
    } else if (savingsPercentage >= 20) {
      savingsScore = Math.round(19 + ((savingsPercentage - 20) / 10) * 6);
      savingsStatus = "Healthy";
    } else if (savingsPercentage >= 10) {
      savingsScore = Math.round(10 + ((savingsPercentage - 10) / 10) * 9);
      savingsStatus = "Needs Attention";
    } else if (savingsPercentage > 0) {
      savingsScore = Math.round((savingsPercentage / 10) * 10);
      savingsStatus = "Critical";
    }
  }

  // 2. Debt-to-Income Score (Max 25)
  let dtiScore = 0;
  let dtiStatus: FinancialHealthIndicator["status"] = "Critical";
  if (monthlyIncome > 0) {
    if (debtToIncomeRatio <= 15) {
      dtiScore = 25;
      dtiStatus = "Healthy";
    } else if (debtToIncomeRatio <= 25) {
      dtiScore = Math.round(25 - ((debtToIncomeRatio - 15) / 10) * 5);
      dtiStatus = "Healthy";
    } else if (debtToIncomeRatio <= 35) {
      dtiScore = Math.round(20 - ((debtToIncomeRatio - 25) / 10) * 8);
      dtiStatus = "Needs Attention";
    } else if (debtToIncomeRatio <= 50) {
      dtiScore = Math.round(12 - ((debtToIncomeRatio - 35) / 15) * 9);
      dtiStatus = "Critical";
    } else {
      dtiScore = 2;
      dtiStatus = "Critical";
    }
  }

  // 3. Emergency Fund Coverage Score (Max 25)
  let efScore = 0;
  let efStatus: FinancialHealthIndicator["status"] = "Critical";
  if (emergencyFundMonths >= targetEmergencyMonths) {
    efScore = 25;
    efStatus = "Healthy";
  } else if (emergencyFundMonths >= targetEmergencyMonths * 0.65) {
    efScore = Math.round(16 + ((emergencyFundMonths - targetEmergencyMonths * 0.65) / (targetEmergencyMonths * 0.35)) * 9);
    efStatus = "Needs Attention";
  } else if (emergencyFundMonths >= 2) {
    efScore = Math.round(8 + ((emergencyFundMonths - 2) / Math.max(1, targetEmergencyMonths * 0.65 - 2)) * 8);
    efStatus = "Needs Attention";
  } else {
    efScore = Math.round((emergencyFundMonths / 2) * 8);
    efStatus = "Critical";
  }

  // 4. Investment-to-Income Score (Max 15)
  let invScore = 0;
  let invStatus: FinancialHealthIndicator["status"] = "Critical";
  if (monthlyIncome > 0) {
    const effectiveRatio = Math.max(monthlyInvestRate, corpusToAnnualIncomePct / 5);
    if (effectiveRatio >= 20) {
      invScore = 15;
      invStatus = "Healthy";
    } else if (effectiveRatio >= 12) {
      invScore = Math.round(10 + ((effectiveRatio - 12) / 8) * 5);
      invStatus = "Healthy";
    } else if (effectiveRatio >= 5) {
      invScore = Math.round(5 + ((effectiveRatio - 5) / 7) * 5);
      invStatus = "Needs Attention";
    } else {
      invScore = Math.round((effectiveRatio / 5) * 5);
      invStatus = "Critical";
    }
  }

  // 5. Net Asset Cushion (Max 10)
  const totalLiquidAndInvested = currentSavings + existingInvestments + emergencyFund;
  const assetToDebtRatio =
    outstandingLoans > 0
      ? Number((totalLiquidAndInvested / outstandingLoans).toFixed(2))
      : totalLiquidAndInvested > 0
        ? 2
        : 0;

  let cushionScore = 0;
  let cushionStatus: FinancialHealthIndicator["status"] = "Needs Attention";
  if (outstandingLoans === 0 && totalLiquidAndInvested > 0) {
    cushionScore = 10;
    cushionStatus = "Healthy";
  } else if (assetToDebtRatio >= 1.0) {
    cushionScore = 10;
    cushionStatus = "Healthy";
  } else if (assetToDebtRatio >= 0.5) {
    cushionScore = Math.round(5 + ((assetToDebtRatio - 0.5) / 0.5) * 5);
    cushionStatus = "Needs Attention";
  } else {
    cushionScore = Math.round((assetToDebtRatio / 0.5) * 5);
    cushionStatus = "Critical";
  }

  const overallScore = Math.min(100, Math.max(0, savingsScore + dtiScore + efScore + invScore + cushionScore));

  const grade: FinancialHealthResult["grade"] =
    overallScore >= 80
      ? "Excellent"
      : overallScore >= 65
        ? "Good"
        : overallScore >= 45
          ? "Fair"
          : "Needs Improvement";

  const indicators: FinancialHealthIndicator[] = [
    {
      id: "savings-rate",
      label: "Monthly Savings Rate",
      value: savingsPercentage,
      formattedValue: `${savingsPercentage}%`,
      target: "≥ 20% of income",
      score: savingsScore,
      maxScore: 25,
      status: savingsStatus,
      explanation: `Disposable surplus of ${formatINR(disposableIncome)}/month after expenses (${formatINR(totalExpenses)}) and EMIs (${formatINR(existingEmis)}).`,
      suggestion:
        savingsPercentage < 20
          ? "Review variable expenses and automate a fixed transfer on salary day to gradually lift your savings rate toward 20–30%."
          : "Strong monthly surplus discipline. Ensure surplus cash is purposefully routed into emergency reserves or goal-aligned investments.",
    },
    {
      id: "dti-ratio",
      label: "Debt-to-Income (DTI) Ratio",
      value: debtToIncomeRatio,
      formattedValue: `${debtToIncomeRatio}%`,
      target: "≤ 30% of income",
      score: dtiScore,
      maxScore: 25,
      status: dtiStatus,
      explanation: `Existing EMIs of ${formatINR(existingEmis)} account for ${debtToIncomeRatio}% of monthly take-home income.`,
      suggestion:
        debtToIncomeRatio > 30
          ? "Consider avoiding new EMI commitments and explore making periodic principal prepayments on highest-interest loans first."
          : "Your EMI burden sits comfortably within prudent personal finance thresholds.",
    },
    {
      id: "emergency-fund",
      label: "Emergency Fund Coverage",
      value: emergencyFundMonths,
      formattedValue: `${emergencyFundMonths} mos`,
      target: `≥ ${targetEmergencyMonths} months`,
      score: efScore,
      maxScore: 25,
      status: efStatus,
      explanation: `Your ${formatINR(emergencyFund)} emergency reserve covers ~${emergencyFundMonths} months of essential outflows (${formatINR(essentialMonthlyNeed)}/mo).`,
      suggestion:
        emergencyFundMonths < targetEmergencyMonths
          ? `Build an additional ${formatINR(Math.max(0, Math.round(essentialMonthlyNeed * targetEmergencyMonths - emergencyFund)))} in liquid, low-risk savings before taking high market risk.`
          : "Solid contingency buffer. Keep it accessible in high-liquidity accounts or short-term liquid instruments.",
    },
    {
      id: "investment-ratio",
      label: "Investment-to-Income Ratio",
      value: investmentToIncomeRatio,
      formattedValue: `${investmentToIncomeRatio}%`,
      target: "≥ 15% of income",
      score: invScore,
      maxScore: 15,
      status: invStatus,
      explanation: `Current invested portfolio stands at ${formatINR(existingInvestments)} with ${formatINR(monthlyInvest)}/month in recurring contributions.`,
      suggestion:
        investmentToIncomeRatio < 15
          ? "Once your emergency buffer is steady, consider channeling a consistent monthly percentage into diversified long-term instruments suited to your horizon."
          : "Consistent investment allocation supports long-term inflation-beating wealth creation.",
    },
    {
      id: "asset-cushion",
      label: "Assets-to-Liabilities Cushion",
      value: assetToDebtRatio,
      formattedValue: outstandingLoans === 0 ? "Debt-Free" : `${assetToDebtRatio}x`,
      target: "≥ 1.0x coverage",
      score: cushionScore,
      maxScore: 10,
      status: cushionStatus,
      explanation: `Combined savings & investments (${formatINR(totalLiquidAndInvested)}) compared against total outstanding loans (${formatINR(outstandingLoans)}).`,
      suggestion:
        assetToDebtRatio < 1
          ? "Continue growing financial assets alongside steady loan paydown so total assets outpace outstanding debt."
          : "Your financial assets provide healthy balance-sheet resilience relative to liabilities.",
    },
  ];

  const areasForImprovement = indicators
    .filter((ind) => ind.status !== "Healthy")
    .map((ind) => `${ind.label}: currently ${ind.formattedValue} (target ${ind.target})`);

  const educationalSuggestions = indicators
    .filter((ind) => ind.status !== "Healthy")
    .map((ind) => ind.suggestion);

  if (educationalSuggestions.length === 0) {
    educationalSuggestions.push(
      "Review your asset allocation annually to ensure risk matches your goal timelines.",
      "Consider exploring Step-Up SIPs when your income increases to stay ahead of long-term inflation.",
      "Verify adequate health insurance, term life cover (if you have dependents), and updated nominations across accounts."
    );
  }

  return {
    overallScore,
    grade,
    monthlyIncome,
    totalExpenses,
    totalEmi: existingEmis,
    disposableIncome,
    savingsPercentage,
    debtToIncomeRatio,
    emergencyFundMonths,
    investmentToIncomeRatio,
    indicators,
    areasForImprovement,
    educationalSuggestions,
  };
}
