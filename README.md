# Paytm | WealthWise: AI Personal Financial Wellness & MCP Co-Pilot

> **Your Money. Your Future. Your Decisions.**
> Built by **Team Sapphire** (Agam & Chandana) for the **Paytm Investments & Wealth Hackathon** (Theme 5: Investments & Wealth)

WealthWise is a full-stack personal financial wellness and wealth management platform designed to help cautious Indian FD and gold savers become confident first-time investors. It unifies cash-flow tracking, a transparent 100-point Financial Health Score, 7 deterministic investment & loan simulators, goal-based wealth planning, a 16-lesson Financial Learning Centre, an AI Financial Assistant powered by deterministic tool calling + SEBI/RBI/AMFI/DICGC RAG, and a **Paytm AI Autopilot (JSON-RPC 2.0 MCP Co-Pilot)** with Human-in-the-Loop approval.

---

## Core Modules

1. **Intelligent Financial Dashboard (`/dashboard`)**: Live KPIs (Monthly Income, Expenses, Outstanding Loans, Monthly EMI, Monthly Savings, Current Investments, Savings Rate, Financial Health Score), 6-month Income vs. Expense trend chart, Monthly Cash-Flow breakdown, Investment Allocation donut chart, Goal progress bars, Recent Financial Activity, and dynamic personalized insights.
2. **Financial Health Assessment (`/financial-health`)**: Interactive 10-field assessment with live deterministic 100-point weighted scoring (Savings Rate 25 pts, Debt-to-Income 25 pts, Emergency Fund Coverage 25 pts, Investment Ratio 15 pts, Net Asset Cushion 10 pts), pillar charts, improvement areas, and actionable educational suggestions.
3. **Transactions Ledger (`/transactions`)**: Full CRUD ledger for Income, Expenses, Investments/SIPs, and EMIs with type filters, instant search, category breakdown chart, and CSV export.
4. **7-in-1 Investment & Loan Simulator (`/simulator`)**: Deterministic TypeScript calculators with interactive sliders, Recharts visualizations, multi-scenario comparisons, explicit assumptions, and SEBI-aligned disclaimers:
   - **SIP Calculator** (with Annual Step-Up SIP + 4-scenario comparison)
   - **Lumpsum Calculator**
   - **Fixed Deposit (FD)** (quarterly/monthly/half-yearly/yearly compounding + effective yield)
   - **Recurring Deposit (RD)** (Indian quarterly compounding convention)
   - **Inflation & Purchasing Power Calculator**
   - **Loan EMI Calculator** (reducing-balance amortization schedule)
   - **Loan Prepayment Calculator** (interest saved, tenure reduced, original vs. prepaid balance chart)
5. **Financial Goal Planner (`/goals`)**: Create, edit, delete, and record contributions toward Emergency Funds, House Down Payments, Cars, Education, Travel, or Retirement with required monthly savings, projected completion dates, and on-track indicators.
6. **AI Financial Education Assistant & RAG (`/assistant`)**: Persistent multi-session AI chat using OpenAI Function/Tool Calling (`calculate_monthly_surplus`, `calculate_sip_projection`, `calculate_loan_emi`, `calculate_inflation_impact`, `search_financial_knowledge`) + user profile/goal context + direct RAG Knowledge Base Explorer citing SEBI/RBI/AMFI/DICGC/PFRDA materials.
7. **Paytm AI Autopilot / MCP Hub (`/autopilot`)**: Live JSON-RPC 2.0 Model Context Protocol (`POST /api/mcp`, v2024-11-05) solving 6 real everyday money headaches with explicit Human-in-the-Loop approval and immutable audit trails:
   - `paytm_audit_sip_portfolio`: SIP Fee-Drag & Tax-Aware Rebalance X-Ray
   - `paytm_scan_idle_cash_leak`: Idle Bank Cash & 6-Month Emergency Shield Sweep
   - `paytm_optimize_loan_vs_sip`: Debt Avalanche Loan Prepayment vs. SIP Optimizer
   - `paytm_build_salary_autopilot`: Salary-Day NPCI UPI AutoPay Router
   - `paytm_detect_spending_leaks`: UPI Spend-Leak to Micro-SIP Converter
   - `paytm_build_trust_ladder`: Fear-to-Confidence Trust Ladder (see module 8)
