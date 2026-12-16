import { GoalRecord } from "@/types";

export interface SIPYearPoint {
  year: number;
  invested: number;
  wealthGained: number;
  futureValue: number;
}

export interface SIPResult {
  monthlyInvestment: number;
  years: number;
  annualReturnRate: number;
  stepUpPercent: number;
  totalInvested: number;
  estimatedWealthGained: number;
  estimatedFutureValue: number;
  yearlyBreakdown: SIPYearPoint[];
  assumptions: string[];
  disclaimer: string;
}

export function calculateSIP(params: {
  monthlyInvestment: number;
  years: number;
  annualReturnRate: number;
  stepUpPercent?: number;
}): SIPResult {
  const { monthlyInvestment, years, annualReturnRate, stepUpPercent = 0 } = params;
  const totalMonths = Math.max(1, Math.round(years * 12));
  const monthlyRate = annualReturnRate / 100 / 12;

  let currentMonthly = monthlyInvestment;
  let totalInvested = 0;
  let balance = 0;
  const yearlyBreakdown: SIPYearPoint[] = [];

  for (let m = 1; m <= totalMonths; m++) {
    if (m > 1 && (m - 1) % 12 === 0 && stepUpPercent > 0) {
      currentMonthly = currentMonthly * (1 + stepUpPercent / 100);
    }
    totalInvested += currentMonthly;
    // SIP invested at beginning of month, compounded monthly
    balance = (balance + currentMonthly) * (1 + monthlyRate);

    if (m % 12 === 0 || m === totalMonths) {
      const yearNum = Math.ceil(m / 12);
      const roundedInvested = Math.round(totalInvested);
      const roundedBalance = Math.round(balance);
      yearlyBreakdown.push({
        year: yearNum,
        invested: roundedInvested,
        wealthGained: Math.max(0, roundedBalance - roundedInvested),
        futureValue: roundedBalance,
      });
    }
  }

  const finalInvested = Math.round(totalInvested);
  const finalValue = Math.round(balance);

  return {
    monthlyInvestment,
    years,
    annualReturnRate,
    stepUpPercent,
    totalInvested: finalInvested,
    estimatedWealthGained: Math.max(0, finalValue - finalInvested),
    estimatedFutureValue: finalValue,
    yearlyBreakdown,
    assumptions: [
      "Monthly installments are assumed to be invested at the start of each month.",
      `Assumed annualized return of ${annualReturnRate}% is compounded monthly (nominal rate / 12).`,
      stepUpPercent > 0
        ? `Monthly SIP steps up by ${stepUpPercent}% every 12 months.`
        : "Monthly SIP contribution remains constant throughout the tenure.",
      "Calculations exclude exit loads, expense ratio variations, and capital gains taxes.",
    ],
    disclaimer:
      "Illustrative projection only. Market-linked mutual fund returns fluctuate and are never guaranteed.",
  };
}

export interface LumpsumResult {
  principal: number;
  years: number;
  annualReturnRate: number;
  totalInvested: number;
  estimatedWealthGained: number;
  estimatedFutureValue: number;
  yearlyBreakdown: SIPYearPoint[];
  assumptions: string[];
  disclaimer: string;
}

export function calculateLumpsum(params: {
  principal: number;
  years: number;
  annualReturnRate: number;
}): LumpsumResult {
  const { principal, years, annualReturnRate } = params;
  const r = annualReturnRate / 100;
  const wholeYears = Math.max(1, Math.ceil(years));
  const yearlyBreakdown: SIPYearPoint[] = [];

  for (let y = 1; y <= wholeYears; y++) {
    const t = Math.min(y, years);
    const fv = Math.round(principal * Math.pow(1 + r, t));
    yearlyBreakdown.push({
      year: y,
      invested: Math.round(principal),
      wealthGained: Math.max(0, fv - Math.round(principal)),
      futureValue: fv,
    });
  }

  const futureValue = Math.round(principal * Math.pow(1 + r, years));
  return {
    principal,
    years,
    annualReturnRate,
    totalInvested: Math.round(principal),
    estimatedWealthGained: Math.max(0, futureValue - Math.round(principal)),
    estimatedFutureValue: futureValue,
    yearlyBreakdown,
    assumptions: [
      `Single lumpsum of ₹${principal.toLocaleString("en-IN")} compounded annually at an assumed ${annualReturnRate}%.`,
      "Taxes, inflation, and scheme expenses are not deducted.",
    ],
    disclaimer:
      "Illustrative compounding simulation only. Actual market returns vary and are not guaranteed.",
  };
}

