import { describe, it, expect } from "vitest";
import {
  calculateSIP,
  calculateLumpsum,
  calculateFD,
  calculateRD,
  calculateInflation,
  calculateEMI,
  calculateLoanPrepayment,
  calculateMonthlySurplus,
  calculateGoalMetrics,
} from "../src/services/calculators";

describe("Deterministic Financial Calculators", () => {
  it("calculates standard SIP correctly", () => {
    const res = calculateSIP({
      monthlyInvestment: 10000,
      years: 10,
      annualReturnRate: 12,
    });
    expect(res.totalInvested).toBe(1200000);
    // Standard beginning-of-month SIP for 10k/mo @ 12% for 10 yrs is ~₹23,23,391
    expect(res.estimatedFutureValue).toBeGreaterThan(2300000);
    expect(res.estimatedFutureValue).toBeLessThan(2350000);
    expect(res.estimatedWealthGained).toBe(res.estimatedFutureValue - res.totalInvested);
    expect(res.yearlyBreakdown).toHaveLength(10);
  });

  it("calculates Step-Up SIP greater than flat SIP", () => {
    const flat = calculateSIP({ monthlyInvestment: 10000, years: 10, annualReturnRate: 12, stepUpPercent: 0 });
    const stepUp = calculateSIP({ monthlyInvestment: 10000, years: 10, annualReturnRate: 12, stepUpPercent: 10 });
    expect(stepUp.totalInvested).toBeGreaterThan(flat.totalInvested);
    expect(stepUp.estimatedFutureValue).toBeGreaterThan(flat.estimatedFutureValue);
  });

  it("calculates Lumpsum compounding accurately", () => {
    const res = calculateLumpsum({ principal: 100000, years: 5, annualReturnRate: 10 });
    expect(res.estimatedFutureValue).toBe(161051);
    expect(res.estimatedWealthGained).toBe(61051);
  });

  it("calculates Fixed Deposit with quarterly compounding", () => {
    const res = calculateFD({
      principal: 100000,
      annualRate: 8,
      years: 5,
      compoundingPerYear: 4,
    });
    // 100000 * (1 + 0.08/4)^(20) = 148594.74 -> 148595
    expect(res.maturityValue).toBe(148595);
    expect(res.totalInterest).toBe(48595);
    expect(res.effectiveAnnualYield).toBeCloseTo(8.24, 2);
  });

  it("calculates Recurring Deposit maturity greater than total deposited", () => {
    const res = calculateRD({ monthlyDeposit: 5000, annualRate: 7, years: 3 });
    expect(res.totalDeposited).toBe(180000);
    expect(res.maturityValue).toBeGreaterThan(195000);
    expect(res.totalInterest).toBe(res.maturityValue - res.totalDeposited);
  });

  it("calculates Inflation future cost & purchasing power accurately", () => {
    const res = calculateInflation({ currentCost: 100000, annualInflationRate: 6, years: 10 });
    expect(res.futureCost).toBe(179085);
    expect(res.purchasingPowerOfTodayAmount).toBe(55839);
    expect(res.costIncreasePercent).toBeCloseTo(79.1, 1);
  });

  it("calculates reducing-balance Loan EMI accurately", () => {
    const res = calculateEMI({ loanAmount: 3000000, annualRate: 8.5, tenureYears: 20 });
    expect(res.monthlyEmi).toBe(26035);
    expect(res.totalPayment).toBeGreaterThan(res.loanAmount);
    expect(res.yearlySchedule).toHaveLength(20);
    expect(res.yearlySchedule[19].remainingBalance).toBe(0);
  });

  it("handles 0% interest loan edge case cleanly", () => {
    const res = calculateEMI({ loanAmount: 120000, annualRate: 0, tenureYears: 1 });
    expect(res.monthlyEmi).toBe(10000);
    expect(res.totalInterest).toBe(0);
  });

  it("calculates Loan Prepayment interest and tenure savings", () => {
    const res = calculateLoanPrepayment({
      loanAmount: 3500000,
      annualRate: 8.65,
      tenureYears: 20,
      extraMonthlyPayment: 5000,
      annualLumpsumPrepayment: 50000,
    });
    expect(res.interestSaved).toBeGreaterThan(1000000);
    expect(res.monthsSaved).toBeGreaterThan(48);
    expect(res.prepaidMonths).toBeLessThan(res.originalMonths);
  });

  it("computes Monthly Surplus for the classic ₹1,00,000 hackathon scenario", () => {
    const res = calculateMonthlySurplus({
      monthlyIncome: 100000,
      fixedExpenses: 30000,
      variableExpenses: 0,
      existingEmis: 20000,
    });
    expect(res.monthlySurplus).toBe(50000);
    expect(res.savingsRate).toBe(50);
    expect(res.dtiRatio).toBe(20);
    expect(res.emergencyTarget6Months).toBe(300000);
  });

  it("computes Goal progress and completion status accurately", () => {
    const futureDate = new Date();
    futureDate.setMonth(futureDate.getMonth() + 10);
    const metrics = calculateGoalMetrics({
      _id: "g1",
      userId: "u1",
      name: "Emergency Fund",
      category: "Emergency Fund",
      targetAmount: 200000,
      currentSaved: 100000,
      targetDate: futureDate.toISOString().split("T")[0],
      priority: "High",
      monthlyContribution: 12000,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    expect(metrics.progressPercentage).toBe(50);
    expect(metrics.requiredMonthlySavings).toBe(10000);
    expect(metrics.status).toBe("On Track");
  });
});
