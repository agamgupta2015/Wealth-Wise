"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bot,
  Briefcase,
  CheckCircle2,
  Edit3,
  Flame,
  Landmark,
  Layers,
  Printer,
  Rocket,
  Scale,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useToast } from "@/components/ui/ToastProvider";
import { calculateRD, calculateSIP } from "@/services/calculators";
import { formatINR } from "@/utils/format";
import styles from "./Pitch.module.css";

interface TeamMember {
  name: string;
  role: string;
}

interface TeamConfig {
  teamName: string;
  organization: string;
  members: TeamMember[];
}

const DEFAULT_TEAM: TeamConfig = {
  teamName: "Team Sapphire",
  organization: "Paytm Investments & Wealth Hackathon",
  members: [
    { name: "Agam", role: "Team Lead 1 · Product & Full-Stack Architecture" },
    { name: "Chandana", role: "Team Lead 2 · AI, RAG & MCP Engineering" },
  ],
};

const STORAGE_KEY = "wealthwise_pitch_team_v2";

const SECTIONS = [
  { id: "team", label: "01 Team & Theme" },
  { id: "problem", label: "02 Problem" },
  { id: "idea", label: "03 The Idea & AI" },
  { id: "market", label: "04 Market" },
  { id: "why-paytm", label: "05 Why Paytm" },
  { id: "regulatory", label: "06 Regulatory" },
  { id: "pilot", label: "07 First Pilot" },
  { id: "needs", label: "08 What We Need" },
];