export interface FDResult {
  principal: number;
  annualRate: number;
  years: number;
  compoundingPerYear: number;
  maturityValue: number;
  totalInterest: number;
  effectiveAnnualYield: number;
  yearlyBreakdown: Array<{ year: number; principal: number; interestEarned: number; value: number }>;
  assumptions: string[];
  disclaimer: string;
}

export function calculateFD(params: {
  principal: number;
  annualRate: number;
  years: number;
  compoundingPerYear?: number;
}): FDResult {
  const { principal, annualRate, years, compoundingPerYear = 4 } = params;
  const r = annualRate / 100;
  const n = compoundingPerYear;

  const maturityExact = principal * Math.pow(1 + r / n, n * years);
  const maturityValue = Math.round(maturityExact);
  const totalInterest = Math.max(0, maturityValue - Math.round(principal));
  const effectiveAnnualYield = Number(((Math.pow(1 + r / n, n) - 1) * 100).toFixed(2));

  const wholeYears = Math.max(1, Math.ceil(years));
  const yearlyBreakdown = [];
  for (let y = 1; y <= wholeYears; y++) {
    const t = Math.min(y, years);
    const val = Math.round(principal * Math.pow(1 + r / n, n * t));
    yearlyBreakdown.push({
      year: y,
      principal: Math.round(principal),
      interestEarned: Math.max(0, val - Math.round(principal)),
      value: val,
    });
  }

  const freqLabel =
    n === 4 ? "quarterly" : n === 12 ? "monthly" : n === 2 ? "half-yearly" : "annually";

  return {
    principal,
    annualRate,
    years,
    compoundingPerYear: n,
    maturityValue,
    totalInterest,
    effectiveAnnualYield,
    yearlyBreakdown,
    assumptions: [
      `Interest compounded ${freqLabel} (standard Indian bank FD compounding is quarterly).`,
      "Pre-tax maturity estimate; FD interest is generally taxable per your income tax slab.",
      "Eligible bank deposits are insured up to ₹5,00,000 per depositor per bank under DICGC.",
    ],
    disclaimer: "Illustrative bank deposit calculation. Actual rates and TDS rules depend on your bank.",
  };
}

export interface RDResult {
  monthlyDeposit: number;
  annualRate: number;
  years: number;
  totalDeposited: number;
  totalInterest: number;
  maturityValue: number;
  yearlyBreakdown: SIPYearPoint[];
  assumptions: string[];
  disclaimer: string;
}

export function calculateRD(params: {
  monthlyDeposit: number;
  annualRate: number;
  years: number;
}): RDResult {
  const { monthlyDeposit, annualRate, years } = params;
  const totalMonths = Math.max(1, Math.round(years * 12));
  const r = annualRate / 100;
  // Standard Indian RD formula uses quarterly compounding: each installment compounds for remaining quarters
  const quarterlyRate = r / 4;

  const computeAtMonth = (monthsElapsed: number) => {
    let maturity = 0;
    for (let k = 1; k <= monthsElapsed; k++) {
      const remainingMonths = monthsElapsed - k + 1;
      const quarters = remainingMonths / 3;
      maturity += monthlyDeposit * Math.pow(1 + quarterlyRate, quarters);
    }
    return maturity;
  };

  const yearlyBreakdown: SIPYearPoint[] = [];
  for (let m = 12; m <= totalMonths; m += 12) {
    const invested = Math.round(monthlyDeposit * m);
    const fv = Math.round(computeAtMonth(m));
    yearlyBreakdown.push({
      year: m / 12,
      invested,
      wealthGained: Math.max(0, fv - invested),
      futureValue: fv,
    });
  }
  if (totalMonths % 12 !== 0) {
    const invested = Math.round(monthlyDeposit * totalMonths);
    const fv = Math.round(computeAtMonth(totalMonths));
    yearlyBreakdown.push({
      year: Math.ceil(totalMonths / 12),
      invested,
      wealthGained: Math.max(0, fv - invested),
      futureValue: fv,
    });
  }

  const totalDeposited = Math.round(monthlyDeposit * totalMonths);
  const maturityValue = Math.round(computeAtMonth(totalMonths));

  return {
    monthlyDeposit,
    annualRate,
    years,
    totalDeposited,
    totalInterest: Math.max(0, maturityValue - totalDeposited),
    maturityValue,
    yearlyBreakdown,
    assumptions: [
      "Quarterly compounding applied to each monthly recurring installment (Indian banking convention).",
      "Pre-tax estimate; interest earned on RDs is taxable per applicable income tax slab.",
    ],
    disclaimer: "Illustrative estimate only. Check exact bank RD schedules and premature closure norms.",
  };
}

