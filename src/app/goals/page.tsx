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
  Legend,
} from "recharts";
import { Plus, Target, Edit3, Trash2, X, Loader2, IndianRupee } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { CHART_AXIS_TICK, CHART_GRID_STROKE, CHART_TOOLTIP_STYLE } from "@/components/charts/ChartTheme";
import { GoalCategory, GoalPriority, GoalRecord } from "@/types";
import { formatCompactINR, formatDateShort, formatINR } from "@/utils/format";
import styles from "./Goals.module.css";

interface EnrichedGoal extends GoalRecord {
  progressPercentage: number;
  remainingAmount: number;
  monthsRemaining: number;
  requiredMonthlySavings: number;
  projectedCompletionDate: string;
  status: "Completed" | "On Track" | "Behind Schedule";
}

const GOAL_CATEGORIES: GoalCategory[] = [
  "Emergency Fund",
  "Buy a House",
  "Buy a Car",
  "Higher Education",
  "International Travel",
  "Retirement",
  "Children's Education",
  "Wealth Creation",
  "Other",
];

const QUICK_TEMPLATES: Array<{
  name: string;
  category: GoalCategory;
  targetAmount: number;
  monthlyContribution: number;
  monthsAhead: number;
  priority: GoalPriority;
}> = [
  { name: "Emergency Fund (6 Months)", category: "Emergency Fund", targetAmount: 300000, monthlyContribution: 15000, monthsAhead: 20, priority: "High" },
  { name: "Home Down Payment", category: "Buy a House", targetAmount: 1500000, monthlyContribution: 25000, monthsAhead: 60, priority: "High" },
  { name: "New Car Fund", category: "Buy a Car", targetAmount: 800000, monthlyContribution: 20000, monthsAhead: 36, priority: "Medium" },
  { name: "Higher Education", category: "Higher Education", targetAmount: 1200000, monthlyContribution: 20000, monthsAhead: 48, priority: "High" },
  { name: "International Trip", category: "International Travel", targetAmount: 250000, monthlyContribution: 12000, monthsAhead: 18, priority: "Low" },
  { name: "Retirement Corpus", category: "Retirement", targetAmount: 30000000, monthlyContribution: 25000, monthsAhead: 240, priority: "High" },
];

interface GoalFormState {
  name: string;
  category: GoalCategory;
  targetAmount: string;
  currentSaved: string;
  targetDate: string;
  priority: GoalPriority;
  monthlyContribution: string;
  notes: string;
}

function futureDateISO(monthsAhead: number): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + monthsAhead, 1);
  return d.toISOString().split("T")[0];
}

function emptyGoalForm(): GoalFormState {
  return {
    name: "",
    category: "Emergency Fund",
    targetAmount: "300000",
    currentSaved: "0",
    targetDate: futureDateISO(24),
    priority: "High",
    monthlyContribution: "12000",
    notes: "",
  };
}

