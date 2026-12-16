import { db } from "./db";
import { hashPassword } from "./auth";
import { CURATED_KNOWLEDGE_BASE } from "@/constants/knowledge";

export const DEMO_USER_EMAIL = "demo@wealthwise.in";
export const DEMO_USER_PASSWORD = "WealthWise@2026";

function monthsAgoISO(monthsAgo: number, day = 5): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, day);
  return d.toISOString();
}

function monthsFromNowISO(monthsAhead: number): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + monthsAhead, 1);
  return d.toISOString().split("T")[0];
}

export async function ensureKnowledgeBaseSeeded(): Promise<void> {
  const existing = await db.listKnowledgeDocuments();
  if (existing.length >= CURATED_KNOWLEDGE_BASE.length) return;
  await db.upsertKnowledgeDocuments(CURATED_KNOWLEDGE_BASE);
}

export async function populateSampleDataForUser(userId: string): Promise<void> {
  await db.clearUserFinancialData(userId);

  // 1. Financial Profile
  await db.upsertFinancialProfile(userId, {
    monthlyIncome: 115000,
    fixedExpenses: 32000,
    variableExpenses: 16500,
    existingEmis: 21500,
    currentSavings: 345000,
    existingInvestments: 865000,
    outstandingLoans: 1420000,
    emergencyFund: 260000,
    dependents: 1,
    monthlyInvestmentContribution: 28000,
  });

  // 2. Investments (sum = ₹8,65,000)
  const sampleInvestments = [
    {
      name: "Nifty 50 Index Direct Growth",
      category: "Index Funds" as const,
      investedAmount: 240000,
      currentValue: 295000,
      monthlySip: 12000,
      expectedReturnRate: 11.5,
      notes: "Core long-term large-cap index SIP",
    },
    {
      name: "Flexi-Cap Equity Fund (Direct)",
      category: "Equity Mutual Funds" as const,
      investedAmount: 195000,
      currentValue: 238000,
      monthlySip: 10000,
      expectedReturnRate: 12.5,
      notes: "Diversified growth allocation",
    },
    {
      name: "Public Provident Fund (PPF)",
      category: "PPF / EPF" as const,
      investedAmount: 140000,
      currentValue: 162000,
      monthlySip: 4000,
      expectedReturnRate: 7.1,
      notes: "Long-term debt & tax-exempt core",
    },
    {
      name: "Bank Fixed Deposit Ladder",
      category: "Fixed Deposits" as const,
      investedAmount: 100000,
      currentValue: 108000,
      monthlySip: 0,
      expectedReturnRate: 7.0,
      notes: "1–2 year liquid short-term stability",
    },
    {
      name: "Sovereign Gold Bond / Gold ETF",
      category: "Gold / SGB" as const,
      investedAmount: 50000,
      currentValue: 62000,
      monthlySip: 2000,
      expectedReturnRate: 8.5,
      notes: "Portfolio inflation hedge",
    },
  ];
  for (const inv of sampleInvestments) {
    await db.createInvestment(userId, inv);
  }

  // 3. Loans (sum outstanding = ₹14,20,000, monthly EMI = ₹21,500)
  const sampleLoans = [
    {
      name: "Home Loan (Metro Apartment)",
      loanType: "Home Loan" as const,
      principalAmount: 1600000,
      outstandingBalance: 1240000,
      interestRate: 8.65,
      monthlyEmi: 14800,
      remainingMonths: 126,
    },
    {
      name: "Compact SUV Auto Loan",
      loanType: "Car Loan" as const,
      principalAmount: 420000,
      outstandingBalance: 180000,
      interestRate: 9.25,
      monthlyEmi: 6700,
      remainingMonths: 30,
    },
  ];
  for (const loan of sampleLoans) {
    await db.createLoan(userId, loan);
  }

  // 4. Financial Goals
  const sampleGoals = [
    {
      name: "6-Month Emergency Shield",
      category: "Emergency Fund" as const,
      targetAmount: 420000,
      currentSaved: 260000,
      targetDate: monthsFromNowISO(14),
      priority: "High" as const,
      monthlyContribution: 12000,
      notes: "Target 6 months of essential expenses + EMIs in liquid reserve",
    },
    {
      name: "Home Interior & Prepayment Corpus",
      category: "Buy a House" as const,
      targetAmount: 800000,
      currentSaved: 290000,
      targetDate: monthsFromNowISO(32),
      priority: "High" as const,
      monthlyContribution: 15000,
      notes: "Prepay home loan principal and upgrade home workspace",
    },
    {
      name: "Japan & Europe Family Trip",
      category: "International Travel" as const,
      targetAmount: 350000,
      currentSaved: 145000,
      targetDate: monthsFromNowISO(18),
      priority: "Medium" as const,
      monthlyContribution: 10000,
      notes: "Dedicated short-term RD / liquid savings goal",
    },
    {
      name: "Financial Independence & Retirement",
      category: "Retirement" as const,
      targetAmount: 35000000,
      currentSaved: 865000,
      targetDate: monthsFromNowISO(280),
      priority: "High" as const,
      monthlyContribution: 22000,
      notes: "Long-term diversified SIP + PPF compounding bucket",
    },
  ];
  for (const goal of sampleGoals) {
    await db.createGoal(userId, goal);
  }

  // 5. Six Months of Realistic Transactions for Dynamic Cash-Flow Charts
  const monthlyExpenseJitter = [0, 2200, -1400, 3800, 900, -800];
  for (let m = 5; m >= 0; m--) {
    const jitter = monthlyExpenseJitter[m] || 0;
    await db.createTransaction(userId, {
      title: "Monthly Salary Credit",
      amount: m <= 1 ? 115000 : 110000,
      type: "income",
      category: "Salary",
      date: monthsAgoISO(m, 1),
      paymentMethod: "Bank Transfer",
      notes: "Net take-home salary",
    });
    await db.createTransaction(userId, {
      title: "Apartment Rent & Maintenance",
      amount: 24000,
      type: "expense",
      category: "Housing",
      date: monthsAgoISO(m, 3),
      paymentMethod: "UPI",
    });
    await db.createTransaction(userId, {
      title: "Groceries & Household Essentials",
      amount: 8500 + Math.round(jitter * 0.4),
      type: "expense",
      category: "Groceries",
      date: monthsAgoISO(m, 8),
      paymentMethod: "UPI",
    });
    await db.createTransaction(userId, {
      title: "Utilities, Broadband & Mobile",
      amount: 4200,
      type: "expense",
      category: "Utilities",
      date: monthsAgoISO(m, 10),
      paymentMethod: "Auto-Debit",
    });
    await db.createTransaction(userId, {
      title: "Dining, Travel & Lifestyle",
      amount: 11200 + Math.round(jitter * 0.6),
      type: "expense",
      category: "Lifestyle",
      date: monthsAgoISO(m, 18),
      paymentMethod: "Credit Card",
    });
    await db.createTransaction(userId, {
      title: "Home & Auto Loan EMIs",
      amount: 21500,
      type: "emi",
      category: "Loan EMI",
      date: monthsAgoISO(m, 5),
      paymentMethod: "NACH Auto-Debit",
    });
    await db.createTransaction(userId, {
      title: "Monthly Mutual Fund & PPF SIP",
      amount: 28000,
      type: "investment",
      category: "SIP",
      date: monthsAgoISO(m, 7),
      paymentMethod: "Auto-Debit",
    });
  }

  // 6. Learning Progress (3 completed lessons to show active progress)
  await db.upsertLearningProgress(userId, "basics-net-worth", true, 100);
  await db.upsertLearningProgress(userId, "budgeting-50-30-20", true, 100);
  await db.upsertLearningProgress(userId, "saving-emergency-fund", true, 100);
}

export async function ensureDemoUserExists() {
  await ensureKnowledgeBaseSeeded();
  let user = await db.findUserByEmail(DEMO_USER_EMAIL);
  if (!user) {
    const passwordHash = await hashPassword(DEMO_USER_PASSWORD);
    user = await db.createUser({
      name: "Aarav Mehta",
      email: DEMO_USER_EMAIL,
      passwordHash,
      phone: "+91 98765 43210",
      occupation: "Product Manager",
      age: 30,
      riskProfile: "Moderate",
      preferences: {
        currencyFormat: "INR",
        aiContextEnabled: true,
        emailDigest: true,
        budgetAlerts: true,
      },
    });
    await populateSampleDataForUser(user._id);
  }
  return user;
}