export interface InflationResult {
  currentCost: number;
  annualInflationRate: number;
  years: number;
  futureCost: number;
  purchasingPowerOfTodayAmount: number;
  costIncreasePercent: number;
  yearlyBreakdown: Array<{
    year: number;
    futureCost: number;
    todayEquivalentPower: number;
  }>;
  assumptions: string[];
  disclaimer: string;
}

export function calculateInflation(params: {
  currentCost: number;
  annualInflationRate: number;
  years: number;
}): InflationResult {
  const { currentCost, annualInflationRate, years } = params;
  const r = annualInflationRate / 100;
  const futureCost = Math.round(currentCost * Math.pow(1 + r, years));
  const purchasingPower = Math.round(currentCost / Math.pow(1 + r, years));
  const costIncreasePercent = Number((((futureCost - currentCost) / currentCost) * 100).toFixed(1));

  const wholeYears = Math.max(1, Math.ceil(years));
  const yearlyBreakdown = [];
  for (let y = 0; y <= wholeYears; y++) {
    const t = Math.min(y, years);
    yearlyBreakdown.push({
      year: y,
      futureCost: Math.round(currentCost * Math.pow(1 + r, t)),
      todayEquivalentPower: Math.round(currentCost / Math.pow(1 + r, t)),
    });
  }

  return {
    currentCost,
    annualInflationRate,
    years,
    futureCost,
    purchasingPowerOfTodayAmount: purchasingPower,
    costIncreasePercent,
    yearlyBreakdown,
    assumptions: [
      `Assumes steady average annual inflation of ${annualInflationRate}% compounded annually.`,
      "Category-specific inflation (such as healthcare or higher education) may differ from headline CPI.",
    ],
    disclaimer: "Educational purchasing-power illustration; future inflation rates are uncertain.",
  };
}

export interface EMIResult {
  loanAmount: number;
  annualRate: number;
  tenureYears: number;
  monthlyEmi: number;
  totalPayment: number;
  totalInterest: number;
  interestToPrincipalRatio: number;
  yearlySchedule: Array<{
    year: number;
    principalPaid: number;
    interestPaid: number;
    remainingBalance: number;
  }>;
  assumptions: string[];
  disclaimer: string;
}

