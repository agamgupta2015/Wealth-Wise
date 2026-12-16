export interface UserRecord {
  _id: string;
  name: string;
  email: string;
  passwordHash: string;
  phone?: string;
  occupation?: string;
  age?: number;
  riskProfile?: "Conservative" | "Moderate" | "Growth";
  preferences?: {
    currencyFormat: "INR" | "COMPACT";
    aiContextEnabled: boolean;
    emailDigest: boolean;
    budgetAlerts: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export type SafeUser = Omit<UserRecord, "passwordHash">;

export interface FinancialProfileRecord {
  _id: string;
  userId: string;
  monthlyIncome: number;
  fixedExpenses: number;
  variableExpenses: number;
  existingEmis: number;
  currentSavings: number;
  existingInvestments: number;
  outstandingLoans: number;
  emergencyFund: number;
  dependents: number;
  monthlyInvestmentContribution: number;
  createdAt: string;
  updatedAt: string;
}

export type TransactionType = "income" | "expense" | "investment" | "emi";

export interface FinancialTransactionRecord {
  _id: string;
  userId: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string;
  paymentMethod?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type GoalPriority = "High" | "Medium" | "Low";
export type GoalCategory =
  | "Emergency Fund"
  | "Buy a House"
  | "Buy a Car"
  | "Higher Education"
  | "International Travel"
  | "Retirement"
  | "Children's Education"
  | "Wealth Creation"
  | "Other";

export interface GoalRecord {
  _id: string;
  userId: string;
  name: string;
  category: GoalCategory;
  targetAmount: number;
  currentSaved: number;
  targetDate: string;
  priority: GoalPriority;
  monthlyContribution: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type InvestmentCategory =
  | "Equity Mutual Funds"
  | "Index Funds"
  | "Fixed Deposits"
  | "PPF / EPF"
  | "Gold / SGB"
  | "Direct Equity"
  | "Debt Funds"
  | "NPS";

export interface InvestmentRecord {
  _id: string;
  userId: string;
  name: string;
  category: InvestmentCategory;
  investedAmount: number;
  currentValue: number;
  monthlySip: number;
  expectedReturnRate: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type LoanType = "Home Loan" | "Car Loan" | "Education Loan" | "Personal Loan" | "Credit Card EMI" | "Other";

export interface LoanRecord {
  _id: string;
  userId: string;
  name: string;
  loanType: LoanType;
  principalAmount: number;
  outstandingBalance: number;
  interestRate: number;
  monthlyEmi: number;
  remainingMonths: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChatSessionRecord {
  _id: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface CitationItem {
  docId: string;
  title: string;
  source: string;
  category: string;
  excerpt: string;
  score: number;
}

export interface ToolExecutionSummary {
  toolName: string;
  label: string;
  inputs: Record<string, unknown>;
  outputs: Record<string, unknown>;
}

export interface ChatMessageRecord {
  _id: string;
  sessionId: string;
  userId: string;
  role: "user" | "assistant";
  content: string;
  citations?: CitationItem[];
  toolCalls?: ToolExecutionSummary[];
  mode?: "openai" | "demo-rag";
  createdAt: string;
}

export interface LearningProgressRecord {
  _id: string;
  userId: string;
  lessonId: string;
  completed: boolean;
  quizScore?: number;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeDocumentRecord {
  _id: string;
  docId: string;
  title: string;
  source: string;
  sourceUrl?: string;
  category: string;
  chunkIndex: number;
  content: string;
  tags: string[];
  embedding?: number[];
  createdAt: string;
  updatedAt: string;
}

export interface FinancialHealthIndicator {
  id: string;
  label: string;
  value: number;
  formattedValue: string;
  target: string;
  score: number;
  maxScore: number;
  status: "Healthy" | "Needs Attention" | "Critical";
  explanation: string;
  suggestion: string;
}

export interface FinancialHealthResult {
  overallScore: number;
  grade: "Excellent" | "Good" | "Fair" | "Needs Improvement";
  monthlyIncome: number;
  totalExpenses: number;
  totalEmi: number;
  disposableIncome: number;
  savingsPercentage: number;
  debtToIncomeRatio: number;
  emergencyFundMonths: number;
  investmentToIncomeRatio: number;
  indicators: FinancialHealthIndicator[];
  areasForImprovement: string[];
  educationalSuggestions: string[];
}

export interface McpActionLogRecord {
  _id: string;
  userId: string;
  toolName: string;
  title: string;
  connector: string;
  status: "analyzed" | "executed";
  summary: string;
  estimatedImpactInr: number;
  requestPayload: Record<string, unknown>;
  resultPayload: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface McpProposedAction {
  actionType:
    | "rebalance_sip_split"
    | "sweep_idle_cash_to_goal"
    | "prepay_highest_rate_loan"
    | "execute_salary_autopilot"
    | "create_leak_recovery_sip";
  label: string;
  description: string;
  safetyChecks: string[];
  params: Record<string, unknown>;
}

export interface McpWorkflowAnalysis {
  toolName: string;
  connector: string;
  headline: string;
  severity: "opportunity" | "attention" | "healthy";
  estimatedBenefitLabel: string;
  estimatedBenefitInr: number;
  findings: string[];
  metrics: Array<{ label: string; value: string }>;
  proposedAction: McpProposedAction;
  disclaimer: string;
}

export interface DashboardSummary {
  profile: FinancialProfileRecord | null;
  metrics: {
    monthlyIncome: number;
    monthlyExpenses: number;
    totalOutstandingLoans: number;
    monthlyEmi: number;
    monthlySavings: number;
    currentInvestments: number;
    monthlySavingsRate: number;
    financialHealthScore: number;
    healthGrade: string;
    emergencyFundMonths: number;
    netWorth: number;
  };
  health: FinancialHealthResult;
  incomeVsExpense: Array<{
    month: string;
    income: number;
    expenses: number;
    emi: number;
    savings: number;
  }>;
  investmentAllocation: Array<{
    name: string;
    value: number;
    percentage: number;
    color: string;
  }>;
  goals: Array<
    GoalRecord & {
      progressPercentage: number;
      requiredMonthlySavings: number;
      projectedCompletionDate: string;
      status: "Completed" | "On Track" | "Behind Schedule";
    }
  >;
  recentTransactions: FinancialTransactionRecord[];
  insights: Array<{
    id: string;
    type: "positive" | "warning" | "info";
    title: string;
    description: string;
    metric?: string;
  }>;
  systemStatus: {
    databaseMode: "mongodb" | "local-demo";
    aiMode: "openai" | "demo-rag";
    vectorMode: "chromadb" | "mongodb-embeddings" | "local-rag";
  };
}