export default function HackathonPitchPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [team, setTeam] = useState<TeamConfig>(DEFAULT_TEAM);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [draftTeam, setDraftTeam] = useState<TeamConfig>(DEFAULT_TEAM);
  const [launchingDemo, setLaunchingDemo] = useState(false);

  // Interactive mini-demo inside Section 03 showing why RD/FD savers leave wealth on the table
  const [monthlySave, setMonthlySave] = useState(5000);
  const bridgeCalc = useMemo(() => {
    const years = 10;
    const bankRd7 = calculateRD({ monthlyDeposit: monthlySave, annualRate: 7, years });
    const balanced10 = calculateSIP({ monthlyInvestment: monthlySave, years, annualReturnRate: 10 });
    const equity12 = calculateSIP({ monthlyInvestment: monthlySave, years, annualReturnRate: 12 });
    return {
      totalPutIn: bankRd7.totalDeposited,
      fdSeven: bankRd7.maturityValue,
      hybridTen: balanced10.estimatedFutureValue,
      sipTwelve: equity12.estimatedFutureValue,
      gap: equity12.estimatedFutureValue - bankRd7.maturityValue,
    };
  }, [monthlySave]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as TeamConfig;
        if (parsed?.teamName && Array.isArray(parsed.members)) {
          setTeam(parsed);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  function openEditTeam() {
    setDraftTeam(JSON.parse(JSON.stringify(team)) as TeamConfig);
    setEditModalOpen(true);
  }

  function handleSaveTeam(e: React.FormEvent) {
    e.preventDefault();
    const cleaned: TeamConfig = {
      teamName: draftTeam.teamName.trim() || "Team WealthWise",
      organization: draftTeam.organization.trim() || "Paytm Investments & Wealth Hackathon",
      members: draftTeam.members
        .map((m) => ({ name: m.name.trim(), role: m.role.trim() }))
        .filter((m) => m.name.length > 0),
    };
    setTeam(cleaned);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
    } catch {
      // ignore
    }
    setEditModalOpen(false);
    showToast("Team details updated for your pitch!", "success");
  }

  async function handleLaunchPrototype() {
    setLaunchingDemo(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo: true }),
      });
      if (!res.ok) throw new Error("Failed to launch demo");
      router.push("/dashboard");
      router.refresh();
    } catch {
      router.push("/login");
    } finally {
      setLaunchingDemo(false);
    }
  }

  return (
    <div className={styles.page}>
      {/* Sticky Top Bar */}
      <header className={styles.topNav}>
        <div className={styles.topNavInner}>
          <Link href="/" aria-label="WealthWise Home">
            <BrandLogo showTagline />
          </Link>
          <div className={styles.topActions}>
            <button
              type="button"
              onClick={openEditTeam}
              className="ww-btn ww-btn-secondary ww-btn-sm"
            >
              <Edit3 size={14} />
              <span>Edit Team</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="ww-btn ww-btn-secondary ww-btn-sm"
            >
              <Printer size={14} />
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={handleLaunchPrototype}
              disabled={launchingDemo}
              className="ww-btn ww-btn-primary ww-btn-sm"
            >
              <Sparkles size={14} />
              <span>{launchingDemo ? "Opening..." : "Live Prototype"}</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Quick Section Navigator */}
      <nav className={styles.jumpBar} aria-label="Proposal sections">
        <div className={styles.jumpInner}>
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className={styles.jumpLink}>
              {s.label}
            </a>
          ))}
        </div>
      </nav>

      {/* Main Proposal Content */}
      <main className={styles.main}>
        {/* Executive Proposal Hero */}
        <section className={styles.heroCard}>
          <div className={styles.themePill}>
            <TrendingUp size={14} />
            <span>ONE-PAGE IDEA PROPOSAL · THEME 5: INVESTMENTS AND WEALTH</span>
          </div>
          <h1 className={styles.heroTitle}>
            WealthWise: <span className={styles.heroAccent}>The Trust-First Bridge</span> from
            FDs &amp; Gold to First-Time Investing
          </h1>
          <p className={styles.heroLead}>
            An AI-guided personal financial wellness layer for Paytm that removes market fear,
            checks emergency readiness first, shows transparent FD-vs-SIP math, and safely graduates
            everyday savers into their very first goal-linked SIP.
          </p>
          <div className={styles.promptQuote}>
            <strong>Hackathon Problem Statement (Theme 5: Investments &amp; Wealth):</strong>{" "}
            &ldquo;Money that grows, for people who have never invested: Many savers trust FDs and
            gold but fear markets. What gets them from saving to investing?&rdquo;
          </div>
        </section>

        {/* 01. Team and Theme */}
        <section id="team" className={styles.sectionCard}>
          <div className={styles.sectionHead}>
            <div className={styles.sectionHeadLeft}>
              <span className={styles.sectionNum}>01</span>
              <div>
                <h2 className={styles.sectionTitle}>Team and Theme</h2>
                <div className={styles.sectionSub}>Team identity, contributors, and selected hackathon track</div>
              </div>
            </div>
            <button
              type="button"
              onClick={openEditTeam}
              className={`ww-btn ww-btn-ghost ww-btn-sm ${styles.noPrint}`}
            >
              <Edit3 size={14} />
              Customize Names
            </button>
          </div>

          <div className={styles.teamMetaRow}>
            <div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 700 }}>
                Team Name
              </div>
              <div style={{ fontSize: "1.15rem", fontWeight: 700 }}>{team.teamName}</div>
              <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>{team.organization}</div>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <span className="ww-badge ww-badge-info">Theme 5: Investments &amp; Wealth</span>
              <span className="ww-badge ww-badge-teal">Track: First-Time Savers → Investors</span>
            </div>
          </div>

          <div className={styles.grid4}>
            {team.members.map((m, idx) => {
              const initials = m.name
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();
              return (
                <div key={idx} className={styles.memberChip}>
                  <div className={styles.memberAvatar}>{initials || "M"}</div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: "0.88rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {m.name}
                    </div>
                    <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>{m.role}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 02. Customer and Problem */}
        <section id="problem" className={styles.sectionCard}>
          <div className={styles.sectionHead}>
            <div className={styles.sectionHeadLeft}>
              <span className={styles.sectionNum}>02</span>
              <div>
                <h2 className={styles.sectionTitle}>Customer and Problem</h2>
                <div className={styles.sectionSub}>Who faces the barrier, how they cope today, and why existing apps fail them</div>
              </div>
            </div>
          </div>

          <div className={styles.grid3}>
            <div className={styles.subBox}>
              <div className={styles.subBoxTitle}>
                <Users size={16} color="#00BAF2" />
                Who Has the Problem
              </div>
              <p className={styles.subBoxText}>
                Salaried early-to-mid career earners (ages 22–42, earning ₹35K–₹1.5L/month) and
                digitally active Paytm UPI &amp; merchant savers across Tier-1, 2, and 3 cities who
                save consistently every month, yet have <strong>zero mutual fund or equity exposure</strong>.
              </p>
            </div>

            <div className={styles.subBox}>
              <div className={styles.subBoxTitle}>
                <Landmark size={16} color="#D97706" />
                How They Cope Today
              </div>
              <p className={styles.subBoxText}>
                Leave surplus cash in 3–4% bank accounts, renew 6.5–7.5% FDs, buy gold on festivals,
                or ask relatives/YouTube for tips. When they try brokerage apps, red/green stock
                tickers feel intimidating, so they close the app without investing.
              </p>
            </div>

            <div className={`${styles.subBox} ${styles.subBoxWarn}`}>
              <div className={styles.subBoxTitle}>
                <Flame size={16} color="#E11D48" />
                What Is Broken
              </div>
              <ul className={styles.bulletList}>
                <li><strong>Fear of Loss:</strong> Markets feel like gambling without downside education.</li>
                <li><strong>Product-First Push:</strong> Apps pitch funds before checking emergency buffer or EMIs.</li>
                <li><strong>Silent Inflation Drag:</strong> Post-tax FD returns barely beat ~6% inflation over 10+ years.</li>
              </ul>
            </div>
          </div>
        </section>

        {/* 03. The Idea & Core AI */}
        <section id="idea" className={styles.sectionCard}>
          <div className={styles.sectionHead}>
            <div className={styles.sectionHeadLeft}>
              <span className={styles.sectionNum}>03</span>
              <div>
                <h2 className={styles.sectionTitle}>The Idea &amp; AI Core</h2>
                <div className={styles.sectionSub}>Product summary and why AI is central to overcoming first-time investor fear</div>
              </div>
            </div>
          </div>

          <div className={styles.grid2}>
            <div className={`${styles.subBox} ${styles.subBoxAccent}`}>
              <div className={styles.subBoxTitle}>
                <Sparkles size={16} color="#00BAF2" />
                The Product (In 3 Sentences)
              </div>
              <p className={styles.subBoxText}>
                <strong>WealthWise</strong> is a trust-first financial wellness companion that
                guides FD and gold savers safely into their first goal-linked investments, starting
                with clarity, not stock tickers. First, it computes a transparent{" "}
                <strong>100-point Financial Health Score</strong> (verifying emergency reserves and
                EMI safety) and lets users interactively simulate FD, Inflation, and SIP trade-offs.
                Only once a saver feels safe and understands the math does it help them earmark a
                small, comfortable monthly surplus toward real life goals.
              </p>
            </div>

            <div className={styles.subBox}>
              <div className={styles.subBoxTitle}>
                <Bot size={16} color="#0284C7" />
                How AI Works as a Core Feature
              </div>
              <ul className={styles.bulletList}>
                <li>
                  <strong>Contextual Fear-Busting Coach:</strong> Uses the user&apos;s own income,
                  expenses, EMIs, and goals to answer plain-language doubts (e.g.,{" "}
                  <em>&ldquo;I save ₹50K/month. How much goes to emergency vs. SIP?&rdquo;</em>).
                </li>
                <li>
                  <strong>Deterministic Tool Calling:</strong> The LLM never guesses numbers; it
                  calls audited backend calculators for surplus, SIP, FD, EMI, and inflation math.
                </li>
                <li>
                  <strong>SEBI / RBI / AMFI Grounded RAG:</strong> Retrieves verified Indian
                  investor-education citations (e.g., DICGC ₹5L cover, Rupee Cost Averaging,
                  Riskometer) with zero return promises.
                </li>
                <li>
                  <strong>Model Context Protocol (MCP) Action Co-Pilot:</strong> Connects to Paytm
                  Money, Account Aggregator, Loans, and UPI AutoPay MCP servers to solve real user
                  headaches: auditing SIP fee drag &amp; drift, sweeping idle bank cash safely,
                  optimizing loan prepayments, and automating salary-day routing with strict{" "}
                  <strong>Human-in-the-Loop approval</strong>.
                </li>
              </ul>
            </div>
          </div>

          {/* Interactive Bridge Demo right inside the Pitch */}
          <div className={styles.bridgeBox}>
            <div className={styles.bridgeTop}>
              <div>
                <div style={{ fontWeight: 700, fontSize: "0.94rem", color: "#002970" }}>
                  Interactive Pitch Proof: Why First-Time Savers Need Visual Clarity (10-Year Horizon)
                </div>
                <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                  Slide monthly surplus to show judges how WealthWise bridges FD comfort to compounding awareness
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>Monthly Savings:</span>
                <strong className="tabular-nums" style={{ color: "#002970", fontSize: "1.05rem" }}>
                  {formatINR(monthlySave)}/mo
                </strong>
              </div>
            </div>

            <input
              type="range"
              className={`ww-slider ${styles.noPrint}`}
              min={1000}
              max={50000}
              step={1000}
              value={monthlySave}
              onChange={(e) => setMonthlySave(Number(e.target.value))}
              aria-label="Monthly savings simulation slider"
              style={{ marginBottom: 14 }}
            />

            <div className={styles.bridgeBars}>
              <div className={styles.bridgeCol}>
                <div className={styles.bridgeColLabel}>Bank RD / FD Path (~7% p.a. pre-tax)</div>
                <div className={`${styles.bridgeColVal} tabular-nums`}>
                  {formatINR(bridgeCalc.fdSeven)}
                </div>
                <div style={{ fontSize: "0.73rem", color: "var(--text-muted)" }}>
                  Invested: {formatINR(bridgeCalc.totalPutIn)} · Predictable, low real growth
                </div>
              </div>
              <div className={styles.bridgeCol}>
                <div className={styles.bridgeColLabel}>Balanced Hybrid Path (Illustrative 10%)</div>
                <div className={`${styles.bridgeColVal} tabular-nums`} style={{ color: "#0284C7" }}>
                  {formatINR(bridgeCalc.hybridTen)}
                </div>
                <div style={{ fontSize: "0.73rem", color: "var(--text-muted)" }}>
                  Stepping stone for cautious first-timers
                </div>
              </div>
              <div className={styles.bridgeCol} style={{ borderColor: "var(--accent-teal-border)" }}>
                <div className={styles.bridgeColLabel}>Diversified SIP Path (Illustrative 12%)</div>
                <div className={`${styles.bridgeColVal} tabular-nums`} style={{ color: "#002970" }}>
                  {formatINR(bridgeCalc.sipTwelve)}
                </div>
                <div style={{ fontSize: "0.73rem", color: "#059669", fontWeight: 600 }}>
                  +{formatINR(bridgeCalc.gap)} illustrative compounding gap*
                </div>
              </div>
            </div>
            <div style={{ fontSize: "0.71rem", color: "var(--text-muted)", marginTop: 10 }}>
              *Illustrative deterministic simulation only. Market-linked investments carry risk and returns are never guaranteed.
            </div>
          </div>
        </section>

        {/* 04. Market and Capture */}
        <section id="market" className={styles.sectionCard}>
          <div className={styles.sectionHead}>
            <div className={styles.sectionHeadLeft}>
              <span className={styles.sectionNum}>04</span>
              <div>
                <h2 className={styles.sectionTitle}>Market and Capture</h2>
                <div className={styles.sectionSub}>Target segment, India&apos;s saver-to-investor gap, and 12–24 month Paytm capture</div>
              </div>
            </div>
          </div>

          <div className={styles.grid4} style={{ marginBottom: 16 }}>
            <div className={styles.statBox}>
              <div className={styles.statLabel}>Digitally Active Savers</div>
              <div className={`${styles.statValue} tabular-nums`}>400M+</div>
              <div className={styles.statNote}>Active UPI users in India comfortable with digital money</div>
            </div>
            <div className={styles.statBox}>
              <div className={styles.statLabel}>Unique MF Investors</div>
              <div className={`${styles.statValue} tabular-nums`}>~55M</div>
              <div className={styles.statNote}>AMFI industry footprint (under 15% of UPI base)</div>
            </div>
            <div className={styles.statBox}>
              <div className={styles.statLabel}>Addressable Bridge Gap</div>
              <div className={`${styles.statValue} tabular-nums`}>150M+</div>
              <div className={styles.statNote}>Earners with bank/FD/gold habits but zero active SIPs</div>
            </div>
            <div className={styles.statBox} style={{ borderColor: "var(--accent-teal-border)" }}>
              <div className={styles.statLabel}>12–24 Mo Paytm Capture</div>
              <div className={`${styles.statValue} tabular-nums`}>1M–2.5M</div>
              <div className={styles.statNote}>First-time SIP investors (~₹1,200–₹5,000 Cr annualized SIP flow*)</div>
            </div>
          </div>

          <p className={styles.subBoxText}>
            <strong>Capture Logic (Directional Estimate):</strong> Converting just 1%–2% of
            Paytm&apos;s high-intent monthly transacting savers (starting with accessible ₹1,000–₹2,500
            monthly goal SIPs via UPI AutoPay) creates a durable, sticky retail AUM engine while
            lowering acquisition costs dramatically compared to standalone wealth platforms.
          </p>
        </section>

        {/* 05. Why Paytm */}
        <section id="why-paytm" className={styles.sectionCard}>
          <div className={styles.sectionHead}>
            <div className={styles.sectionHeadLeft}>
              <span className={styles.sectionNum}>05</span>
              <div>
                <h2 className={styles.sectionTitle}>Why Paytm Wins</h2>
                <div className={styles.sectionSub}>Structural advantages that standalone wealth apps cannot easily replicate</div>
              </div>
            </div>
          </div>

          <div className={styles.grid2}>
            <div className={styles.subBox}>
              <div className={styles.subBoxTitle}>
                <Layers size={16} color="#00BAF2" />
                1. Daily-Habit Distribution (Near-Zero CAC)
              </div>
              <p className={styles.subBoxText}>
                First-time savers rarely download a brokerage app out of the blue, yet they open
                Paytm daily for UPI, bills, and recharges. WealthWise meets them right inside an app
                they already trust.
              </p>
            </div>
            <div className={styles.subBox}>
              <div className={styles.subBoxTitle}>
                <TrendingUp size={16} color="#0284C7" />
                2. Opt-In Cash-Flow &amp; Surplus Context
              </div>
              <p className={styles.subBoxText}>
                Bill cycles, recurring EMI payments, and Digital Gold purchases reveal when a saver
                has genuine post-bill surplus, triggering gentle educational nudges at the exact
                moment money is idle.
              </p>
            </div>
            <div className={styles.subBox}>
              <div className={styles.subBoxTitle}>
                <ShieldCheck size={16} color="#059669" />
                3. Familiar Trust Stepping Stones (Gold &amp; FDs)
              </div>
              <p className={styles.subBoxText}>
                Paytm already hosts Digital Gold, UPI AutoPay, and Paytm Money under one roof, letting
                users graduate smoothly from Gold/FD comfort into liquid funds, hybrid funds, and
                index SIPs without switching apps.
              </p>
            </div>
            <div className={styles.subBox}>
              <div className={styles.subBoxTitle}>
                <Briefcase size={16} color="#D97706" />
                4. Merchant &amp; Soundbox Expansion Path
              </div>
              <p className={styles.subBoxText}>
                Phase 2 unlocks millions of Paytm QR/Soundbox merchants, turning daily settlement
                surpluses into automated micro-reserves and business-owner retirement goals.
              </p>
            </div>
          </div>
        </section>

        {/* 06. Regulatory and Partner Route */}
        <section id="regulatory" className={styles.sectionCard}>
          <div className={styles.sectionHead}>
            <div className={styles.sectionHeadLeft}>
              <span className={styles.sectionNum}>06</span>
              <div>
                <h2 className={styles.sectionTitle}>Regulatory and Partner Route</h2>
                <div className={styles.sectionSub}>Licensing rails, compliance boundaries, partners, and open questions</div>
              </div>
            </div>
          </div>

          <div className={styles.grid2}>
            <div className={styles.subBox}>
              <div className={styles.subBoxTitle}>
                <Scale size={16} color="#00BAF2" />
                Licences, Rails &amp; Partners Needed
              </div>
              <ul className={styles.bulletList}>
                <li>
                  <strong>Execution via Paytm Money:</strong> Leverage existing SEBI-registered
                  entity rails (Stock Broker / Investment Adviser / MF distribution architecture)
                  for mutual fund, ETF, and NPS onboarding.
                </li>
                <li>
                  <strong>KYC &amp; Mandates:</strong> SEBI KRA / CKYC + DigiLocker eKYC paired with{" "}
                  <strong>NPCI UPI AutoPay</strong> for frictionless ₹500+ SIP setup.
                </li>
                <li>
                  <strong>Data Aggregation:</strong> Opt-in <strong>RBI Account Aggregator (AA)</strong>{" "}
                  partner (e.g., Finvu / Sahamati ecosystem) to auto-populate FDs, bank balances, and EMIs.
                </li>
                <li>
                  <strong>Safe-Anchor Partners:</strong> Scheduled commercial bank / small finance
                  bank FD partners (DICGC coverage up to ₹5L clearly disclosed) for emergency buffers.
                </li>
              </ul>
            </div>

            <div className={styles.subBox}>
              <div className={styles.subBoxTitle}>
                <ShieldCheck size={16} color="#D97706" />
                Compliance Guardrails &amp; Open Questions
              </div>
              <ul className={styles.bulletList}>
                <li>
                  <strong>Education vs. Advice Separation:</strong> WealthWise AI stays strictly
                  educational: deterministic math, SEBI Riskometer transparency, zero guaranteed
                  return promises, zero individual stock tips.
                </li>
                <li>
                  <strong>Open Question 1:</strong> Exact SEBI compliance sign-off on conversational
                  AI transitioning from educational asset-allocation buckets to scheme discovery
                  (RIA vs. execution-only direct journey).
                </li>
                <li>
                  <strong>Open Question 2:</strong> Balancing AA bank-linking consent UX so first-time
                  savers do not drop off before seeing their Financial Health Score (hence our fast
                  manual 60-second fallback!).
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* 07. First Pilot */}
        <section id="pilot" className={styles.sectionCard}>
          <div className={styles.sectionHead}>
            <div className={styles.sectionHeadLeft}>
              <span className={styles.sectionNum}>07</span>
              <div>
                <h2 className={styles.sectionTitle}>First Pilot (30–60 Day Validation Test)</h2>
                <div className={styles.sectionSub}>Controlled experiment design, north-star metric, and explicit go/kill gate</div>
              </div>
            </div>
          </div>

          <div className={styles.grid3}>
            <div className={styles.subBox}>
              <div className={styles.subBoxTitle}>
                <Rocket size={16} color="#00BAF2" />
                45-Day Cohort Design
              </div>
              <p className={styles.subBoxText}>
                Target <strong>25,000 opt-in Paytm UPI &amp; Digital Gold savers</strong> who have
                never started a mutual fund SIP (50% WealthWise guided wellness journey vs. 50%
                control standard MF banner). Guided flow: 60-sec Health Score → FD vs. SIP Simulator
                → AI Q&amp;A → Starter ₹500–₹1,000 Goal SIP via UPI AutoPay.
              </p>
            </div>

            <div className={`${styles.subBox} ${styles.subBoxAccent}`}>
              <div className={styles.subBoxTitle}>
                <Target size={16} color="#059669" />
                Metric That Proves the Idea
              </div>
              <ul className={styles.bulletList}>
                <li>
                  <strong>Primary Activation:</strong>{" "}
                  <span style={{ color: "#002970", fontWeight: 800 }}>≥ 8%</span> first-time saver-to-SIP conversion
                  within 30 days (vs. ~2–3% cold banner baseline).
                </li>
                <li>
                  <strong>Stickiness Proof:</strong>{" "}
                  <span style={{ color: "#002970", fontWeight: 800 }}>≥ 75%</span> complete their 2nd monthly SIP
                  installment at Day 60 (proving genuine confidence, not promo-hunting).
                </li>
              </ul>
            </div>

            <div className={`${styles.subBox} ${styles.subBoxWarn}`}>
              <div className={styles.subBoxTitle}>
                <CheckCircle2 size={16} color="#D97706" />
                Metric That Kills / Pivots It
              </div>
              <p className={styles.subBoxText}>
                If first-time SIP activation lands <strong>&lt; 3.5%</strong> OR 60-day retention
                falls <strong>&lt; 50%</strong> despite high simulator engagement, we kill direct
                equity-SIP nudges and pivot the first step to an ultra-low-volatility{" "}
                <strong>Liquid Fund / FD Ladder stepping stone</strong>.
              </p>
            </div>
          </div>
        </section>

        {/* 08. What You Need */}
        <section id="needs" className={styles.sectionCard}>
          <div className={styles.sectionHead}>
            <div className={styles.sectionHeadLeft}>
              <span className={styles.sectionNum}>08</span>
              <div>
                <h2 className={styles.sectionTitle}>What We Need to Execute the Pilot</h2>
                <div className={styles.sectionSub}>Lean 60-day pilot pod, budget estimate, data access, and ecosystem partners</div>
              </div>
            </div>
          </div>

          <div className={styles.grid4}>
            <div className={styles.subBox}>
              <div className={styles.subBoxTitle}>People (6.5 FTE Pod)</div>
              <ul className={styles.bulletList}>
                <li>1 Product Manager</li>
                <li>2 Full-Stack Engineers</li>
                <li>1 AI / RAG Engineer</li>
                <li>1 Fintech UI/UX Designer</li>
                <li>0.5 Compliance / Legal Lead</li>
              </ul>
            </div>

            <div className={styles.subBox}>
              <div className={styles.subBoxTitle}>Budget (₹12–18 Lakhs)</div>
              <ul className={styles.bulletList}>
                <li>AI API + Vector DB: ₹2–3L</li>
                <li>AA / KYC &amp; Cloud Infra: ₹3–4L</li>
                <li>User Research &amp; Pilot Ops: ₹5–8L</li>
                <li>Legal &amp; Compliance Audit: ₹2–3L</li>
              </ul>
            </div>

            <div className={styles.subBox}>
              <div className={styles.subBoxTitle}>Data Access (Opt-In)</div>
              <ul className={styles.bulletList}>
                <li>Non-investor UPI/Gold cohort eligibility flag</li>
                <li>Account Aggregator sandbox &amp; prod consent flow</li>
                <li>Approved SEBI/AMFI educational knowledge corpus</li>
              </ul>
            </div>

            <div className={styles.subBox}>
              <div className={styles.subBoxTitle}>Key Partners</div>
              <ul className={styles.bulletList}>
                <li><strong>Paytm Money</strong> (KYC + MF execution)</li>
                <li><strong>NPCI</strong> (UPI AutoPay mandates)</li>
                <li><strong>RBI AA FIP/FIU</strong> partner</li>
                <li><strong>AMFI / Partner Banks</strong> (FD &amp; literacy)</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Live Prototype CTA */}
        <section className={`${styles.ctaCard} ${styles.noPrint}`}>
          <div>
            <h2 style={{ fontSize: "1.25rem", marginBottom: 4 }}>
              Don&apos;t Just Read the Proposal: Test the Working Prototype
            </h2>
            <p style={{ color: "#BAE6FD", fontSize: "0.9rem" }}>
              Explore WealthWise live with real Financial Health scoring, 7 calculators, Goal
              Planner, Learning Centre, and our SEBI/RBI-grounded AI Assistant.
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => window.print()}
              className="ww-btn ww-btn-secondary"
            >
              <Printer size={16} />
              Export Proposal PDF
            </button>
            <button
              type="button"
              onClick={handleLaunchPrototype}
              disabled={launchingDemo}
              className="ww-btn ww-btn-primary"
            >
              <Sparkles size={16} />
              {launchingDemo ? "Launching..." : "Launch Live Demo Dashboard"}
              <ArrowRight size={16} />
            </button>
          </div>
        </section>

        <p className={styles.disclaimerFoot}>
          WealthWise is an educational personal financial wellness concept and prototype built for
          the Paytm Investments &amp; Wealth Hackathon. Market figures are directional industry
          estimates; all projections are illustrative and not guaranteed returns.
        </p>
      </main>

      {/* Edit Team Modal */}
      {editModalOpen && (
        <div className="ww-modal-backdrop" onClick={() => setEditModalOpen(false)}>
          <div className="ww-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ww-modal-header">
              <h3>Customize Team &amp; Presenter Details</h3>
              <button
                type="button"
                className="ww-btn ww-btn-ghost ww-btn-sm"
                onClick={() => setEditModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveTeam} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="ww-field">
                <label className="ww-label">Team Name</label>
                <input
                  type="text"
                  required
                  className="ww-input"
                  value={draftTeam.teamName}
                  onChange={(e) => setDraftTeam((t) => ({ ...t, teamName: e.target.value }))}
                />
              </div>
              <div className="ww-field">
                <label className="ww-label">Hackathon / Organization Subtitle</label>
                <input
                  type="text"
                  className="ww-input"
                  value={draftTeam.organization}
                  onChange={(e) => setDraftTeam((t) => ({ ...t, organization: e.target.value }))}
                />
              </div>

              <div style={{ marginTop: 4 }}>
                <div className="ww-label" style={{ marginBottom: 8 }}>
                  Team Members (leave blank to omit)
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {draftTeam.members.map((m, i) => (
                    <div key={i} className={styles.grid2}>
                      <input
                        type="text"
                        className="ww-input"
                        placeholder={`Member ${i + 1} Name`}
                        value={m.name}
                        onChange={(e) => {
                          const next = [...draftTeam.members];
                          next[i] = { ...next[i], name: e.target.value };
                          setDraftTeam((t) => ({ ...t, members: next }));
                        }}
                      />
                      <input
                        type="text"
                        className="ww-input"
                        placeholder="Role (e.g., AI Engineer)"
                        value={m.role}
                        onChange={(e) => {
                          const next = [...draftTeam.members];
                          next[i] = { ...next[i], role: e.target.value };
                          setDraftTeam((t) => ({ ...t, members: next }));
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="ww-modal-footer">
                <button
                  type="button"
                  className="ww-btn ww-btn-secondary"
                  onClick={() => setEditModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="ww-btn ww-btn-primary">
                  Save Team Info
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