export function calculateEMI(params: {
  loanAmount: number;
  annualRate: number;
  tenureYears: number;
}): EMIResult {
  const { loanAmount, annualRate, tenureYears } = params;
  const n = Math.max(1, Math.round(tenureYears * 12));
  const monthlyRate = annualRate / 100 / 12;

  let emiExact = 0;
  if (monthlyRate === 0) {
    emiExact = loanAmount / n;
  } else {
    const factor = Math.pow(1 + monthlyRate, n);
    emiExact = (loanAmount * monthlyRate * factor) / (factor - 1);
  }

  let balance = loanAmount;
  let totalInterestExact = 0;
  const yearlySchedule = [];
  let yearPrincipal = 0;
  let yearInterest = 0;

  for (let m = 1; m <= n; m++) {
    const interest = balance * monthlyRate;
    const principal = Math.min(balance, emiExact - interest);
    balance = Math.max(0, balance - principal);
    yearPrincipal += principal;
    yearInterest += interest;
    totalInterestExact += interest;

    if (m % 12 === 0 || m === n) {
      yearlySchedule.push({
        year: Math.ceil(m / 12),
        principalPaid: Math.round(yearPrincipal),
        interestPaid: Math.round(yearInterest),
        remainingBalance: Math.round(balance),
      });
      yearPrincipal = 0;
      yearInterest = 0;
    }
  }

  const monthlyEmi = Math.round(emiExact);
  const totalInterest = Math.round(totalInterestExact);
  const totalPayment = Math.round(loanAmount + totalInterest);

  return {
    loanAmount,
    annualRate,
    tenureYears,
    monthlyEmi,
    totalPayment,
    totalInterest,
    interestToPrincipalRatio: Number(((totalInterest / loanAmount) * 100).toFixed(1)),
    yearlySchedule,
    assumptions: [
      "Calculated on a standard monthly reducing-balance interest basis.",
      "Assumes constant interest rate throughout tenure; floating-rate loans can reset with repo changes.",
      "Excludes loan processing fees, stamp duty, or insurance charges.",
    ],
    disclaimer: "Illustrative EMI estimate. Verify exact amortization schedules with your lender.",
  };
}

export interface LoanPrepaymentResult {
  baseMonthlyEmi: number;
  originalMonths: number;
  prepaidMonths: number;
  monthsSaved: number;
  originalTotalInterest: number;
  prepaidTotalInterest: number;
  interestSaved: number;
  totalExtraPaid: number;
  yearlyComparison: Array<{
    year: number;
    originalBalance: number;
    prepaidBalance: number;
  }>;
  assumptions: string[];
  disclaimer: string;
}

export function calculateLoanPrepayment(params: {
  loanAmount: number;
  annualRate: number;
  tenureYears: number;
  extraMonthlyPayment?: number;
  annualLumpsumPrepayment?: number;
}): LoanPrepaymentResult {
  const {
    loanAmount,
    annualRate,
    tenureYears,
    extraMonthlyPayment = 0,
    annualLumpsumPrepayment = 0,
  } = params;

  const base = calculateEMI({ loanAmount, annualRate, tenureYears });
  const n = Math.max(1, Math.round(tenureYears * 12));
  const monthlyRate = annualRate / 100 / 12;
  const baseEmiExact =
    monthlyRate === 0
      ? loanAmount / n
      : (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, n)) /
        (Math.pow(1 + monthlyRate, n) - 1);

  let balance = loanAmount;
  let prepaidInterest = 0;
  let prepaidMonths = 0;
  let totalExtraPaid = 0;
  const prepaidBalanceByYear = new Map<number, number>();

  for (let m = 1; m <= n; m++) {
    if (balance <= 0.01) break;
    prepaidMonths = m;
    const interest = balance * monthlyRate;
    prepaidInterest += interest;

    let principalPay = baseEmiExact - interest + extraMonthlyPayment;
    let extraThisMonth = extraMonthlyPayment;

    if (m % 12 === 0 && annualLumpsumPrepayment > 0) {
      principalPay += annualLumpsumPrepayment;
      extraThisMonth += annualLumpsumPrepayment;
    }

    if (principalPay > balance) {
      const actualPrincipal = balance;
      const regularPrincipal = Math.max(0, baseEmiExact - interest);
      totalExtraPaid += Math.max(0, actualPrincipal - regularPrincipal);
      balance = 0;
    } else {
      balance -= principalPay;
      totalExtraPaid += extraThisMonth;
    }

    if (m % 12 === 0 || balance <= 0.01) {
      prepaidBalanceByYear.set(Math.ceil(m / 12), Math.round(balance));
    }
  }

  const totalYears = Math.ceil(n / 12);
  const yearlyComparison = [];
  for (let y = 1; y <= totalYears; y++) {
    const origEntry = base.yearlySchedule.find((s) => s.year === y);
    const origBal = origEntry ? origEntry.remainingBalance : 0;
    const prepBal = prepaidBalanceByYear.has(y)
      ? prepaidBalanceByYear.get(y)!
      : y * 12 > prepaidMonths
        ? 0
        : origBal;
    yearlyComparison.push({
      year: y,
      originalBalance: origBal,
      prepaidBalance: prepBal,
    });
  }

  const prepaidTotalInterest = Math.round(prepaidInterest);
  const interestSaved = Math.max(0, base.totalInterest - prepaidTotalInterest);

  return {
    baseMonthlyEmi: base.monthlyEmi,
    originalMonths: n,
    prepaidMonths,
    monthsSaved: Math.max(0, n - prepaidMonths),
    originalTotalInterest: base.totalInterest,
    prepaidTotalInterest,
    interestSaved,
    totalExtraPaid: Math.round(totalExtraPaid),
    yearlyComparison,
    assumptions: [
      "Extra payments directly reduce outstanding principal while keeping the base EMI unchanged (tenure-reduction option).",
      "Assumes zero prepayment penalty (as per RBI norms for individual floating-rate home loans).",
    ],
    disclaimer:
      "Illustrative prepayment simulation. Check your lender's prepayment terms and lock-in clauses.",
  };
}

