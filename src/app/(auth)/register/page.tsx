"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useToast } from "@/components/ui/ToastProvider";
import styles from "../Auth.module.css";

export default function RegisterPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [occupation, setOccupation] = useState("");
  const [age, setAge] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          occupation: occupation || undefined,
          age: age ? Number(age) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const detailMsg = data.details?.[0]?.message;
        setError(detailMsg || data.error || "Registration failed.");
        return;
      }
      showToast("Account created! Let's set up your financial health profile.", "success");
      router.push("/financial-health");
      router.refresh();
    } catch {
      setError("Network error while creating account. Please try again.");
    } finally {
      setLoading(false);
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

        <h1 className={styles.title}>Create your account</h1>
        <p className={styles.subtitle}>Start making smarter, data-backed financial decisions</p>

        {error && (
          <div className="ww-alert ww-alert-error" style={{ marginBottom: 16 }}>
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className="ww-field">
            <label htmlFor="name" className="ww-label">
              Full Name
            </label>
            <input
              id="name"
              type="text"
              required
              placeholder="Priya Sharma"
              className="ww-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="ww-field">
            <label htmlFor="email" className="ww-label">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              placeholder="priya@example.com"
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
              minLength={6}
              autoComplete="new-password"
              placeholder="At least 6 characters"
              className="ww-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div className={styles.row2}>
            <div className="ww-field">
              <label htmlFor="occupation" className="ww-label">
                Occupation (Optional)
              </label>
              <input
                id="occupation"
                type="text"
                placeholder="Software Engineer"
                className="ww-input"
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
              />
            </div>
            <div className="ww-field">
              <label htmlFor="age" className="ww-label">
                Age (Optional)
              </label>
              <input
                id="age"
                type="number"
                min={18}
                max={100}
                placeholder="28"
                className="ww-input"
                value={age}
                onChange={(e) => setAge(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="ww-btn ww-btn-primary"
            style={{ width: "100%", marginTop: 4 }}
          >
            {loading ? <Loader2 size={17} className="ww-spin" /> : null}
            <span>{loading ? "Creating account..." : "Create Free Account"}</span>
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        <p className={styles.footerLink}>
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
