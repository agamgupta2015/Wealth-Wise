"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Plus,
  Search,
  Download,
  Edit3,
  Trash2,
  X,
  ArrowLeftRight,
  Loader2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { CHART_AXIS_TICK, CHART_GRID_STROKE, CHART_TOOLTIP_STYLE } from "@/components/charts/ChartTheme";
import { FinancialTransactionRecord, TransactionType } from "@/types";
import { formatCompactINR, formatDateShort, formatINR } from "@/utils/format";
import styles from "./Transactions.module.css";

const CATEGORIES_BY_TYPE: Record<TransactionType, string[]> = {
  income: ["Salary", "Freelance", "Bonus", "Dividends", "Interest", "Other Income"],
  expense: ["Housing", "Groceries", "Utilities", "Dining", "Lifestyle", "Transport", "Healthcare", "Insurance", "Education", "Shopping"],
  investment: ["SIP", "Index Fund", "PPF / EPF", "Fixed Deposit", "Gold / SGB", "Direct Equity", "NPS"],
  emi: ["Loan EMI", "Home Loan EMI", "Car Loan EMI", "Education Loan EMI", "Credit Card EMI"],
};

interface TxFormState {
  title: string;
  amount: string;
  type: TransactionType;
  category: string;
  date: string;
  paymentMethod: string;
  notes: string;
}

function defaultForm(): TxFormState {
  return {
    title: "",
    amount: "",
    type: "expense",
    category: "Groceries",
    date: new Date().toISOString().split("T")[0],
    paymentMethod: "UPI",
    notes: "",
  };
}