export function calculateMonthlySurplus(params: {
  monthlyIncome: number;
  fixedExpenses: number;
  variableExpenses?: number;
  existingEmis?: number;
}) {
  const { monthlyIncome, fixedExpenses, variableExpenses = 0, existingEmis = 0 } = params;
  const totalExpenses = fixedExpenses + variableExpenses;
  const totalOutflow = totalExpenses + existingEmis;
  const monthlySurplus = monthlyIncome - totalOutflow;
  const savingsRate = monthlyIncome > 0 ? Number(((monthlySurplus / monthlyIncome) * 100).toFixed(1)) : 0;
  const dtiRatio = monthlyIncome > 0 ? Number(((existingEmis / monthlyIncome) * 100).toFixed(1)) : 0;
  const essentialMonthlyNeed = fixedExpenses + existingEmis;
  const emergencyTarget3Months = Math.round(essentialMonthlyNeed * 3);
  const emergencyTarget6Months = Math.round(essentialMonthlyNeed * 6);

  return {
    monthlyIncome,
    fixedExpenses,
    variableExpenses,
    totalExpenses,
    existingEmis,
    totalOutflow,
    monthlySurplus,
    savingsRate,
    dtiRatio,
    emergencyTarget3Months,
    emergencyTarget6Months,
    benchmark503020: {
      suggestedNeedsMax: Math.round(monthlyIncome * 0.5),
      suggestedWantsMax: Math.round(monthlyIncome * 0.3),
      suggestedSavingsMin: Math.round(monthlyIncome * 0.2),
    },
  };
}

export function calculateGoalMetrics(goal: GoalRecord) {
  const progressPercentage =
    goal.targetAmount > 0
      ? Number(Math.min(100, (goal.currentSaved / goal.targetAmount) * 100).toFixed(1))
      : 0;
  const remainingAmount = Math.max(0, goal.targetAmount - goal.currentSaved);

  const now = new Date();
  const target = new Date(goal.targetDate);
  const monthsRemaining = Math.max(
    1,
    (target.getFullYear() - now.getFullYear()) * 12 + (target.getMonth() - now.getMonth())
  );

  const requiredMonthlySavings =
    remainingAmount === 0 ? 0 : Math.ceil(remainingAmount / monthsRemaining);

  let projectedCompletionDate = "Completed";
  let status: "Completed" | "On Track" | "Behind Schedule" = "On Track";

  if (remainingAmount === 0) {
    status = "Completed";
    projectedCompletionDate = "Achieved";
  } else if (goal.monthlyContribution <= 0) {
    status = "Behind Schedule";
    projectedCompletionDate = "Set monthly contribution";
  } else {
    const monthsNeeded = Math.ceil(remainingAmount / goal.monthlyContribution);
    const projected = new Date(now.getFullYear(), now.getMonth() + monthsNeeded, 1);
    projectedCompletionDate = projected.toISOString().split("T")[0];
    status = monthsNeeded <= monthsRemaining ? "On Track" : "Behind Schedule";
  }

  return {
    ...goal,
    progressPercentage,
    remainingAmount,
    monthsRemaining,
    requiredMonthlySavings,
    projectedCompletionDate,
    status,
  };
}
