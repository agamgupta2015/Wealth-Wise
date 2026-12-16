"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Loader2, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useToast } from "@/components/ui/ToastProvider";
import styles from "../Auth.module.css";

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed. Please check your credentials.");
        return;
      }
      showToast(`Welcome back, ${data.user.name}!`, "success");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setError(null);
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not sign in to demo account.");
        return;
      }
      showToast("Signed in to WealthWise Demo Account!", "success");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while launching demo.");
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <div className={styles.authPage}>
      <div className={styles.authCard}>
        <div className={styles.logoWrap}>
          <Link href="/">
            <BrandLogo showTagline />
          </Link>
        </div>

        <h1 className={styles.title}>Welcome back</h1>
        <p className={styles.subtitle}>Sign in to access your financial wellness workspace</p>

        {error && (
          <div className="ww-alert ww-alert-error" style={{ marginBottom: 16 }}>
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className="ww-field">
            <label htmlFor="email" className="ww-label">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              className="ww-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="ww-field">
            <label htmlFor="password" className="ww-label">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Enter your password"
              className="ww-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading || demoLoading}
            className="ww-btn ww-btn-primary"
            style={{ width: "100%", marginTop: 4 }}
          >
            {loading ? <Loader2 size={17} className="ww-spin" /> : null}
            <span>{loading ? "Signing in..." : "Sign In"}</span>
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        <div className={styles.divider}>or quick hackathon demo</div>

        <div className={styles.demoBox}>
          <button
            type="button"
            onClick={handleDemoLogin}
            disabled={demoLoading || loading}
            className="ww-btn ww-btn-secondary"
            style={{ width: "100%" }}
          >
            {demoLoading ? <Loader2 size={16} className="ww-spin" /> : <Sparkles size={16} />}
            <span>{demoLoading ? "Loading Demo Account..." : "1-Click Demo Login (Aarav Mehta)"}</span>
          </button>
          <div className={styles.demoCredentials}>
            Pre-populated with profile, 6-month transactions, SIP investments, loans &amp; goals.
            <br />
            Email: <code>demo@wealthwise.in</code> · Pass: <code>WealthWise@2026</code>
          </div>
        </div>

        <p className={styles.footerLink}>
          New to WealthWise? <Link href="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
