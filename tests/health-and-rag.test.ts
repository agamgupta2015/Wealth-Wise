import { describe, it, expect } from "vitest";
import { assessFinancialHealth } from "../src/services/financial-health";
import { chunkDocumentText, searchFinancialKnowledge } from "../src/services/rag";

describe("Financial Health Assessment Engine", () => {
  it("scores a resilient profile as Excellent (>= 80)", () => {
    const result = assessFinancialHealth({
      monthlyIncome: 120000,
      fixedExpenses: 30000,
      variableExpenses: 12000,
      existingEmis: 15000,
      currentSavings: 300000,
      existingInvestments: 1200000,
      outstandingLoans: 800000,
      emergencyFund: 350000,
      dependents: 1,
      monthlyInvestmentContribution: 30000,
    });
    expect(result.overallScore).toBeGreaterThanOrEqual(80);
    expect(result.overallScore).toBeLessThanOrEqual(100);
    expect(result.grade).toBe("Excellent");
    expect(result.disposableIncome).toBe(63000);
    expect(result.indicators).toHaveLength(5);
    const maxWeightSum = result.indicators.reduce((s, i) => s + i.maxScore, 0);
    expect(maxWeightSum).toBe(100);
  });

  it("flags stressed cashflow, high DTI, and low emergency fund accurately", () => {
    const result = assessFinancialHealth({
      monthlyIncome: 60000,
      fixedExpenses: 25000,
      variableExpenses: 10000,
      existingEmis: 27000,
      currentSavings: 15000,
      existingInvestments: 20000,
      outstandingLoans: 900000,
      emergencyFund: 10000,
      dependents: 2,
      monthlyInvestmentContribution: 0,
    });
    expect(result.disposableIncome).toBe(-2000);
    expect(result.debtToIncomeRatio).toBe(45);
    expect(result.overallScore).toBeLessThan(40);
    expect(result.grade).toBe("Needs Improvement");
    expect(result.areasForImprovement.length).toBeGreaterThanOrEqual(3);
  });
});

describe("RAG Knowledge Chunking & Semantic Retrieval", () => {
  it("chunks long text with overlap cleanly", () => {
    const longText = "Financial literacy matters for every Indian household. ".repeat(25);
    const chunks = chunkDocumentText(longText, 300, 50);
    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks[0].length).toBeLessThanOrEqual(305);
  });

  it("retrieves relevant SEBI/RBI/AMFI citations without fabrication", async () => {
    const sipRes = await searchFinancialKnowledge({ query: "How does SIP rupee cost averaging work?", topK: 3 });
    expect(sipRes.results.length).toBeGreaterThan(0);
    expect(sipRes.results[0].docId).toBe("amfi-sip-01");
    expect(sipRes.results[0].source).toContain("AMFI");

    const fdRes = await searchFinancialKnowledge({ query: "DICGC bank fixed deposit insurance limit", topK: 3 });
    expect(fdRes.results[0].docId).toBe("rbi-fd-dicgc-01");
    expect(fdRes.results[0].excerpt).toContain("₹5,00,000");
  });
});
