import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(128),
  occupation: z.string().trim().max(80).optional(),
  age: z.coerce.number().int().min(18).max(110).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(24).optional(),
  occupation: z.string().trim().max(80).optional(),
  age: z.coerce.number().int().min(18).max(110).optional(),
  riskProfile: z.enum(["Conservative", "Moderate", "Growth"]).optional(),
  preferences: z
    .object({
      currencyFormat: z.enum(["INR", "COMPACT"]).optional(),
      aiContextEnabled: z.boolean().optional(),
      emailDigest: z.boolean().optional(),
      budgetAlerts: z.boolean().optional(),
    })
    .optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6).max(128).optional(),
});

export const financialProfileSchema = z.object({
  monthlyIncome: z.coerce.number().min(0, "Must be 0 or greater").max(1_000_000_000),
  fixedExpenses: z.coerce.number().min(0).max(1_000_000_000),
  variableExpenses: z.coerce.number().min(0).max(1_000_000_000),
  existingEmis: z.coerce.number().min(0).max(1_000_000_000),
  currentSavings: z.coerce.number().min(0).max(10_000_000_000),
  existingInvestments: z.coerce.number().min(0).max(10_000_000_000),
  outstandingLoans: z.coerce.number().min(0).max(10_000_000_000),
  emergencyFund: z.coerce.number().min(0).max(10_000_000_000),
  dependents: z.coerce.number().int().min(0).max(20).optional().default(0),
  monthlyInvestmentContribution: z.coerce.number().min(0).max(1_000_000_000).optional().default(0),
});

export const partialFinancialProfileSchema = financialProfileSchema.partial();

export const goalSchema = z.object({
  name: z.string().trim().min(2, "Goal name is required").max(120),
  category: z.enum([
    "Emergency Fund",
    "Buy a House",
    "Buy a Car",
    "Higher Education",
    "International Travel",
    "Retirement",
    "Children's Education",
    "Wealth Creation",
    "Other",
  ]),
  targetAmount: z.coerce.number().positive("Target amount must be greater than 0"),
  currentSaved: z.coerce.number().min(0, "Saved amount cannot be negative").default(0),
  targetDate: z.string().min(4, "Target date is required"),
  priority: z.enum(["High", "Medium", "Low"]).default("Medium"),
  monthlyContribution: z.coerce.number().min(0).default(0),
  notes: z.string().trim().max(400).optional(),
});

export const partialGoalSchema = goalSchema.partial();

export const transactionSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(140),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  type: z.enum(["income", "expense", "investment", "emi"]),
  category: z.string().trim().min(1, "Category is required").max(60),
  date: z.string().min(4, "Date is required"),
  paymentMethod: z.string().trim().max(40).optional().default("UPI"),
  notes: z.string().trim().max(400).optional(),
});

export const partialTransactionSchema = transactionSchema.partial();

export const investmentSchema = z.object({
  name: z.string().trim().min(2, "Investment name is required").max(120),
  category: z.enum([
    "Equity Mutual Funds",
    "Index Funds",
    "Fixed Deposits",
    "PPF / EPF",
    "Gold / SGB",
    "Direct Equity",
    "Debt Funds",
    "NPS",
  ]),
  investedAmount: z.coerce.number().min(0),
  currentValue: z.coerce.number().min(0),
  monthlySip: z.coerce.number().min(0).default(0),
  expectedReturnRate: z.coerce.number().min(0).max(40).default(10),
  notes: z.string().trim().max(300).optional(),
});

export const partialInvestmentSchema = investmentSchema.partial();

export const loanSchema = z.object({
  name: z.string().trim().min(2, "Loan name is required").max(120),
  loanType: z.enum([
    "Home Loan",
    "Car Loan",
    "Education Loan",
    "Personal Loan",
    "Credit Card EMI",
    "Other",
  ]),
  principalAmount: z.coerce.number().positive(),
  outstandingBalance: z.coerce.number().min(0),
  interestRate: z.coerce.number().min(0).max(50),
  monthlyEmi: z.coerce.number().min(0),
  remainingMonths: z.coerce.number().int().min(0).max(600),
});

export const partialLoanSchema = loanSchema.partial();

// Calculator validations
export const sipCalculatorSchema = z.object({
  monthlyInvestment: z.coerce.number().positive().max(100_000_000),
  years: z.coerce.number().positive().max(50),
  annualReturnRate: z.coerce.number().min(0).max(40),
  stepUpPercent: z.coerce.number().min(0).max(50).optional().default(0),
});

export const lumpsumCalculatorSchema = z.object({
  principal: z.coerce.number().positive().max(1_000_000_000),
  years: z.coerce.number().positive().max(50),
  annualReturnRate: z.coerce.number().min(0).max(40),
});

export const fdCalculatorSchema = z.object({
  principal: z.coerce.number().positive().max(1_000_000_000),
  annualRate: z.coerce.number().min(0).max(25),
  years: z.coerce.number().positive().max(40),
  compoundingPerYear: z.coerce.number().int().refine((n) => [1, 2, 4, 12].includes(n), {
    message: "Compounding must be 1, 2, 4, or 12",
  }).default(4),
});

export const rdCalculatorSchema = z.object({
  monthlyDeposit: z.coerce.number().positive().max(100_000_000),
  annualRate: z.coerce.number().min(0).max(25),
  years: z.coerce.number().positive().max(40),
});

export const emiCalculatorSchema = z.object({
  loanAmount: z.coerce.number().positive().max(1_000_000_000),
  annualRate: z.coerce.number().min(0).max(40),
  tenureYears: z.coerce.number().positive().max(40),
  extraMonthlyPayment: z.coerce.number().min(0).max(100_000_000).optional().default(0),
  annualLumpsumPrepayment: z.coerce.number().min(0).max(1_000_000_000).optional().default(0),
});

export const inflationCalculatorSchema = z.object({
  currentCost: z.coerce.number().positive().max(1_000_000_000),
  annualInflationRate: z.coerce.number().min(0).max(30),
  years: z.coerce.number().positive().max(60),
});

export const aiChatSchema = z.object({
  message: z.string().trim().min(1, "Please enter a question").max(2000),
  sessionId: z.string().optional(),
  includeProfileContext: z.boolean().optional().default(true),
});

export const knowledgeSearchSchema = z.object({
  query: z.string().trim().min(2, "Search query is too short").max(400),
  topK: z.coerce.number().int().min(1).max(10).optional().default(4),
  category: z.string().optional(),
});

export const learningProgressSchema = z.object({
  lessonId: z.string().trim().min(1),
  completed: z.boolean(),
  quizScore: z.coerce.number().min(0).max(100).optional(),
});