export default function TransactionsPage() {
  const { showToast } = useToast();
  const [transactions, setTransactions] = useState<FinancialTransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");
  const [search, setSearch] = useState("");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TxFormState>(defaultForm());
  const [submitting, setSubmitting] = useState(false);

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<FinancialTransactionRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/transactions", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to fetch transactions");
      const data = (await res.json()) as { transactions: FinancialTransactionRecord[] };
      setTransactions(data.transactions);
    } catch {
      showToast("Unable to load transactions.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadTransactions();
  }, [loadTransactions]);

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (typeFilter !== "all" && t.type !== typeFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          t.title.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          (t.notes || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [transactions, typeFilter, search]);

  const totals = useMemo(() => {
    let income = 0;
    let expenses = 0;
    let investments = 0;
    let emis = 0;
    for (const t of filtered) {
      if (t.type === "income") income += t.amount;
      else if (t.type === "expense") expenses += t.amount;
      else if (t.type === "investment") investments += t.amount;
      else if (t.type === "emi") emis += t.amount;
    }
    return { income, expenses, investments, emis };
  }, [filtered]);

  const expenseByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of filtered) {
      if (t.type === "expense" || t.type === "emi") {
        map.set(t.category, (map.get(t.category) || 0) + t.amount);
      }
    }
    return Array.from(map.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 7);
  }, [filtered]);

  function openAddModal() {
    setEditingId(null);
    setForm(defaultForm());
    setModalOpen(true);
  }

  function openEditModal(tx: FinancialTransactionRecord) {
    setEditingId(tx._id);
    setForm({
      title: tx.title,
      amount: String(tx.amount),
      type: tx.type,
      category: tx.category,
      date: tx.date.split("T")[0],
      paymentMethod: tx.paymentMethod || "UPI",
      notes: tx.notes || "",
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const numericAmount = Number(form.amount);
    if (!form.title.trim() || !numericAmount || numericAmount <= 0) {
      showToast("Please provide a valid title and positive amount.", "error");
      return;
    }
    setSubmitting(true);
    try {
      const url = editingId ? `/api/transactions/${editingId}` : "/api/transactions";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title.trim(),
          amount: numericAmount,
          type: form.type,
          category: form.category,
          date: form.date,
          paymentMethod: form.paymentMethod,
          notes: form.notes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");

      showToast(editingId ? "Transaction updated!" : "Transaction added!", "success");
      setModalOpen(false);
      await loadTransactions();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not save transaction", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/transactions/${deleteTarget._id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete transaction");
      showToast("Transaction deleted.", "info");
      setDeleteTarget(null);
      await loadTransactions();
    } catch {
      showToast("Could not delete transaction.", "error");
    } finally {
      setDeleting(false);
    }
  }

  function handleExportCsv() {
    if (filtered.length === 0) {
      showToast("No transactions to export.", "info");
      return;
    }
    const header = ["Date", "Title", "Type", "Category", "Payment Method", "Amount (INR)", "Notes"];
    const rows = filtered.map((t) => [
      t.date.split("T")[0],
      `"${t.title.replace(/"/g, '""')}"`,
      t.type,
      `"${t.category}"`,
      `"${t.paymentMethod || ""}"`,
      t.amount,
      `"${(t.notes || "").replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `wealthwise-transactions-${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("Exported transactions CSV!", "success");
  }

  return (
    <AppShell>
      <div className="ww-page-header">
        <div>
          <h1 className="ww-page-title">Transactions &amp; Cash Flow</h1>
          <p className="ww-page-subtitle">
            Track income, living expenses, SIP contributions, and EMIs, directly powering your
            dashboard charts.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" className="ww-btn ww-btn-secondary ww-btn-sm" onClick={handleExportCsv}>
            <Download size={15} />
            Export CSV
          </button>
          <button type="button" className="ww-btn ww-btn-primary ww-btn-sm" onClick={openAddModal}>
            <Plus size={16} />
            Add Transaction
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className={styles.summaryGrid}>
        <div className={styles.summaryCard}>
          <div className={styles.summaryLabel}>Filtered Income</div>
          <div className={`${styles.summaryVal} tabular-nums`} style={{ color: "#059669" }}>
            {formatINR(totals.income)}
          </div>
        </div>
        <div className={styles.summaryCard}>
          <div className={styles.summaryLabel}>Filtered Expenses</div>
          <div className={`${styles.summaryVal} tabular-nums`} style={{ color: "#E11D48" }}>
            {formatINR(totals.expenses)}
          </div>
        </div>
        <div className={styles.summaryCard}>
          <div className={styles.summaryLabel}>Investments / SIPs</div>
          <div className={`${styles.summaryVal} tabular-nums`} style={{ color: "#00BAF2" }}>
            {formatINR(totals.investments)}
          </div>
        </div>
        <div className={styles.summaryCard}>
          <div className={styles.summaryLabel}>Loan EMIs</div>
          <div className={`${styles.summaryVal} tabular-nums`} style={{ color: "#002970" }}>
            {formatINR(totals.emis)}
          </div>
        </div>
      </div>

      {/* Category Spending Chart */}
      {expenseByCategory.length > 0 && (
        <div className="ww-card" style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: "1rem", marginBottom: 14 }}>Outflow Breakdown by Category</h3>
          <div style={{ width: "100%", height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expenseByCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} />
                <XAxis dataKey="category" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis
                  width={80}
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCompactINR(Number(v))}
                />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(v) => formatINR(Number(v))} />
                <Bar dataKey="amount" name="Amount" fill="#00BAF2" radius={[6, 6, 0, 0]} maxBarSize={54} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Table Card */}
      <div className="ww-card">
        <div className={styles.controlsBar}>
          <div className={styles.filterTabs}>
            {(["all", "income", "expense", "investment", "emi"] as const).map((t) => (
              <button
                key={t}
                type="button"
                className={`${styles.tabBtn} ${typeFilter === t ? styles.tabBtnActive : ""}`}
                onClick={() => setTypeFilter(t)}
              >
                {t === "all" ? "All" : t === "emi" ? "EMIs" : t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>

          <div className={styles.searchWrap}>
            <div className={styles.searchInputWrap}>
              <Search size={15} className={styles.searchIcon} />
              <input
                type="text"
                className="ww-input"
                style={{ paddingLeft: 36 }}
                placeholder="Search title, category, notes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="ww-skeleton" style={{ height: 240 }} />
        ) : filtered.length === 0 ? (
          <div className="ww-empty">
            <div className="ww-empty-icon">
              <ArrowLeftRight size={24} />
            </div>
            <h3>No transactions found</h3>
            <p>Record your income, expenses, EMIs, or SIPs to keep your financial ledger accurate.</p>
            <button type="button" className="ww-btn ww-btn-primary ww-btn-sm" onClick={openAddModal}>
              <Plus size={15} />
              Add First Transaction
            </button>
          </div>
        ) : (
          <div className="ww-table-wrap">
            <table className="ww-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Title</th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Method</th>
                  <th style={{ textAlign: "right" }}>Amount</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((tx) => (
                  <tr key={tx._id}>
                    <td style={{ whiteSpace: "nowrap", color: "var(--text-secondary)" }}>
                      {formatDateShort(tx.date)}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{tx.title}</div>
                      {tx.notes && (
                        <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{tx.notes}</div>
                      )}
                    </td>
                    <td>
                      <span
                        className={`ww-badge ${
                          tx.type === "income"
                            ? "ww-badge-success"
                            : tx.type === "investment"
                              ? "ww-badge-teal"
                              : tx.type === "emi"
                                ? "ww-badge-info"
                                : "ww-badge-danger"
                        }`}
                      >
                        {tx.type.toUpperCase()}
                      </span>
                    </td>
                    <td>{tx.category}</td>
                    <td style={{ color: "var(--text-secondary)" }}>{tx.paymentMethod || "UPI"}</td>
                    <td
                      className="tabular-nums"
                      style={{
                        textAlign: "right",
                        fontWeight: 700,
                        whiteSpace: "nowrap",
                        color:
                          tx.type === "income"
                            ? "#059669"
                            : tx.type === "investment"
                              ? "#0284C7"
                              : "#E11D48",
                      }}
                    >
                      {tx.type === "income" ? "+" : "-"}
                      {formatINR(tx.amount)}
                    </td>
                    <td>
                      <div className={styles.actionBtns}>
                        <button
                          type="button"
                          className="ww-btn ww-btn-ghost ww-btn-sm"
                          onClick={() => openEditModal(tx)}
                          aria-label={`Edit ${tx.title}`}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          className="ww-btn ww-btn-ghost ww-btn-sm"
                          onClick={() => setDeleteTarget(tx)}
                          aria-label={`Delete ${tx.title}`}
                        >
                          <Trash2 size={14} color="#E11D48" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Transaction Modal */}
      {modalOpen && (
        <div className="ww-modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="ww-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ww-modal-header">
              <h3>{editingId ? "Edit Transaction" : "Add Transaction"}</h3>
              <button
                type="button"
                className="ww-btn ww-btn-ghost ww-btn-sm"
                onClick={() => setModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="ww-field">
                <label className="ww-label">Title</label>
                <input
                  type="text"
                  required
                  className="ww-input"
                  placeholder="e.g., Monthly Salary, Rent, Nifty 50 SIP"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                />
              </div>

              <div className={styles.formGrid2}>
                <div className="ww-field">
                  <label className="ww-label">Type</label>
                  <select
                    className="ww-select"
                    value={form.type}
                    onChange={(e) => {
                      const nextType = e.target.value as TransactionType;
                      setForm((f) => ({
                        ...f,
                        type: nextType,
                        category: CATEGORIES_BY_TYPE[nextType][0],
                      }));
                    }}
                  >
                    <option value="income">Income</option>
                    <option value="expense">Expense</option>
                    <option value="investment">Investment / SIP</option>
                    <option value="emi">Loan EMI</option>
                  </select>
                </div>

                <div className="ww-field">
                  <label className="ww-label">Category</label>
                  <select
                    className="ww-select"
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  >
                    {CATEGORIES_BY_TYPE[form.type].map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.formGrid2}>
                <div className="ww-field">
                  <label className="ww-label">Amount (₹)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    step="any"
                    className="ww-input tabular-nums"
                    placeholder="15000"
                    value={form.amount}
                    onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                  />
                </div>

                <div className="ww-field">
                  <label className="ww-label">Date</label>
                  <input
                    type="date"
                    required
                    className="ww-input"
                    value={form.date}
                    onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                  />
                </div>
              </div>

              <div className="ww-field">
                <label className="ww-label">Payment Method</label>
                <select
                  className="ww-select"
                  value={form.paymentMethod}
                  onChange={(e) => setForm((f) => ({ ...f, paymentMethod: e.target.value }))}
                >
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Auto-Debit">Auto-Debit / NACH</option>
                  <option value="Credit Card">Credit Card</option>
                  <option value="Debit Card">Debit Card</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>

              <div className="ww-field">
                <label className="ww-label">Notes (Optional)</label>
                <textarea
                  className="ww-textarea"
                  placeholder="Optional reference or context..."
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>

              <div className="ww-modal-footer">
                <button
                  type="button"
                  className="ww-btn ww-btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="ww-btn ww-btn-primary">
                  {submitting && <Loader2 size={15} className="ww-spin" />}
                  {editingId ? "Update Transaction" : "Save Transaction"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Transaction?"
        description={`Are you sure you want to remove "${deleteTarget?.title}" (${formatINR(deleteTarget?.amount || 0)})? This action cannot be undone.`}
        confirmLabel="Delete Transaction"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppShell>
  );
}
