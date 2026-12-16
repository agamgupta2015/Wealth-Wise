export interface SeedKnowledgeDoc {
  docId: string;
  title: string;
  source: string;
  sourceUrl: string;
  category: string;
  chunkIndex: number;
  content: string;
  tags: string[];
}

/**
 * Curated financial literacy knowledge base grounded in publicly available
 * Indian regulatory and investor-education frameworks (SEBI, RBI, AMFI, DICGC, PFRDA).
 * Used for RAG ingestion, chunking, embedding, and grounded citations.
 */
export const CURATED_KNOWLEDGE_BASE: SeedKnowledgeDoc[] = [
  {
    docId: "rbi-budget-01",
    title: "Personal Budgeting & The 50/30/20 Allocation Framework",
    source: "RBI Financial Education Handbook: Basics of Budgeting",
    sourceUrl: "https://www.rbi.org.in/financialeducation/",
    category: "Budgeting",
    chunkIndex: 0,
    content:
      "A practical personal budget tracks take-home income against fixed needs, variable lifestyle wants, and savings/debt obligations. A widely taught educational guideline is the 50/30/20 framework: roughly 50% of net monthly income toward essential needs (housing, groceries, utilities, minimum EMIs, insurance), up to 30% toward discretionary wants, and at least 20% toward savings, emergency buffers, and long-term investments. Households with high fixed obligations or dependents may adapt these proportions, aiming to treat savings as a priority allocation ('pay yourself first') rather than whatever remains at month-end.",
    tags: ["budget", "50/30/20", "surplus", "expenses", "savings", "income", "cashflow"],
  },
  {
    docId: "sebi-emergency-01",
    title: "Emergency Fund Planning & Liquidity Priorities",
    source: "SEBI Investor Education: Financial Planning Fundamentals",
    sourceUrl: "https://investor.sebi.gov.in/",
    category: "Emergency Fund",
    chunkIndex: 0,
    content:
      "Before allocating surplus money into market-linked assets, financial literacy frameworks recommend establishing an emergency fund covering 3 to 6 months of essential living expenses (including rent, utilities, groceries, insurance premiums, and mandatory EMIs). Households with variable income or multiple dependents often target 6 to 9 months. Emergency reserves should prioritize capital safety and immediate liquidity (such as high-liquidity savings accounts, sweep-in deposits, or liquid debt instruments) rather than volatile equity assets.",
    tags: ["emergency fund", "liquidity", "safety net", "months", "expenses", "contingency"],
  },
  {
    docId: "amfi-sip-01",
    title: "Systematic Investment Plans (SIP) & Rupee Cost Averaging",
    source: "AMFI Investor Education: Understanding SIPs & Mutual Funds",
    sourceUrl: "https://www.mutualfundssahihai.com/",
    category: "SIP & Mutual Funds",
    chunkIndex: 0,
    content:
      "A Systematic Investment Plan (SIP) allows investors to invest a fixed amount periodically (typically monthly) into a mutual fund scheme. SIP promotes disciplined investing and benefits from Rupee Cost Averaging: when market prices (NAV) are lower, the fixed installment buys more units; when prices are higher, it buys fewer units, potentially smoothing average purchase cost over full market cycles. Over longer horizons, compounding can significantly grow wealth, though mutual fund investments are subject to market risks and do not guarantee fixed returns.",
    tags: ["sip", "mutual fund", "rupee cost averaging", "compounding", "nav", "equity"],
  },
  {
    docId: "sebi-risk-01",
    title: "Riskometer, Asset Allocation & Diversification Principles",
    source: "SEBI Investor Education: Mutual Fund Risk & Diversification",
    sourceUrl: "https://investor.sebi.gov.in/",
    category: "Risk & Diversification",
    chunkIndex: 0,
    content:
      "SEBI mandates a six-level Riskometer (Low, Low to Moderate, Moderate, Moderately High, High, Very High) on mutual fund schemes to help investors understand principal risk. Asset allocation (splitting investments across asset classes like equity, debt, cash/liquid funds, and gold) helps balance growth potential with volatility based on goal time horizon and risk tolerance. Short-term goals (under 3 years) generally favor lower-volatility fixed-income instruments, while longer-term goals (5+ years) can better absorb equity market fluctuations. Diversification across asset classes and sectors reduces concentration risk but does not eliminate market risk.",
    tags: ["risk", "diversification", "asset allocation", "riskometer", "equity", "debt", "volatility"],
  },
  {
    docId: "rbi-fd-dicgc-01",
    title: "Fixed Deposits, Recurring Deposits & DICGC Deposit Protection",
    source: "RBI & DICGC Financial Awareness: Bank Deposits",
    sourceUrl: "https://www.rbi.org.in/financialeducation/",
    category: "Fixed Income",
    chunkIndex: 0,
    content:
      "Fixed Deposits (FDs) and Recurring Deposits (RDs) offered by scheduled commercial banks provide predetermined interest rates over chosen tenures, typically compounded quarterly in India. They offer high predictability for short- to medium-term goals, though interest earned is generally taxable according to the depositor's income tax slab, and real post-tax returns may lag inflation over long periods. Under the Deposit Insurance and Credit Guarantee Corporation (DICGC), bank deposits (principal and interest combined) in insured banks are insured up to ₹5,00,000 per depositor per bank.",
    tags: ["fd", "fixed deposit", "rd", "recurring deposit", "dicgc", "interest", "safe"],
  },
  {
    docId: "rbi-emi-debt-01",
    title: "Loan EMIs, Debt-to-Income Ratio & Prepayment Mechanics",
    source: "RBI Financial Education: Responsible Borrowing & Loan Management",
    sourceUrl: "https://www.rbi.org.in/financialeducation/",
    category: "Loans & EMIs",
    chunkIndex: 0,
    content:
      "An Equated Monthly Installment (EMI) combines principal repayment and interest on a reducing balance. In the early years of a long-tenure loan (such as a home loan), a larger share of each EMI goes toward interest; making partial prepayments early in the tenure reduces the principal base and can save substantial total interest and shorten loan tenure. Financial wellness guidelines generally advise keeping total monthly EMIs below 30% to 35% of monthly take-home income (Debt-to-Income ratio). High-interest unsecured debt (such as credit card revolving balances or high-rate personal loans) should usually be prioritized for faster paydown.",
    tags: ["emi", "loan", "prepayment", "debt", "dti", "debt-to-income", "interest", "home loan"],
  },
  {
    docId: "rbi-inflation-01",
    title: "Inflation & Purchasing Power Erosion Over Time",
    source: "RBI Financial Awareness: Understanding Inflation",
    sourceUrl: "https://www.rbi.org.in/financialeducation/",
    category: "Inflation",
    chunkIndex: 0,
    content:
      "Inflation measures the general rise in prices of goods and services over time, which reduces the purchasing power of money. For example, at a 6% annual inflation rate, an expense costing ₹1,00,000 today could require approximately ₹1,79,085 in 10 years and ₹3,20,714 in 20 years. When planning long-term goals such as higher education or retirement, estimating future inflation-adjusted costs and evaluating real returns (nominal return minus inflation and taxes) is essential so savings do not fall short of future needs.",
    tags: ["inflation", "purchasing power", "real return", "future cost", "retirement", "education"],
  },
  {
    docId: "sebi-goals-01",
    title: "Goal-Based Financial Planning: Matching Horizon to Instruments",
    source: "SEBI Investor Education: Goal-Based Investing Guide",
    sourceUrl: "https://investor.sebi.gov.in/",
    category: "Goal Planning",
    chunkIndex: 0,
    content:
      "Goal-based financial planning breaks life objectives into SMART targets (Specific, Measurable, Achievable, Relevant, and Time-bound), categorized into Short-Term (0–3 years, e.g., emergency buffer, travel), Medium-Term (3–5 years, e.g., car or home down payment), and Long-Term (5+ years, e.g., retirement or children's higher education). Aligning each goal with a dedicated monthly contribution, periodic annual reviews, and risk-appropriate asset buckets prevents forced liquidation of volatile assets during market downturns.",
    tags: ["goal", "goal planning", "short term", "long term", "house", "car", "education", "target"],
  },
  {
    docId: "pfrda-retirement-01",
    title: "Retirement Planning, Power of Starting Early & Tax-Advantaged Vehicles",
    source: "PFRDA & Investor Education: Retirement Readiness Concepts",
    sourceUrl: "https://www.pfrda.org.in/",
    category: "Retirement",
    chunkIndex: 0,
    content:
      "Retirement planning estimates the corpus required to sustain inflation-adjusted living expenses after regular salary income stops. Starting early magnifies compounding: delaying retirement savings by 10 years can nearly double the monthly contribution required to reach the same corpus under identical return assumptions. Indian savers commonly learn about vehicles such as Employees' Provident Fund (EPF), Public Provident Fund (PPF), National Pension System (NPS), and diversified mutual funds, each with distinct lock-in rules, liquidity, risk profiles, and tax treatment.",
    tags: ["retirement", "nps", "ppf", "epf", "compounding", "corpus", "pension"],
  },
  {
    docId: "sebi-advisory-01",
    title: "Investor Protection, Red Flags & Role of SEBI-Registered Advisers",
    source: "SEBI Investor Charter: Investor Rights & Safeguards",
    sourceUrl: "https://investor.sebi.gov.in/",
    category: "Investor Safety",
    chunkIndex: 0,
    content:
      "SEBI emphasizes that no legitimate market-linked investment can promise 'guaranteed' or 'assured' high returns. Investors should verify intermediary registration on the SEBI portal before acting on personalized investment advice, read Scheme Information Documents (SID) and Key Information Memorandums (KIM), understand expense ratios and exit loads, and maintain nomination records across bank accounts, demat accounts, and mutual funds. Educational tools and calculators provide illustrative projections only and do not substitute for a SEBI-registered Investment Adviser (RIA).",
    tags: ["sebi", "advisor", "ria", "guaranteed", "fraud", "expense ratio", "exit load", "safety"],
  },
  {
    docId: "amfi-terms-01",
    title: "Key Investment Terminology: NAV, Expense Ratio, CAGR, XIRR & Exit Load",
    source: "AMFI Investor Education: Mutual Fund Glossary",
    sourceUrl: "https://www.mutualfundssahihai.com/",
    category: "Terminology",
    chunkIndex: 0,
    content:
      "Understanding core metrics helps evaluate investments objectively: (1) NAV (Net Asset Value) is the per-unit market value of a mutual fund's holdings minus liabilities. (2) Expense Ratio (TER) is the annual fee charged by a fund house for managing the scheme, expressed as a percentage of assets. (3) CAGR (Compound Annual Growth Rate) measures annualized growth for a single lumpsum between two dates. (4) XIRR measures annualized returns when multiple cash flows occur on different dates, such as monthly SIPs. (5) Exit Load is a fee sometimes levied if units are redeemed within a specified short holding period.",
    tags: ["nav", "expense ratio", "cagr", "xirr", "exit load", "terminology", "glossary"],
  },
  {
    docId: "rbi-insurance-01",
    title: "Risk Protection Basics: Term Life & Health Insurance Before Aggressive Investing",
    source: "RBI & IRDAI Financial Literacy: Managing Financial Risks",
    sourceUrl: "https://www.rbi.org.in/financialeducation/",
    category: "Risk Management",
    chunkIndex: 0,
    content:
      "Financial wellness rests on protecting against unexpected shocks before chasing returns. Adequate health insurance prevents medical emergencies from wiping out savings or forcing high-interest debt. For individuals with financial dependents, pure term life insurance provides income replacement protection at lower cost than bundled investment-cum-insurance policies. Keeping insurance separate from wealth-building investments makes both costs and potential returns transparent.",
    tags: ["insurance", "health insurance", "term life", "dependents", "protection", "risk management"],
  },
];
