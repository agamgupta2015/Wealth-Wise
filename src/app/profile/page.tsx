"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Save, Plus, Trash2, Loader2, X, TrendingUp, Landmark } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import {
  InvestmentCategory,
  InvestmentRecord,
  LoanRecord,
  LoanType,
  SafeUser,
} from "@/types";
import { formatINR } from "@/utils/format";
import styles from "./Profile.module.css";

const INVESTMENT_CATEGORIES: InvestmentCategory[] = [
  "Equity Mutual Funds",
  "Index Funds",
  "Fixed Deposits",
  "PPF / EPF",
  "Gold / SGB",
  "Direct Equity",
  "Debt Funds",
  "NPS",
];

const LOAN_TYPES: LoanType[] = [
  "Home Loan",
  "Car Loan",
  "Education Loan",
  "Personal Loan",
  "Credit Card EMI",
  "Other",
];

export default function ProfilePage() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);

  // User profile form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [occupation, setOccupation] = useState("");
  const [age, setAge] = useState("");
  const [riskProfile, setRiskProfile] = useState<"Conservative" | "Moderate" | "Growth">("Moderate");

  // Portfolio & Loans
  const [investments, setInvestments] = useState<InvestmentRecord[]>([]);
  const [loans, setLoans] = useState<LoanRecord[]>([]);

  // Modals
  const [invModalOpen, setInvModalOpen] = useState(false);
  const [invSaving, setInvSaving] = useState(false);
  const [invForm, setInvForm] = useState({
    name: "",
    category: "Index Funds" as InvestmentCategory,
    investedAmount: "100000",
    currentValue: "115000",
    monthlySip: "10000",
    expectedReturnRate: "11",
    notes: "",
  });

  const [loanModalOpen, setLoanModalOpen] = useState(false);
  const [loanSaving, setLoanSaving] = useState(false);
  const [loanForm, setLoanForm] = useState({
    name: "",
    loanType: "Home Loan" as LoanType,
    principalAmount: "1500000",
    outstandingBalance: "1200000",
    interestRate: "8.75",
    monthlyEmi: "15000",
    remainingMonths: "120",
  });

  const [deleteTarget, setDeleteTarget] = useState<{
    kind: "investment" | "loan";
    id: string;
    name: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [meRes, invRes, loanRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/investments", { cache: "no-store" }),
        fetch("/api/loans", { cache: "no-store" }),
      ]);
      if (meRes.ok) {
        const { user } = (await meRes.json()) as { user: SafeUser };
        setName(user.name || "");
        setEmail(user.email || "");
        setPhone(user.phone || "");
        setOccupation(user.occupation || "");
        setAge(user.age ? String(user.age) : "");
        setRiskProfile(user.riskProfile || "Moderate");
      }
      if (invRes.ok) {
        const d = await invRes.json();
        setInvestments(d.investments || []);
      }
      if (loanRes.ok) {
        const d = await loanRes.json();
        setLoans(d.loans || []);
      }
    } catch {
      showToast("Unable to load profile data.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          occupation: occupation.trim(),
          age: age ? Number(age) : undefined,
          riskProfile,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      showToast("Profile updated successfully!", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not update profile", "error");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAddInvestment(e: React.FormEvent) {
    e.preventDefault();
    setInvSaving(true);
    try {
      const res = await fetch("/api/investments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: invForm.name.trim(),
          category: invForm.category,
          investedAmount: Number(invForm.investedAmount) || 0,
          currentValue: Number(invForm.currentValue) || 0,
          monthlySip: Number(invForm.monthlySip) || 0,
          expectedReturnRate: Number(invForm.expectedReturnRate) || 10,
          notes: invForm.notes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add investment");
      showToast("Investment holding added to portfolio!", "success");
      setInvModalOpen(false);
      setInvForm((f) => ({ ...f, name: "", notes: "" }));
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not add investment", "error");
    } finally {
      setInvSaving(false);
    }
  }

  async function handleAddLoan(e: React.FormEvent) {
    e.preventDefault();
    setLoanSaving(true);
    try {
      const res = await fetch("/api/loans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: loanForm.name.trim(),
          loanType: loanForm.loanType,
          principalAmount: Number(loanForm.principalAmount) || 1,
          outstandingBalance: Number(loanForm.outstandingBalance) || 0,
          interestRate: Number(loanForm.interestRate) || 9,
          monthlyEmi: Number(loanForm.monthlyEmi) || 0,
          remainingMonths: Number(loanForm.remainingMonths) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add loan");
      showToast("Loan record saved!", "success");
      setLoanModalOpen(false);
      setLoanForm((f) => ({ ...f, name: "" }));
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not add loan", "error");
    } finally {
      setLoanSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const endpoint =
        deleteTarget.kind === "investment"
          ? `/api/investments/${deleteTarget.id}`
          : `/api/loans/${deleteTarget.id}`;
      const res = await fetch(endpoint, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      showToast(`Removed "${deleteTarget.name}".`, "info");
      setDeleteTarget(null);
      await loadAll();
    } catch {
      showToast("Could not delete item.", "error");
    } finally {
      setDeleting(false);
    }
  }

  const totalPortfolioVal = investments.reduce((s, i) => s + i.currentValue, 0);
  const totalLoanBalance = loans.reduce((s, l) => s + l.outstandingBalance, 0);

  return (
    <AppShell>
      <div className="ww-page-header">
        <div>
          <h1 className="ww-page-title">User Profile &amp; Portfolio</h1>
          <p className="ww-page-subtitle">
            Manage personal details, tracked investment holdings, and active loans feeding your
            dashboard analytics.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="ww-grid-2">
          <div className="ww-skeleton" style={{ height: 340 }} />
          <div className="ww-skeleton" style={{ height: 340 }} />
        </div>
      ) : (
        <div className={styles.topGrid}>
          {/* Personal Information Card */}
          <form onSubmit={handleSaveProfile} className="ww-card">
            <h2 style={{ fontSize: "1.1rem", marginBottom: 16 }}>Personal Profile</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="ww-field">
                <label className="ww-label">Full Name</label>
                <input
                  type="text"
                  required
                  className="ww-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="ww-field">
                <label className="ww-label">Email Address</label>
                <input type="email" className="ww-input" value={email} disabled style={{ opacity: 0.65 }} />
              </div>

              <div className={styles.formGrid2}>
                <div className="ww-field">
                  <label className="ww-label">Phone</label>
                  <input
                    type="text"
                    className="ww-input"
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div className="ww-field">
                  <label className="ww-label">Age</label>
                  <input
                    type="number"
                    min={18}
                    max={110}
                    className="ww-input tabular-nums"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                  />
                </div>
              </div>

              <div className="ww-field">
                <label className="ww-label">Occupation</label>
                <input
                  type="text"
                  className="ww-input"
                  placeholder="Product Manager, Engineer, Consultant..."
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                />
              </div>

              <div className="ww-field">
                <label className="ww-label">Self-Assessed Risk Comfort (Educational)</label>
                <select
                  className="ww-select"
                  value={riskProfile}
                  onChange={(e) =>
                    setRiskProfile(e.target.value as "Conservative" | "Moderate" | "Growth")
                  }
                >
                  <option value="Conservative">Conservative (Capital stability focused)</option>
                  <option value="Moderate">Moderate (Balanced growth &amp; stability)</option>
                  <option value="Growth">Growth (Long-term horizon, higher volatility comfort)</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="ww-btn ww-btn-primary"
                style={{ marginTop: 6 }}
              >
                {savingProfile ? <Loader2 size={16} className="ww-spin" /> : <Save size={16} />}
                <span>{savingProfile ? "Saving..." : "Save Profile Changes"}</span>
              </button>
            </div>
          </form>

          {/* Right Column: Investments & Loans */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Investments Portfolio */}
            <div className="ww-card">
              <div className={styles.sectionHeader}>
                <div>
                  <h2 style={{ fontSize: "1.08rem", display: "flex", alignItems: "center", gap: 8 }}>
                    <TrendingUp size={18} color="#00BAF2" />
                    Tracked Investments
                  </h2>
                  <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                    Total Portfolio Value:{" "}
                    <strong className="tabular-nums" style={{ color: "#002970" }}>
                      {formatINR(totalPortfolioVal)}
                    </strong>
                  </p>
                </div>
                <button
                  type="button"
                  className="ww-btn ww-btn-primary ww-btn-sm"
                  onClick={() => setInvModalOpen(true)}
                >
                  <Plus size={15} />
                  Add Holding
                </button>
              </div>

              {investments.length === 0 ? (
                <div className="ww-empty" style={{ padding: 24 }}>
                  <p>No investments added yet. Add holdings to power your Dashboard allocation chart.</p>
                </div>
              ) : (
                <div className={styles.holdingList}>
                  {investments.map((inv) => {
                    const gain = inv.currentValue - inv.investedAmount;
                    const gainPct =
                      inv.investedAmount > 0 ? ((gain / inv.investedAmount) * 100).toFixed(1) : "0.0";
                    return (
                      <div key={inv._id} className={styles.holdingRow}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: "0.92rem" }}>{inv.name}</div>
                          <div style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginTop: 2 }}>
                            {inv.category} · SIP: {formatINR(inv.monthlySip)}/mo
                          </div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          <div style={{ textAlign: "right" }}>
                            <div className="tabular-nums" style={{ fontWeight: 700 }}>
                              {formatINR(inv.currentValue)}
                            </div>
                            <div
                              className="tabular-nums"
                              style={{ fontSize: "0.74rem", color: gain >= 0 ? "#059669" : "#E11D48", fontWeight: 600 }}
                            >
                              {gain >= 0 ? "+" : ""}
                              {gainPct}% ({formatINR(gain)})
                            </div>
                          </div>
                          <button
                            type="button"
                            className="ww-btn ww-btn-ghost ww-btn-sm"
                            onClick={() =>
                              setDeleteTarget({ kind: "investment", id: inv._id, name: inv.name })
                            }
                            aria-label={`Delete ${inv.name}`}
                          >
                            <Trash2 size={14} color="#E11D48" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Active Loans */}
            <div className="ww-card">
              <div className={styles.sectionHeader}>
                <div>
                  <h2 style={{ fontSize: "1.08rem", display: "flex", alignItems: "center", gap: 8 }}>
                    <Landmark size={18} color="#D97706" />
                    Active Loans &amp; EMIs
                  </h2>
                  <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                    Total Outstanding Balance:{" "}
                    <strong className="tabular-nums" style={{ color: "#B45309" }}>
                      {formatINR(totalLoanBalance)}
                    </strong>
                  </p>
                </div>
                <button
                  type="button"
                  className="ww-btn ww-btn-secondary ww-btn-sm"
                  onClick={() => setLoanModalOpen(true)}
                >
                  <Plus size={15} />
                  Add Loan
                </button>
              </div>

              {loans.length === 0 ? (
                <div className="ww-empty" style={{ padding: 24 }}>
                  <p>No active loans tracked. Add loans here to monitor outstanding debt and EMIs.</p>
                </div>
              ) : (
                <div className={styles.holdingList}>
                  {loans.map((loan) => (
                    <div key={loan._id} className={styles.holdingRow}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: "0.92rem" }}>{loan.name}</div>
                        <div style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginTop: 2 }}>
                          {loan.loanType} · {loan.interestRate}% p.a. · {loan.remainingMonths} mos left
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ textAlign: "right" }}>
                          <div className="tabular-nums" style={{ fontWeight: 700, color: "#B45309" }}>
                            {formatINR(loan.outstandingBalance)}
                          </div>
                          <div className="tabular-nums" style={{ fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                            EMI: {formatINR(loan.monthlyEmi)}/mo
                          </div>
                        </div>
                        <button
                          type="button"
                          className="ww-btn ww-btn-ghost ww-btn-sm"
                          onClick={() =>
                            setDeleteTarget({ kind: "loan", id: loan._id, name: loan.name })
                          }
                          aria-label={`Delete ${loan.name}`}
                        >
                          <Trash2 size={14} color="#FB7185" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Investment Modal */}
      {invModalOpen && (
        <div className="ww-modal-backdrop" onClick={() => setInvModalOpen(false)}>
          <div className="ww-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ww-modal-header">
              <h3>Add Investment Holding</h3>
              <button type="button" className="ww-btn ww-btn-ghost ww-btn-sm" onClick={() => setInvModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleAddInvestment} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="ww-field">
                <label className="ww-label">Investment Name</label>
                <input
                  type="text"
                  required
                  className="ww-input"
                  placeholder="e.g., Nifty 50 Index Fund, PPF Account"
                  value={invForm.name}
                  onChange={(e) => setInvForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="ww-field">
                <label className="ww-label">Asset Category</label>
                <select
                  className="ww-select"
                  value={invForm.category}
                  onChange={(e) => setInvForm((f) => ({ ...f, category: e.target.value as InvestmentCategory }))}
                >
                  {INVESTMENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className={styles.formGrid2}>
                <div className="ww-field">
                  <label className="ww-label">Invested Amount (₹)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    className="ww-input tabular-nums"
                    value={invForm.investedAmount}
                    onChange={(e) => setInvForm((f) => ({ ...f, investedAmount: e.target.value }))}
                  />
                </div>
                <div className="ww-field">
                  <label className="ww-label">Current Value (₹)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    className="ww-input tabular-nums"
                    value={invForm.currentValue}
                    onChange={(e) => setInvForm((f) => ({ ...f, currentValue: e.target.value }))}
                  />
                </div>
              </div>
              <div className={styles.formGrid2}>
                <div className="ww-field">
                  <label className="ww-label">Monthly SIP (₹)</label>
                  <input
                    type="number"
                    min={0}
                    className="ww-input tabular-nums"
                    value={invForm.monthlySip}
                    onChange={(e) => setInvForm((f) => ({ ...f, monthlySip: e.target.value }))}
                  />
                </div>
                <div className="ww-field">
                  <label className="ww-label">Illustrative Return (% p.a.)</label>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    step={0.5}
                    className="ww-input tabular-nums"
                    value={invForm.expectedReturnRate}
                    onChange={(e) => setInvForm((f) => ({ ...f, expectedReturnRate: e.target.value }))}
                  />
                </div>
              </div>
              <div className="ww-modal-footer">
                <button type="button" className="ww-btn ww-btn-secondary" onClick={() => setInvModalOpen(false)}>Cancel</button>
                <button type="submit" disabled={invSaving} className="ww-btn ww-btn-primary">
                  {invSaving && <Loader2 size={15} className="ww-spin" />}
                  Save Holding
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Loan Modal */}
      {loanModalOpen && (
        <div className="ww-modal-backdrop" onClick={() => setLoanModalOpen(false)}>
          <div className="ww-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ww-modal-header">
              <h3>Add Active Loan</h3>
              <button type="button" className="ww-btn ww-btn-ghost ww-btn-sm" onClick={() => setLoanModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleAddLoan} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="ww-field">
                <label className="ww-label">Loan Name</label>
                <input
                  type="text"
                  required
                  className="ww-input"
                  placeholder="e.g., Home Loan, Education Loan"
                  value={loanForm.name}
                  onChange={(e) => setLoanForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className={styles.formGrid2}>
                <div className="ww-field">
                  <label className="ww-label">Loan Type</label>
                  <select
                    className="ww-select"
                    value={loanForm.loanType}
                    onChange={(e) => setLoanForm((f) => ({ ...f, loanType: e.target.value as LoanType }))}
                  >
                    {LOAN_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="ww-field">
                  <label className="ww-label">Interest Rate (% p.a.)</label>
                  <input
                    type="number"
                    step={0.05}
                    min={0}
                    required
                    className="ww-input tabular-nums"
                    value={loanForm.interestRate}
                    onChange={(e) => setLoanForm((f) => ({ ...f, interestRate: e.target.value }))}
                  />
                </div>
              </div>
              <div className={styles.formGrid2}>
                <div className="ww-field">
                  <label className="ww-label">Original Principal (₹)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    className="ww-input tabular-nums"
                    value={loanForm.principalAmount}
                    onChange={(e) => setLoanForm((f) => ({ ...f, principalAmount: e.target.value }))}
                  />
                </div>
                <div className="ww-field">
                  <label className="ww-label">Outstanding Balance (₹)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    className="ww-input tabular-nums"
                    value={loanForm.outstandingBalance}
                    onChange={(e) => setLoanForm((f) => ({ ...f, outstandingBalance: e.target.value }))}
                  />
                </div>
              </div>
              <div className={styles.formGrid2}>
                <div className="ww-field">
                  <label className="ww-label">Monthly EMI (₹)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    className="ww-input tabular-nums"
                    value={loanForm.monthlyEmi}
                    onChange={(e) => setLoanForm((f) => ({ ...f, monthlyEmi: e.target.value }))}
                  />
                </div>
                <div className="ww-field">
                  <label className="ww-label">Remaining Months</label>
                  <input
                    type="number"
                    min={0}
                    required
                    className="ww-input tabular-nums"
                    value={loanForm.remainingMonths}
                    onChange={(e) => setLoanForm((f) => ({ ...f, remainingMonths: e.target.value }))}
                  />
                </div>
              </div>
              <div className="ww-modal-footer">
                <button type="button" className="ww-btn ww-btn-secondary" onClick={() => setLoanModalOpen(false)}>Cancel</button>
                <button type="submit" disabled={loanSaving} className="ww-btn ww-btn-primary">
                  {loanSaving && <Loader2 size={15} className="ww-spin" />}
                  Save Loan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Remove ${deleteTarget?.kind === "investment" ? "Investment" : "Loan"}?`}
        description={`Are you sure you want to remove "${deleteTarget?.name}" from your portfolio?`}
        confirmLabel="Remove"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppShell>
  );
}