export default function GoalsPage() {
  const { showToast } = useToast();
  const [goals, setGoals] = useState<EnrichedGoal[]>([]);
  const [loading, setLoading] = useState(true);

  // Add/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<GoalFormState>(emptyGoalForm());
  const [saving, setSaving] = useState(false);

  // Contribution modal
  const [contribGoal, setContribGoal] = useState<EnrichedGoal | null>(null);
  const [contribAmount, setContribAmount] = useState("");
  const [contribSaving, setContribSaving] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<EnrichedGoal | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadGoals = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/goals", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load goals");
      const data = (await res.json()) as { goals: EnrichedGoal[] };
      setGoals(data.goals);
    } catch {
      showToast("Unable to load financial goals.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadGoals();
  }, [loadGoals]);

  const stats = useMemo(() => {
    const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
    const totalSaved = goals.reduce((s, g) => s + g.currentSaved, 0);
    const totalMonthly = goals.reduce((s, g) => s + g.monthlyContribution, 0);
    const onTrackCount = goals.filter((g) => g.status !== "Behind Schedule").length;
    return { totalTarget, totalSaved, totalMonthly, onTrackCount };
  }, [goals]);

  const chartData = useMemo(
    () =>
      goals.slice(0, 6).map((g) => ({
        name: g.name.length > 18 ? `${g.name.slice(0, 18)}…` : g.name,
        saved: g.currentSaved,
        remaining: g.remainingAmount,
      })),
    [goals]
  );

  function openAddGoal(template?: (typeof QUICK_TEMPLATES)[number]) {
    setEditingId(null);
    if (template) {
      setForm({
        name: template.name,
        category: template.category,
        targetAmount: String(template.targetAmount),
        currentSaved: "0",
        targetDate: futureDateISO(template.monthsAhead),
        priority: template.priority,
        monthlyContribution: String(template.monthlyContribution),
        notes: "",
      });
    } else {
      setForm(emptyGoalForm());
    }
    setModalOpen(true);
  }

  function openEditGoal(goal: EnrichedGoal) {
    setEditingId(goal._id);
    setForm({
      name: goal.name,
      category: goal.category,
      targetAmount: String(goal.targetAmount),
      currentSaved: String(goal.currentSaved),
      targetDate: goal.targetDate.split("T")[0],
      priority: goal.priority,
      monthlyContribution: String(goal.monthlyContribution),
      notes: goal.notes || "",
    });
    setModalOpen(true);
  }

  async function handleSaveGoal(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category,
        targetAmount: Number(form.targetAmount),
        currentSaved: Number(form.currentSaved) || 0,
        targetDate: form.targetDate,
        priority: form.priority,
        monthlyContribution: Number(form.monthlyContribution) || 0,
        notes: form.notes.trim() || undefined,
      };
      const url = editingId ? `/api/goals/${editingId}` : "/api/goals";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save goal");
      showToast(editingId ? "Goal updated!" : "New financial goal created!", "success");
      setModalOpen(false);
      await loadGoals();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save goal", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddContribution(e: React.FormEvent) {
    e.preventDefault();
    if (!contribGoal) return;
    const addVal = Number(contribAmount);
    if (!addVal || addVal <= 0) {
      showToast("Enter a positive contribution amount.", "error");
      return;
    }
    setContribSaving(true);
    try {
      const nextSaved = contribGoal.currentSaved + addVal;
      const res = await fetch(`/api/goals/${contribGoal._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentSaved: nextSaved }),
      });
      if (!res.ok) throw new Error("Failed to add contribution");
      showToast(`Added ${formatINR(addVal)} toward "${contribGoal.name}"!`, "success");
      setContribGoal(null);
      setContribAmount("");
      await loadGoals();
    } catch {
      showToast("Could not update goal contribution.", "error");
    } finally {
      setContribSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/goals/${deleteTarget._id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete goal");
      showToast(`Removed goal "${deleteTarget.name}".`, "info");
      setDeleteTarget(null);
      await loadGoals();
    } catch {
      showToast("Could not delete goal.", "error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AppShell>
      <div className="ww-page-header">
        <div>
          <h1 className="ww-page-title">Financial Goal Planner</h1>
          <p className="ww-page-subtitle">
            Plan life milestones, track contributions, and calculate required monthly savings and
            projected completion dates.
          </p>
        </div>
        <button type="button" className="ww-btn ww-btn-primary ww-btn-sm" onClick={() => openAddGoal()}>
          <Plus size={16} />
          Create New Goal
        </button>
      </div>

      {/* Summary Strip */}
      <div className={styles.summaryGrid}>
        <div className={styles.summaryCard}>
          <div className={styles.summaryLabel}>Total Goal Targets</div>
          <div className={`${styles.summaryVal} tabular-nums`}>{formatCompactINR(stats.totalTarget)}</div>
        </div>
        <div className={styles.summaryCard}>
          <div className={styles.summaryLabel}>Saved Across Goals</div>
          <div className={`${styles.summaryVal} tabular-nums`} style={{ color: "#00BAF2" }}>
            {formatCompactINR(stats.totalSaved)}
          </div>
        </div>
        <div className={styles.summaryCard}>
          <div className={styles.summaryLabel}>Monthly Contributions</div>
          <div className={`${styles.summaryVal} tabular-nums`}>{formatINR(stats.totalMonthly)}</div>
        </div>
        <div className={styles.summaryCard}>
          <div className={styles.summaryLabel}>Goals On Track</div>
          <div className={`${styles.summaryVal} tabular-nums`} style={{ color: "#059669" }}>
            {stats.onTrackCount} / {goals.length}
          </div>
        </div>
      </div>

      {/* Quick Templates */}
      <div className={styles.templatesBar}>
        <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 600 }}>
          Quick Add Templates:
        </span>
        {QUICK_TEMPLATES.map((tpl) => (
          <button
            key={tpl.name}
            type="button"
            className={styles.templateChip}
            onClick={() => openAddGoal(tpl)}
          >
            + {tpl.name}
          </button>
        ))}
      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <div className="ww-card" style={{ marginBottom: 22 }}>
          <h3 style={{ fontSize: "1rem", marginBottom: 14 }}>Goal Funding Progress Overview</h3>
          <div style={{ width: "100%", height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} />
                <XAxis dataKey="name" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis
                  width={84}
                  tick={CHART_AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCompactINR(Number(v))}
                />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(v) => formatINR(Number(v))} />
                <Legend />
                <Bar dataKey="saved" name="Saved So Far" stackId="g" fill="#00BAF2" maxBarSize={56} />
                <Bar dataKey="remaining" name="Remaining" stackId="g" fill="#DCE6F2" radius={[6, 6, 0, 0]} maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Goal Cards */}
      {loading ? (
        <div className="ww-grid-2">
          <div className="ww-skeleton" style={{ height: 240 }} />
          <div className="ww-skeleton" style={{ height: 240 }} />
        </div>
      ) : goals.length === 0 ? (
        <div className="ww-card">
          <div className="ww-empty">
            <div className="ww-empty-icon">
              <Target size={26} />
            </div>
            <h3>No Financial Goals Yet</h3>
            <p>
              Start with a 6-month Emergency Fund or use any template above to plan your next
              milestone.
            </p>
            <button type="button" className="ww-btn ww-btn-primary" onClick={() => openAddGoal(QUICK_TEMPLATES[0])}>
              <Plus size={16} />
              Create Emergency Fund Goal
            </button>
          </div>
        </div>
      ) : (
        <div className={styles.goalsGrid}>
          {goals.map((goal) => (
            <div key={goal._id} className={`ww-card ww-card-interactive ${styles.goalCard}`}>
              <div className={styles.goalHead}>
                <div>
                  <h3 className={styles.goalTitle}>{goal.name}</h3>
                  <div className={styles.goalBadges}>
                    <span className="ww-badge ww-badge-muted">{goal.category}</span>
                    <span
                      className={`ww-badge ${
                        goal.priority === "High"
                          ? "ww-badge-danger"
                          : goal.priority === "Medium"
                            ? "ww-badge-warning"
                            : "ww-badge-info"
                      }`}
                    >
                      {goal.priority} Priority
                    </span>
                    <span
                      className={`ww-badge ${
                        goal.status === "Completed"
                          ? "ww-badge-success"
                          : goal.status === "On Track"
                            ? "ww-badge-teal"
                            : "ww-badge-warning"
                      }`}
                    >
                      {goal.status}
                    </span>
                  </div>
                </div>
                <span className="tabular-nums" style={{ fontSize: "1.15rem", fontWeight: 800, color: "#00BAF2" }}>
                  {goal.progressPercentage}%
                </span>
              </div>

              <div>
                <div className={styles.amountRow} style={{ marginBottom: 8 }}>
                  <span className={`${styles.savedVal} tabular-nums`}>{formatINR(goal.currentSaved)}</span>
                  <span className={`${styles.targetVal} tabular-nums`}>
                    of {formatINR(goal.targetAmount)}
                  </span>
                </div>
                <div className="ww-progress-track">
                  <div
                    className="ww-progress-fill"
                    style={{ width: `${Math.min(100, goal.progressPercentage)}%` }}
                  />
                </div>
              </div>

              <div className={styles.metaGrid}>
                <div className={styles.metaItem}>
                  <span>Current Monthly</span>
                  <strong className="tabular-nums">{formatINR(goal.monthlyContribution)}</strong>
                </div>
                <div className={styles.metaItem}>
                  <span>Required Monthly</span>
                  <strong className="tabular-nums" style={{ color: goal.status === "Behind Schedule" ? "#D97706" : "#059669" }}>
                    {formatINR(goal.requiredMonthlySavings)}
                  </strong>
                </div>
                <div className={styles.metaItem}>
                  <span>Projected Finish</span>
                  <strong>
                    {goal.projectedCompletionDate.includes("-")
                      ? formatDateShort(goal.projectedCompletionDate)
                      : goal.projectedCompletionDate}
                  </strong>
                </div>
              </div>

              {goal.notes && (
                <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>{goal.notes}</p>
              )}

              <div className={styles.goalActions}>
                <button
                  type="button"
                  className="ww-btn ww-btn-primary ww-btn-sm"
                  onClick={() => {
                    setContribGoal(goal);
                    setContribAmount(String(goal.monthlyContribution || 5000));
                  }}
                >
                  <IndianRupee size={14} />
                  Add Contribution
                </button>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    type="button"
                    className="ww-btn ww-btn-secondary ww-btn-sm"
                    onClick={() => openEditGoal(goal)}
                  >
                    <Edit3 size={14} />
                    Edit
                  </button>
                  <button
                    type="button"
                    className="ww-btn ww-btn-danger ww-btn-sm"
                    onClick={() => setDeleteTarget(goal)}
                    aria-label={`Delete ${goal.name}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Goal Modal */}
      {modalOpen && (
        <div className="ww-modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="ww-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ww-modal-header">
              <h3>{editingId ? "Edit Financial Goal" : "Create Financial Goal"}</h3>
              <button type="button" className="ww-btn ww-btn-ghost ww-btn-sm" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveGoal} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="ww-field">
                <label className="ww-label">Goal Name</label>
                <input
                  type="text"
                  required
                  className="ww-input"
                  placeholder="e.g., 6-Month Emergency Shield"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>

              <div className={styles.formGrid2}>
                <div className="ww-field">
                  <label className="ww-label">Category</label>
                  <select
                    className="ww-select"
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as GoalCategory }))}
                  >
                    {GOAL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="ww-field">
                  <label className="ww-label">Priority</label>
                  <select
                    className="ww-select"
                    value={form.priority}
                    onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as GoalPriority }))}
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div className={styles.formGrid2}>
                <div className="ww-field">
                  <label className="ww-label">Target Amount (₹)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    className="ww-input tabular-nums"
                    value={form.targetAmount}
                    onChange={(e) => setForm((f) => ({ ...f, targetAmount: e.target.value }))}
                  />
                </div>
                <div className="ww-field">
                  <label className="ww-label">Current Saved (₹)</label>
                  <input
                    type="number"
                    min={0}
                    className="ww-input tabular-nums"
                    value={form.currentSaved}
                    onChange={(e) => setForm((f) => ({ ...f, currentSaved: e.target.value }))}
                  />
                </div>
              </div>

              <div className={styles.formGrid2}>
                <div className="ww-field">
                  <label className="ww-label">Monthly Contribution (₹)</label>
                  <input
                    type="number"
                    min={0}
                    className="ww-input tabular-nums"
                    value={form.monthlyContribution}
                    onChange={(e) => setForm((f) => ({ ...f, monthlyContribution: e.target.value }))}
                  />
                </div>
                <div className="ww-field">
                  <label className="ww-label">Target Date</label>
                  <input
                    type="date"
                    required
                    className="ww-input"
                    value={form.targetDate}
                    onChange={(e) => setForm((f) => ({ ...f, targetDate: e.target.value }))}
                  />
                </div>
              </div>

              <div className="ww-field">
                <label className="ww-label">Notes (Optional)</label>
                <textarea
                  className="ww-textarea"
                  placeholder="Parking preference, milestone notes..."
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>

              <div className="ww-modal-footer">
                <button type="button" className="ww-btn ww-btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="ww-btn ww-btn-primary">
                  {saving && <Loader2 size={15} className="ww-spin" />}
                  {editingId ? "Update Goal" : "Save Goal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Contribution Modal */}
      {contribGoal && (
        <div className="ww-modal-backdrop" onClick={() => setContribGoal(null)}>
          <div className="ww-modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="ww-modal-header">
              <h3>Add Contribution</h3>
              <button type="button" className="ww-btn ww-btn-ghost ww-btn-sm" onClick={() => setContribGoal(null)}>
                <X size={16} />
              </button>
            </div>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.88rem", marginBottom: 14 }}>
              Record a deposit toward <strong>{contribGoal.name}</strong> (currently{" "}
              {formatINR(contribGoal.currentSaved)} / {formatINR(contribGoal.targetAmount)}).
            </p>
            <form onSubmit={handleAddContribution} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="ww-field">
                <label className="ww-label">Contribution Amount (₹)</label>
                <input
                  type="number"
                  required
                  min={1}
                  className="ww-input tabular-nums"
                  value={contribAmount}
                  onChange={(e) => setContribAmount(e.target.value)}
                />
              </div>
              <div className="ww-modal-footer">
                <button type="button" className="ww-btn ww-btn-secondary" onClick={() => setContribGoal(null)}>
                  Cancel
                </button>
                <button type="submit" disabled={contribSaving} className="ww-btn ww-btn-primary">
                  {contribSaving && <Loader2 size={15} className="ww-spin" />}
                  Record Contribution
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Financial Goal?"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? All saved progress for this goal will be removed.`}
        confirmLabel="Delete Goal"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppShell>
  );
}
