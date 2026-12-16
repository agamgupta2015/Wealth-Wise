export type LearningCategory =
  | "Basics of Personal Finance"
  | "Budgeting"
  | "Saving"
  | "Investments"
  | "SIP & Mutual Funds"
  | "Loans & EMIs"
  | "Risk Management"
  | "Retirement Planning";

export interface LessonQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LearningLesson {
  id: string;
  title: string;
  category: LearningCategory;
  difficulty: "Beginner" | "Intermediate";
  readingTimeMinutes: number;
  summary: string;
  keyTakeaways: string[];
  sections: Array<{
    heading: string;
    body: string;
    example?: string;
  }>;
  quiz: LessonQuizQuestion[];
  sourceNote: string;
}

export const LEARNING_CATEGORIES: LearningCategory[] = [
  "Basics of Personal Finance",
  "Budgeting",
  "Saving",
  "Investments",
  "SIP & Mutual Funds",
  "Loans & EMIs",
  "Risk Management",
  "Retirement Planning",
];

export const LEARNING_LESSONS: LearningLesson[] = [
  {
    id: "basics-net-worth",
    title: "Net Worth, Cash Flow & The 4 Pillars of Personal Finance",
    category: "Basics of Personal Finance",
    difficulty: "Beginner",
    readingTimeMinutes: 4,
    summary:
      "Learn how income, expenses, assets, and liabilities fit together to give you an honest snapshot of your financial health.",
    keyTakeaways: [
      "Net Worth = Total Assets minus Total Liabilities.",
      "Positive monthly cash flow (Income > Expenses + EMIs) fuels every financial goal.",
      "High income alone does not build wealth without a disciplined savings rate.",
    ],
    sections: [
      {
        heading: "Understanding Your Personal Balance Sheet",
        body: "Just like a company, your financial life has two core statements: a monthly Cash-Flow Statement (money coming in vs. money going out) and a Net Worth Statement (what you own minus what you owe). Tracking both prevents blind spots.",
        example:
          "If you hold ₹4,00,000 in savings & mutual funds and have an education loan balance of ₹1,50,000, your Net Worth is ₹2,50,000.",
      },
      {
        heading: "The 4 Pillars of Financial Wellness",
        body: "Healthy finances rest on four sequential layers: (1) Positive cash flow & budgeting, (2) Emergency reserves & insurance protection, (3) Manageable debt levels, and (4) Goal-aligned long-term investing.",
      },
    ],
    quiz: [
      {
        question: "How is Net Worth calculated?",
        options: [
          "Monthly Income minus Monthly Expenses",
          "Total Assets minus Total Liabilities",
          "Annual Salary multiplied by Age",
          "Total Investments plus Total Loans",
        ],
        correctIndex: 1,
        explanation: "Net worth equals everything you own (assets) minus everything you owe (liabilities).",
      },
      {
        question: "Which layer should generally be addressed BEFORE aggressive equity investing?",
        options: [
          "Margin trading",
          "Emergency fund and basic risk protection",
          "Buying luxury items on EMI",
          "Timing daily stock prices",
        ],
        correctIndex: 1,
        explanation: "An emergency buffer and insurance protect you from forced selling during downturns.",
      },
    ],
    sourceNote: "Educational concept aligned with RBI Financial Education fundamentals.",
  },
  {
    id: "basics-inflation-compounding",
    title: "Inflation vs. Compounding: Why Idle Cash Loses Value",
    category: "Basics of Personal Finance",
    difficulty: "Beginner",
    readingTimeMinutes: 5,
    summary:
      "Discover how silent inflation erodes purchasing power and how compounding works in your favor over multi-year horizons.",
    keyTakeaways: [
      "Real Return ≈ Nominal Return − Inflation Rate (before tax).",
      "At 6% annual inflation, living costs roughly double every ~12 years (Rule of 72).",
      "Compounding accelerates in later years, so time in the market matters deeply.",
    ],
    sections: [
      {
        heading: "The Silent Tax Called Inflation",
        body: "Keeping all long-term savings in low-interest accounts feels safe because the rupee number doesn't drop, yet its buying power shrinks every year prices rise.",
        example:
          "At 6% annual inflation, ₹1,00,000 of annual expenses today will cost roughly ₹1,79,085 after 10 years.",
      },
      {
        heading: "The Rule of 72",
        body: "Divide 72 by an annual interest or inflation rate to estimate how many years it takes for money to double (or halve in purchasing power). At 12% hypothetical annual compounding, money doubles in roughly 6 years; at 6% inflation, prices double in roughly 12 years.",
      },
    ],
    quiz: [
      {
        question: "Using the Rule of 72, roughly how many years does it take for prices to double at 6% annual inflation?",
        options: ["6 years", "12 years", "18 years", "24 years"],
        correctIndex: 1,
        explanation: "72 ÷ 6 = 12 years.",
      },
    ],
    sourceNote: "Educational illustration; hypothetical return rates are not guaranteed.",
  },
  {
    id: "budgeting-50-30-20",
    title: "Mastering the 50/30/20 Budget & Zero-Based Cash Flow",
    category: "Budgeting",
    difficulty: "Beginner",
    readingTimeMinutes: 4,
    summary:
      "Turn monthly paychecks into an automated system using Needs, Wants, and Savings buckets tailored to Indian expenses.",
    keyTakeaways: [
      "Allocate ~50% to Needs (rent, groceries, utilities, essential EMIs).",
      "Cap discretionary Wants near ~30% to avoid lifestyle creep.",
      "Automate at least 20%+ toward savings, goals, and investments on salary day.",
    ],
    sections: [
      {
        heading: "Pay Yourself First",
        body: "Most people follow Income − Expenses = Savings. Financially resilient households reverse the equation to Income − Planned Savings = Spendable Budget, automating transfers within 48 hours of salary credit.",
        example:
          "On ₹1,00,000 monthly take-home: ₹50,000 needs (including ₹20,000 EMI), ₹25,000 lifestyle wants, and ₹25,000 automated to emergency buffer & goal SIPs.",
      },
      {
        heading: "Distinguishing Fixed vs. Variable Expenses",
        body: "Fixed expenses (rent, school fees, EMIs) stay predictable month to month. Variable expenses (dining out, travel, shopping) fluctuate, and tracking them weekly exposes silent leaks like unused subscriptions.",
      },
    ],
    quiz: [
      {
        question: "In the 50/30/20 guideline, what does the '20%' bucket represent?",
        options: [
          "Dining and entertainment",
          "Housing rent only",
          "Savings, emergency buffer, and investments",
          "Credit card spending",
        ],
        correctIndex: 2,
        explanation: "At least 20% of net take-home income is recommended for savings and long-term wealth building.",
      },
    ],
    sourceNote: "Educational framework adapted from RBI Financial Literacy guidelines.",
  },
  {
    id: "budgeting-lifestyle-inflation",
    title: "Controlling Lifestyle Creep After Salary Hikes",
    category: "Budgeting",
    difficulty: "Intermediate",
    readingTimeMinutes: 4,
    summary:
      "Learn how to split annual appraisals between upgrading your quality of life and stepping up your goal contributions.",
    keyTakeaways: [
      "Commit 50% of every salary raise to stepping up savings/investments before upgrading lifestyle.",
      "Watch recurring micro-commitments (EMIs, OTT bundles, food delivery) that compound quietly.",
    ],
    sections: [
      {
        heading: "The 50% Raise Rule",
        body: "When take-home income rises by ₹15,000/month, committing at least ₹7,500 immediately to Step-Up SIPs or loan prepayment lets you enjoy a genuine lifestyle upgrade with the other ₹7,500 without derailing long-term goals.",
      },
    ],
    quiz: [
      {
        question: "What is 'lifestyle creep'?",
        options: [
          "Inflation in grocery prices",
          "Discretionary spending rising automatically as income grows, preventing higher savings",
          "Reducing fixed expenses over time",
          "Paying off a loan early",
        ],
        correctIndex: 1,
        explanation: "Lifestyle creep happens when raises get fully absorbed by higher recurring spending.",
      },
    ],
    sourceNote: "Behavioral personal finance educational module.",
  },
  {
    id: "saving-emergency-fund",
    title: "Building a Rock-Solid 6-Month Emergency Fund",
    category: "Saving",
    difficulty: "Beginner",
    readingTimeMinutes: 5,
    summary:
      "Calculate your ideal emergency corpus, pick appropriate liquid parking options, and understand when to tap it.",
    keyTakeaways: [
      "Target 3–6 months of essential expenses + EMIs (6–9 months if self-employed or with dependents).",
      "Prioritize instant liquidity and capital safety; never park emergency money in equities.",
      "Replenish the reserve immediately after any legitimate emergency withdrawal.",
    ],
    sections: [
      {
        heading: "How Much Is Enough?",
        body: "Add up only essential monthly survival costs: rent/home EMI, groceries, utilities, insurance premiums, and mandatory loan EMIs. Multiply by 6 to get a strong target buffer.",
        example:
          "If essential living expenses are ₹30,000 and EMIs are ₹20,000 (₹50,000/month total), a 6-month emergency fund equals ₹3,00,000.",
      },
      {
        heading: "Where Should Emergency Funds Live?",
        body: "Look for liquidity and low risk: a dedicated high-liquidity savings account, auto-sweep bank FD (protected up to ₹5 lakh per bank under DICGC), or liquid mutual funds for the secondary tier.",
      },
    ],
    quiz: [
      {
        question: "If your essential monthly expenses plus EMIs total ₹45,000, what is a 6-month emergency fund target?",
        options: ["₹1,35,000", "₹2,25,000", "₹2,70,000", "₹4,50,000"],
        correctIndex: 2,
        explanation: "₹45,000 × 6 months = ₹2,70,000.",
      },
    ],
    sourceNote: "Aligned with SEBI Investor Education & DICGC awareness guidelines.",
  },
  {
    id: "saving-fd-rd-liquid",
    title: "Fixed Deposits, Recurring Deposits & Liquid Options Explained",
    category: "Saving",
    difficulty: "Beginner",
    readingTimeMinutes: 5,
    summary:
      "Compare bank FDs, RDs, and savings accounts, including quarterly compounding, premature withdrawal penalties, and DICGC protection.",
    keyTakeaways: [
      "Most Indian bank FDs compound quarterly, making the effective annual yield slightly higher than the nominal rate.",
      "FD interest is taxed at your marginal income tax slab rate.",
      "DICGC insures eligible bank deposits up to ₹5 lakh per depositor per bank.",
    ],
    sections: [
      {
        heading: "FD vs. RD",
        body: "A Fixed Deposit locks in a lumpsum for a set period at a fixed interest rate. A Recurring Deposit lets you save a fixed monthly amount over time, which is useful for short-term predictable goals like annual insurance premiums or a planned trip within 1–3 years.",
      },
      {
        heading: "FD Laddering Concept",
        body: "Instead of placing ₹3,00,000 into a single 3-year FD, laddering splits it across 1-year, 2-year, and 3-year maturities. This provides periodic liquidity and reduces reinvestment interest-rate risk.",
      },
    ],
    quiz: [
      {
        question: "Under DICGC rules in India, what is the deposit insurance coverage limit per depositor per insured bank?",
        options: ["₹1,00,000", "₹2,50,000", "₹5,00,000", "Unlimited"],
        correctIndex: 2,
        explanation: "DICGC covers principal and interest combined up to ₹5,00,000 per depositor per bank.",
      },
    ],
    sourceNote: "Grounded in RBI & DICGC public depositor awareness material.",
  },
  {
    id: "investments-asset-classes",
    title: "Asset Classes 101: Equity, Debt, Gold & Cash",
    category: "Investments",
    difficulty: "Beginner",
    readingTimeMinutes: 6,
    summary:
      "Understand the core risk-return spectrum of Indian asset classes and how time horizon shapes asset allocation.",
    keyTakeaways: [
      "Higher potential long-term returns come with higher short-term volatility.",
      "Equity suits 5+ year horizons; debt/FDs suit 0–3 year horizons.",
      "Gold often acts as a portfolio diversifier and inflation hedge rather than a sole growth engine.",
    ],
    sections: [
      {
        heading: "Matching Horizon to Asset Class",
        body: "Equity represents partial ownership in businesses and has historically outpaced inflation over long periods, but can drop 20–40% in market downturns. Debt instruments (bonds, FDs, PPF) lend money for steadier interest with lower volatility.",
      },
      {
        heading: "Understanding Asset Allocation",
        body: "Instead of putting 100% of wealth in one asset, spreading allocations across equity, fixed income, and gold cushions downturns and keeps you invested calmly through market cycles.",
      },
    ],
    quiz: [
      {
        question: "Which asset category generally carries the highest short-term price volatility?",
        options: ["Bank Savings Account", "Fixed Deposits", "Equity", "Liquid Funds"],
        correctIndex: 2,
        explanation: "Equities experience higher short-term market fluctuations alongside higher long-term growth potential.",
      },
    ],
    sourceNote: "SEBI Investor Education: Asset Allocation overview. Market-linked investments carry risk.",
  },
  {
    id: "investments-metrics",
    title: "Reading Investment Metrics: CAGR, XIRR, Expense Ratio & Exit Load",
    category: "Investments",
    difficulty: "Intermediate",
    readingTimeMinutes: 5,
    summary:
      "Decode the exact terminology shown on investment factsheets so you can evaluate costs and historical performance clearly.",
    keyTakeaways: [
      "Use CAGR for one-time lumpsum returns and XIRR for periodic SIP cash flows.",
      "Lower expense ratios let more of your money stay compounded over decades.",
      "Always check exit load periods and tax holding periods before redeeming.",
    ],
    sections: [
      {
        heading: "CAGR vs. XIRR",
        body: "If you invest ₹1,00,000 once and it grows to ₹1,61,051 in 5 years, its CAGR is 10%. When you invest every month via SIP, each installment stays invested for a different duration, so XIRR gives the true annualized return across staggered dates.",
      },
      {
        heading: "Why Expense Ratios Matter",
        body: "Total Expense Ratio (TER) is deducted daily from a fund's NAV. Even a 1% annual fee difference compounds meaningfully over 15–20 years, which is why investors examine costs alongside strategy.",
      },
    ],
    quiz: [
      {
        question: "Which metric accurately measures annualized return for monthly SIP investments?",
        options: ["Simple Interest", "XIRR", "Face Value", "Dividend Yield"],
        correctIndex: 1,
        explanation: "XIRR accounts for multiple investments made on different dates.",
      },
    ],
    sourceNote: "AMFI Investor Education glossary concepts.",
  },
  {
    id: "sip-rupee-cost",
    title: "How SIPs Work: Rupee Cost Averaging & Compounding Power",
    category: "SIP & Mutual Funds",
    difficulty: "Beginner",
    readingTimeMinutes: 5,
    summary:
      "See step-by-step how investing a fixed monthly sum automates discipline and reduces market-timing stress.",
    keyTakeaways: [
      "SIP buys more units when markets dip and fewer units when markets rally.",
      "Consistency through downturns is where Rupee Cost Averaging actually works.",
      "Mutual fund returns are market-linked and never guaranteed.",
    ],
    sections: [
      {
        heading: "Rupee Cost Averaging in Action",
        body: "Suppose you invest ₹10,000 every month. When a fund's NAV is ₹100, you receive 100 units. If markets dip and NAV falls to ₹80, the same ₹10,000 buys 125 units. Continuing your SIP during dips lowers your average cost per unit.",
      },
      {
        heading: "Step-Up SIP Advantage",
        body: "Increasing your monthly SIP by even 10% every year as your salary grows can dramatically accelerate long-term wealth creation without straining your current budget.",
      },
    ],
    quiz: [
      {
        question: "When a mutual fund's NAV temporarily falls during an ongoing SIP, what happens to the number of units purchased that month?",
        options: [
          "You buy fewer units",
          "You buy more units for the same fixed amount",
          "Your SIP stops automatically",
          "Nothing changes",
        ],
        correctIndex: 1,
        explanation: "Fixed rupee investment ÷ lower NAV = more units acquired (Rupee Cost Averaging).",
      },
    ],
    sourceNote: "AMFI Mutual Funds Sahi Hai educational concept. Mutual fund investments are subject to market risks.",
  },
  {
    id: "sip-fund-types",
    title: "Understanding Mutual Fund Categories & SEBI's Riskometer",
    category: "SIP & Mutual Funds",
    difficulty: "Intermediate",
    readingTimeMinutes: 6,
    summary:
      "Navigate Equity, Debt, Hybrid, and Index funds using SEBI's standardized categorization and 6-level Riskometer.",
    keyTakeaways: [
      "Index funds passively track a market index (like Nifty 50) at relatively low cost.",
      "Debt funds invest in bonds/money-market instruments and carry interest-rate & credit risks.",
      "Always verify the Riskometer and read the Scheme Information Document (SID).",
    ],
    sections: [
      {
        heading: "Major Mutual Fund Buckets",
        body: "SEBI classifies open-ended schemes into clear categories: Equity (Large-Cap, Flexi-Cap, Mid-Cap, Small-Cap, ELSS), Debt (Liquid, Short Duration, Corporate Bond, Gilt), Hybrid (Aggressive Hybrid, Balanced Advantage), and Solution-Oriented/Index Funds.",
      },
      {
        heading: "Direct vs. Regular Plans",
        body: "Both plans invest in the exact same underlying portfolio, but Regular plans include distributor commission in a higher expense ratio, while Direct plans are bought directly from the AMC or direct platforms with a lower expense ratio.",
      },
    ],
    quiz: [
      {
        question: "What is the key difference between a Direct Plan and a Regular Plan of the same mutual fund scheme?",
        options: [
          "They invest in completely different stocks",
          "Direct plans have a lower expense ratio because no distributor commission is embedded",
          "Regular plans guarantee returns",
          "Direct plans cannot be used for SIPs",
        ],
        correctIndex: 1,
        explanation: "Both hold identical underlying portfolios; Direct plans exclude distributor trail commissions.",
      },
    ],
    sourceNote: "SEBI Mutual Fund Categorization & Investor Education framework.",
  },
  {
    id: "loans-emi-anatomy",
    title: "Anatomy of an EMI & Keeping Debt-to-Income Healthy",
    category: "Loans & EMIs",
    difficulty: "Beginner",
    readingTimeMinutes: 5,
    summary:
      "Understand how reducing-balance interest works, why early EMIs are interest-heavy, and safe DTI limits.",
    keyTakeaways: [
      "Keep total monthly EMIs below 30–35% of take-home income whenever possible.",
      "Early loan years allocate a large share of each EMI to interest rather than principal.",
      "Always compare effective interest rate, processing fees, and prepayment clauses.",
    ],
    sections: [
      {
        heading: "Inside the Reducing-Balance EMI Formula",
        body: "Every month, interest is charged on the remaining principal balance. Because the balance is highest in Year 1, interest eats up most of your EMI early on. Gradually, as principal shrinks, more of your EMI pays down principal.",
        example:
          "On a ₹30,00,000 home loan at 8.5% for 20 years (EMI ≈ ₹26,035), Month 1 pays ₹21,250 in interest and only ₹4,785 in principal!",
      },
      {
        heading: "Good Debt vs. Toxic Debt",
        body: "Asset-building or skill-building loans at moderate rates (home or education loans) differ sharply from revolving credit card debt (often 36–42% APR) or impulse consumer EMIs.",
      },
    ],
    quiz: [
      {
        question: "In the first year of a 20-year reducing-balance home loan, what makes up the larger portion of each monthly EMI?",
        options: ["Principal repayment", "Interest payment", "Processing fee", "Insurance"],
        correctIndex: 1,
        explanation: "Because outstanding principal is highest at the start, interest forms the bulk of early EMIs.",
      },
    ],
    sourceNote: "RBI Financial Awareness: Responsible Borrowing guidelines.",
  },
  {
    id: "loans-prepayment-strategy",
    title: "Debt Avalanche vs. Snowball & Smart Prepayment Math",
    category: "Loans & EMIs",
    difficulty: "Intermediate",
    readingTimeMinutes: 5,
    summary:
      "Learn structured payoff methods and see why making one extra EMI per year can shave years off a home loan.",
    keyTakeaways: [
      "Debt Avalanche targets the highest interest rate first, minimizing total interest paid.",
      "Debt Snowball targets the smallest balance first, creating quick psychological wins.",
      "Early partial prepayments reduce principal directly and yield maximum interest savings.",
    ],
    sections: [
      {
        heading: "Why Early Prepayment Is So Powerful",
        body: "Prepaying ₹1,00,000 in Year 2 of a 20-year loan eliminates 18 years of compounding interest on that ₹1,00,000. On floating-rate retail home loans in India, RBI guidelines prohibit foreclosure/prepayment penalties for individual borrowers.",
      },
    ],
    quiz: [
      {
        question: "Which debt repayment method minimizes total interest cost mathematically?",
        options: [
          "Paying minimum dues only",
          "Debt Avalanche (highest interest rate first)",
          "Taking another personal loan to pay EMIs",
          "Extending loan tenure repeatedly",
        ],
        correctIndex: 1,
        explanation: "Focusing extra repayments on the highest-interest debt saves the most interest overall.",
      },
    ],
    sourceNote: "Educational debt management concepts; verify specific loan terms with your lender.",
  },
  {
    id: "risk-insurance-basics",
    title: "Shield First: Health Insurance & Term Life Fundamentals",
    category: "Risk Management",
    difficulty: "Beginner",
    readingTimeMinutes: 5,
    summary:
      "Why financial protection comes before wealth multiplication, and how to separate insurance from investments.",
    keyTakeaways: [
      "One uninsured hospitalization can wipe out years of disciplined savings.",
      "Pure term life insurance is primarily needed if others depend on your income.",
      "Review policy sub-limits, waiting periods, and claim settlement ratios carefully.",
    ],
    sections: [
      {
        heading: "Separating Protection from Investing",
        body: "Term life insurance offers high coverage at modest premiums with zero maturity payout; its sole job is protecting dependents. Mixing investment and insurance in opaque bundled products often results in inadequate coverage and lower liquidity.",
      },
    ],
    quiz: [
      {
        question: "Who primarily needs a pure term life insurance policy?",
        options: [
          "Anyone looking for guaranteed monthly income",
          "Individuals who have financial dependents relying on their income",
          "Only retired citizens with zero dependents",
          "Short-term stock traders",
        ],
        correctIndex: 1,
        explanation: "Term insurance replaces lost income for financial dependents.",
      },
    ],
    sourceNote: "Aligned with RBI & IRDAI consumer financial literacy principles.",
  },
  {
    id: "risk-fraud-protection",
    title: "Spotting Financial Scams & Understanding SEBI Safeguards",
    category: "Risk Management",
    difficulty: "Beginner",
    readingTimeMinutes: 4,
    summary:
      "Recognize guaranteed-return red flags, verify registered intermediaries, and protect your digital financial footprint.",
    keyTakeaways: [
      "Any promise of 'guaranteed high returns' in market-linked products is a major red flag.",
      "Never share OTPs, UPI PINs, or demat login credentials.",
      "Verify investment advisers and brokers via official SEBI directories.",
    ],
    sections: [
      {
        heading: "The Golden Rule of Financial Safety",
        body: "High returns without risk do not exist. Always cross-check tips from social media groups against official filings, and ensure nominations are updated across all bank, EPF, demat, and mutual fund folios.",
      },
    ],
    quiz: [
      {
        question: "Which of the following is a classic red flag of a financial scam?",
        options: [
          "Disclosing market risk clearly",
          "Promising guaranteed 30% monthly returns with zero risk",
          "Providing a SEBI registration number verifiable on sebi.gov.in",
          "Suggesting diversification",
        ],
        correctIndex: 1,
        explanation: "Guaranteed abnormally high returns with zero risk are impossible in regulated markets.",
      },
    ],
    sourceNote: "SEBI Investor Charter & RBI Kehta Hai awareness themes.",
  },
  {
    id: "retirement-corpus-math",
    title: "Estimating Your Retirement Corpus & Safe Withdrawal Concepts",
    category: "Retirement Planning",
    difficulty: "Intermediate",
    readingTimeMinutes: 6,
    summary:
      "Calculate how inflation impacts future retirement expenses and why starting 5 years earlier changes everything.",
    keyTakeaways: [
      "Project your current annual lifestyle expenses forward using realistic inflation (e.g., 6%).",
      "A common educational thumb rule targets 25x–30x of your first-year retirement expenses as a starting ballpark.",
      "Gradually de-risk your portfolio as you approach retirement (glide path).",
    ],
    sections: [
      {
        heading: "The Cost of Waiting",
        body: "Starting a ₹15,000 monthly SIP at age 25 vs. age 35 (assuming an illustrative 11% annual return until age 60) creates a dramatically larger corpus, not because you earned more, but because you gave compounding 10 extra years at the steepest part of the curve.",
      },
      {
        heading: "India's Retirement Building Blocks",
        body: "Indian earners often combine EPF (salaried employer-matched provident fund), PPF (15-year sovereign-backed tax-exempt debt), NPS (market-linked pension tiers), and diversified long-term mutual funds.",
      },
    ],
    quiz: [
      {
        question: "Why does starting retirement investing in your 20s require a much smaller monthly contribution than starting in your 40s?",
        options: [
          "Banks pay double interest to 20-year-olds",
          "Longer time horizons let compounding generate a much larger share of the final corpus",
          "Inflation disappears after 20 years",
          "Retirement expenses do not grow",
        ],
        correctIndex: 1,
        explanation: "Compounding is exponential with time, so early rupees compound for decades longer.",
      },
    ],
    sourceNote: "Educational retirement planning principles; illustrative projections are not guaranteed.",
  },
  {
    id: "retirement-rebalancing",
    title: "Annual Portfolio Rebalancing & Tax-Aware Discipline",
    category: "Retirement Planning",
    difficulty: "Intermediate",
    readingTimeMinutes: 5,
    summary:
      "Keep your risk level aligned over time by periodically resetting drifted equity-debt allocations.",
    keyTakeaways: [
      "Market rallies can push a 60/40 portfolio to 75/25, silently increasing your risk.",
      "Rebalancing once a year (or via new monthly contributions) enforces 'buy low, trim high' discipline.",
      "Consider exit loads and capital gains tax implications before switching funds.",
    ],
    sections: [
      {
        heading: "Cash-Flow Rebalancing",
        body: "A tax-efficient way to rebalance during accumulation years is directing fresh monthly savings toward the underweight asset class instead of selling winners and triggering taxes.",
      },
    ],
    quiz: [
      {
        question: "What is the primary purpose of periodic portfolio rebalancing?",
        options: [
          "To chase last month's top-performing stock",
          "To bring your asset allocation back to your intended risk level",
          "To increase brokerage charges",
          "To eliminate all market risk permanently",
        ],
        correctIndex: 1,
        explanation: "Rebalancing maintains your target risk-return balance as asset classes move at different speeds.",
      },
    ],
    sourceNote: "General portfolio education; consult a qualified tax/SEBI professional for personal advice.",
  },
];