8. **Trust Ladder (`/trust`)**: Built for the FD and gold saver who fears that money in mutual funds will sink. It runs on in-house models, with no external AI call:
   - **Fear classifier** (`src/services/fear-classifier.ts`): a Naive Bayes model over words and character trigrams, trained on labelled English, Hinglish and Hindi sentences, that reads which fear is speaking (loss, fraud, lock-in, complexity, family stories).
   - **Monte Carlo risk engine** (`src/services/risk-engine.ts`): simulates 2,000 futures to show, for the user's own amount, how often it ends in a loss, how that shrinks with time, and how it compares with a bank FD.
   - **Comfort-limit sizing**: the user states the largest temporary fall they can tolerate; the engine picks the highest equity share whose bad-case first-year fall stays inside it.
   - **4-step ladder**: safety net, a small withdrawal drill, a first staged investment, then a monthly SIP. Each step needs explicit approval, steps cannot be skipped, and amounts are recomputed on the server at execution.
   - **Paytm gateway** (`src/services/paytm-gateway.ts`): the single interface every order goes through. Only a sandbox adapter exists today; a live Paytm adapter would be added here.
   - The assistant remembers the user's worry and comfort limit across chats, and every rupee or percent figure in a model-written reply is checked against tool outputs (`src/services/number-verifier.ts`); untraceable figures are flagged.
   - Risk figures come from stated planning assumptions, not a fit to historical market data.
9. **Financial Learning Centre (`/learning`)**: 16 structured lessons across 8 Indian personal finance tracks with reading times, Beginner/Intermediate badges, real INR examples, interactive knowledge-check quizzes, and persistent completion progress.
10. **User Profile, Portfolio & Settings (`/profile`, `/settings`)**: Manage personal details, tracked `Investment` holdings, active `Loan` records, password security, JSON data export, and live runtime integration status.

---

## Technology Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Recharts, Lucide React, Custom CSS Design System + CSS Modules (**zero Tailwind CSS**).
- **Backend:** Next.js Route Handlers (30 REST + MCP API routes), Zod request validation, JWT HTTP-only cookie authentication (`jose`) + `bcryptjs` password hashing, Edge route-protection middleware.
- **Database & Models:** Mongoose ODM with **11 dedicated collections**:
  `User`, `FinancialProfile`, `FinancialTransaction`, `Goal`, `Investment`, `Loan`, `ChatSession`, `ChatMessage`, `LearningProgress`, `KnowledgeDocument`, `McpActionLog`.
- **AI, RAG & MCP:** OpenAI API (`gpt-4o-mini` + `text-embedding-3-small`), deterministic tool calling, document chunking, optional ChromaDB HTTP vector store integration, JSON-RPC 2.0 MCP Server, and automatic local fallback store when external credentials are not configured.

---

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Key environment variables:
- `MONGODB_URI`: Your MongoDB Atlas or local MongoDB connection string. If omitted, WealthWise runs automatically with a persistent local store (and `/tmp` fallback on serverless runtimes).
- `JWT_SECRET`: Strong secret string for signing HTTP-only JWT session cookies.
- `OPENAI_API_KEY`: Your OpenAI API key for live GPT completions, tool calling, and embeddings. If omitted, WealthWise runs with its local deterministic tool + RAG retrieval engine.
- `CHROMA_URL` *(optional)*: URL of a running ChromaDB instance for vector search.
- `PAYTM_GATEWAY_MODE` *(optional)*: leave unset for the sandbox. `live` is reserved for a real Paytm adapter, which is not implemented yet.

### 3. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

Demo Account (1-Click Demo Login on `/login`):
- **Email:** `demo@wealthwise.in`
- **Password:** `WealthWise@2026`

### 4. Run Tests & Production Build
```bash
npm run typecheck
npm test
npm run build
```

---

## Deploying to Vercel

1. Import this GitHub repository into [Vercel](https://vercel.com/new).
2. Add optional environment variables (`MONGODB_URI`, `JWT_SECRET`, `OPENAI_API_KEY`) in Project Settings.
3. Deploy (zero additional build configuration required for Next.js 15 App Router).

---

## Pitch Deliverables & Docs

- [API Documentation](docs/API.md)
- [Team Sapphire 14-Slide Pitch Deck (PPTX)](docs/Team-Sapphire-WealthWise-Pitch.pptx)
- [Team Sapphire Pitch Proposal (PDF)](docs/Team-Sapphire-WealthWise-Pitch.pdf)
- [Complete Feature Guide (PDF)](docs/WealthWise-Complete-Feature-Guide.pdf)

---

## Financial Safety & Educational Disclaimer

WealthWise is strictly an **educational personal financial wellness platform**. It is **not** a SEBI-registered Investment Adviser (RIA), broker, or distributor. All investment simulations use clearly labeled illustrative assumptions; market-linked investments are subject to market risks and returns are never guaranteed. All financial metrics are calculated via audited, deterministic TypeScript formulas rather than LLM guesswork.
