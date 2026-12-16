"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bot,
  BookOpen,
  Calculator,
  CheckCircle2,
  HeartPulse,
  LayoutDashboard,
  Lock,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useToast } from "@/components/ui/ToastProvider";
import styles from "./Landing.module.css";

const MODULES = [
  {
    icon: LayoutDashboard,
    title: "Intelligent Wealth Dashboard",
    desc: "Live income, expenses, EMIs, net worth, investment allocation, cash-flow trends, and data-driven insights in one command center.",
  },
  {
    icon: HeartPulse,
    title: "100-Point Financial Health Engine",
    desc: "Transparent deterministic scoring across savings rate, debt-to-income, emergency coverage, investments, and balance-sheet resilience.",
  },
  {
    icon: Calculator,
    title: "7 Interactive Investment Simulators",
    desc: "Live sliders and Recharts projections for SIP, Lumpsum, FD, RD, Inflation, Loan EMI, and Loan Prepayment scenario comparison.",
  },
  {
    icon: Target,
    title: "Goal-Based Wealth Planner",
    desc: "Plan emergency shields, home down payments, education, or retirement with required monthly savings and projected completion dates.",
  },
  {
    icon: Bot,
    title: "AI Assistant with Tool Calling & RAG",
    desc: "Context-aware OpenAI financial educator powered by deterministic math tools and SEBI, RBI, and AMFI educational citations.",
  },
  {
    icon: BookOpen,
    title: "Financial Learning Centre",
    desc: "Bite-sized modules with interactive knowledge checks across budgeting, SIPs, debt management, risk protection, and retirement.",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [launchingDemo, setLaunchingDemo] = useState(false);

  async function handleLaunchDemo() {
    setLaunchingDemo(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo: true }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Unable to launch demo");
      }
      showToast("Welcome to the WealthWise live hackathon demo!", "success");
      router.push("/dashboard");
      router.refresh();
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Demo launch failed", "error");
    } finally {
      setLaunchingDemo(false);
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <BrandLogo showTagline />
          <nav className={styles.headerNav}>
            <a href="#modules" className={styles.navItem}>
              Platform
            </a>
            <a href="#safety" className={styles.navItem}>
              Safety & RAG
            </a>
            <Link href="/login" className="ww-btn ww-btn-ghost ww-btn-sm">
              Sign In
            </Link>
            <Link href="/register" className="ww-btn ww-btn-primary ww-btn-sm">
              Get Started
              <ArrowRight size={15} />
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className={styles.hero}>
          <div className={styles.heroGrid}>
            <div className={styles.heroCopy}>
              <div className={styles.eyebrow}>
                <Sparkles size={14} />
                <span>AI-Powered Personal Financial Wellness Platform</span>
              </div>
              <h1 className={styles.heroTitle}>
                Your Money.
                <br />
                Your Future.{" "}
                <span className={styles.heroHighlight}>Your Decisions.</span>
              </h1>
              <p className={styles.heroSubtitle}>
                WealthWise brings your cash flow, financial health score, 7 interactive investment
                simulators, goal tracking, and a grounded AI financial educator into one sleek
                Indian personal finance workspace.
              </p>

              <div className={styles.heroActions}>
                <button
                  type="button"
                  onClick={handleLaunchDemo}
                  disabled={launchingDemo}
                  className="ww-btn ww-btn-primary ww-btn-lg"
                >
                  <Sparkles size={18} />
                  {launchingDemo ? "Launching Demo..." : "Try Live Demo Account"}
                </button>
                <Link href="/register" className="ww-btn ww-btn-secondary ww-btn-lg">
                  Create Free Account
                  <ArrowRight size={17} />
                </Link>
              </div>

              <div className={styles.trustRow}>
                <span>
                  <CheckCircle2 size={15} /> Deterministic Math Engine
                </span>
                <span>
                  <CheckCircle2 size={15} /> SEBI / RBI / AMFI Grounded RAG
                </span>
                <span>
                  <CheckCircle2 size={15} /> Zero Guaranteed-Return Claims
                </span>
              </div>
            </div>

            {/* Live Fintech Product Showcase Card */}
            <div className={styles.showcaseWrap}>
              <div className={styles.showcaseCard}>
                <div className={styles.showcaseTop}>
                  <div>
                    <div className={styles.showcaseLabel}>Financial Health Score</div>
                    <div className={styles.showcaseScoreRow}>
                      <span className={`${styles.showcaseScore} tabular-nums`}>84</span>
                      <span className={styles.showcaseMax}>/ 100</span>
                      <span className="ww-badge ww-badge-success">Excellent</span>
                    </div>
                  </div>
                  <div className={styles.miniPulse}>
                    <TrendingUp size={20} />
                  </div>
                </div>

                <div className={styles.showcaseMetrics}>
                  <div className={styles.showcaseMetricBox}>
                    <span>Monthly Surplus</span>
                    <strong className="tabular-nums">₹45,000</strong>
                    <small className={styles.positiveText}>39.1% savings rate</small>
                  </div>
                  <div className={styles.showcaseMetricBox}>
                    <span>Investments</span>
                    <strong className="tabular-nums">₹8,65,000</strong>
                    <small className={styles.tealText}>5 diversified buckets</small>
                  </div>
                  <div className={styles.showcaseMetricBox}>
                    <span>Emergency Shield</span>
                    <strong className="tabular-nums">4.4 mos</strong>
                    <small className={styles.warnText}>Target: 6 months</small>
                  </div>
                  <div className={styles.showcaseMetricBox}>
                    <span>EMI-to-Income</span>
                    <strong className="tabular-nums">18.7%</strong>
                    <small className={styles.positiveText}>Healthy (&lt; 30%)</small>
                  </div>
                </div>

                <div className={styles.showcaseAiBox}>
                  <div className={styles.showcaseAiHeader}>
                    <Bot size={15} />
                    <span>WealthWise AI + Deterministic Tool Call</span>
                  </div>
                  <p>
                    &ldquo;On ₹1,00,000 income, ₹30,000 expenses, and ₹20,000 EMI, your exact monthly
                    surplus is <strong>₹50,000</strong>. Prioritize a ₹3,00,000 6-month liquid
                    emergency shield first before scaling long-term goal SIPs.&rdquo;
                  </p>
                  <div className={styles.showcaseCitations}>
                    <span className="ww-badge ww-badge-teal">SEBI Financial Planning Guide</span>
                    <span className="ww-badge ww-badge-info">RBI Budgeting Handbook</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Modules Grid */}
        <section id="modules" className={styles.section}>
          <div className={styles.sectionHeader}>
            <span className="ww-badge ww-badge-teal">Complete Ecosystem</span>
            <h2>Everything You Need for Confident Money Decisions</h2>
            <p>
              Built with real financial calculations, persistent storage, interactive Recharts
              analytics, and responsible AI education.
            </p>
          </div>

          <div className={styles.moduleGrid}>
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div key={mod.title} className={`ww-card ww-card-interactive ${styles.moduleCard}`}>
                  <div className={styles.moduleIcon}>
                    <Icon size={22} />
                  </div>
                  <h3>{mod.title}</h3>
                  <p>{mod.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Financial Safety & Transparency */}
        <section id="safety" className={styles.section}>
          <div className={styles.safetyCard}>
            <div className={styles.safetyIconWrap}>
              <ShieldCheck size={30} />
            </div>
            <div className={styles.safetyCopy}>
              <h2>Built for Financial Safety, Transparency &amp; Reliability</h2>
              <p>
                WealthWise is a financial wellness and educational platform. All numbers (SIP
                projections, EMI amortization, inflation purchasing power, and your 100-point health
                score) are computed deterministically in audited TypeScript functions, never guessed
                by an LLM.
              </p>
              <div className={styles.safetyBullets}>
                <div>
                  <Lock size={15} />
                  <span>JWT HTTP-only sessions &amp; bcrypt password hashing with strict user isolation</span>
                </div>
                <div>
                  <ShieldCheck size={15} />
                  <span>No guaranteed-return claims, no stock tips, and clear SEBI educational disclosures</span>
                </div>
              </div>
            </div>
            <div className={styles.safetyCta}>
              <button
                type="button"
                onClick={handleLaunchDemo}
                disabled={launchingDemo}
                className="ww-btn ww-btn-primary ww-btn-lg"
              >
                Explore Demo Now
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <BrandLogo compact inverted />
          <p>
            Educational personal financial wellness platform. WealthWise is not a SEBI-registered
            investment adviser. Market-linked investments are subject to market risks.
          </p>
        </div>
      </footer>
    </div>
  );
}
