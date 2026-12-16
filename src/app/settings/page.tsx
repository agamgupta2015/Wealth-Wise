"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  Lock,
  Database,
  Sparkles,
  Download,
  RefreshCw,
  LogOut,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { SafeUser } from "@/types";
import styles from "./Settings.module.css";

interface SystemInfo {
  databaseMode: "mongodb" | "local-demo";
  aiMode: "openai" | "demo-rag";
  vectorMode: string;
}

export default function SettingsPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [currencyFormat, setCurrencyFormat] = useState<"INR" | "COMPACT">("INR");
  const [aiContextEnabled, setAiContextEnabled] = useState(true);
  const [emailDigest, setEmailDigest] = useState(true);
  const [budgetAlerts, setBudgetAlerts] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Password change
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [changingPwd, setChangingPwd] = useState(false);

  // System status & Demo controls
  const [sysInfo, setSysInfo] = useState<SystemInfo | null>(null);
  const [confirmSeedOpen, setConfirmSeedOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/health", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([meData, healthData]) => {
        const user = meData?.user as SafeUser | undefined;
        if (user?.preferences) {
          setCurrencyFormat(user.preferences.currencyFormat || "INR");
          setAiContextEnabled(user.preferences.aiContextEnabled ?? true);
          setEmailDigest(user.preferences.emailDigest ?? true);
          setBudgetAlerts(user.preferences.budgetAlerts ?? true);
        }
        if (healthData) setSysInfo(healthData);
      })
      .catch(() => {});
  }, []);

  async function handleSavePreferences(e: React.FormEvent) {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preferences: {
            currencyFormat,
            aiContextEnabled,
            emailDigest,
            budgetAlerts,
          },
        }),
      });
      if (!res.ok) throw new Error("Could not save settings");
      showToast("Preferences saved!", "success");
    } catch {
      showToast("Failed to save preferences.", "error");
    } finally {
      setSavingPrefs(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast("New password must be at least 6 characters.", "error");
      return;
    }
    setChangingPwd(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Password update failed");
      showToast("Password updated securely!", "success");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not change password", "error");
    } finally {
      setChangingPwd(false);
    }
  }

  async function handleResetSampleData() {
    setSeeding(true);
    try {
      const res = await fetch("/api/demo/seed", { method: "POST" });
      if (!res.ok) throw new Error("Failed to seed data");
      showToast("Sample Indian financial profile & 6-month data loaded!", "success");
      setConfirmSeedOpen(false);
    } catch {
      showToast("Failed to load sample data.", "error");
    } finally {
      setSeeding(false);
    }
  }

  async function handleExportJson() {
    setExporting(true);
    try {
      const res = await fetch("/api/dashboard/summary", { cache: "no-store" });
      if (!res.ok) throw new Error("Export failed");
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `wealthwise-export-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Exported your WealthWise financial snapshot (JSON).", "success");
    } catch {
      showToast("Could not export financial data.", "error");
    } finally {
      setExporting(false);
    }
  }

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    showToast("Signed out safely.", "info");
    router.push("/login");
    router.refresh();
  }

  return (
    <AppShell>
      <div className="ww-page-header">
        <div>
          <h1 className="ww-page-title">Settings &amp; Integrations</h1>
          <p className="ww-page-subtitle">
            Control preferences, account security, data export, and inspect live MongoDB / OpenAI /
            RAG runtime status.
          </p>
        </div>
      </div>

      <div className={styles.grid}>
        {/* Preferences */}
        <form onSubmit={handleSavePreferences} className="ww-card">
          <h2 style={{ fontSize: "1.08rem", marginBottom: 14 }}>Workspace Preferences</h2>

          <div className="ww-field" style={{ marginBottom: 12 }}>
            <label className="ww-label">Preferred Currency Formatting</label>
            <select
              className="ww-select"
              value={currencyFormat}
              onChange={(e) => setCurrencyFormat(e.target.value as "INR" | "COMPACT")}
            >
              <option value="INR">Standard Indian Rupee (₹1,00,000)</option>
              <option value="COMPACT">Compact Indian Format (₹1.00 L / ₹1.00 Cr)</option>
            </select>
          </div>

          <div className={styles.toggleRow}>
            <div>
              <div className={styles.toggleTitle}>Share Profile Context with AI Assistant</div>
              <div className={styles.toggleDesc}>
                Allows WealthWise AI to run personalized surplus &amp; goal checks on your data.
              </div>
            </div>
            <input
              type="checkbox"
              checked={aiContextEnabled}
              onChange={(e) => setAiContextEnabled(e.target.checked)}
              style={{ width: 18, height: 18, accentColor: "#00BAF2" }}
            />
          </div>

          <div className={styles.toggleRow}>
            <div>
              <div className={styles.toggleTitle}>Monthly Financial Wellness Digest</div>
              <div className={styles.toggleDesc}>Summary of savings rate &amp; goal progress.</div>
            </div>
            <input
              type="checkbox"
              checked={emailDigest}
              onChange={(e) => setEmailDigest(e.target.checked)}
              style={{ width: 18, height: 18, accentColor: "#00BAF2" }}
            />
          </div>

          <div className={styles.toggleRow}>
            <div>
              <div className={styles.toggleTitle}>Budget &amp; EMI Threshold Alerts</div>
              <div className={styles.toggleDesc}>Highlight when DTI exceeds 30% or savings drop below 20%.</div>
            </div>
            <input
              type="checkbox"
              checked={budgetAlerts}
              onChange={(e) => setBudgetAlerts(e.target.checked)}
              style={{ width: 18, height: 18, accentColor: "#00BAF2" }}
            />
          </div>

          <button type="submit" disabled={savingPrefs} className="ww-btn ww-btn-primary" style={{ marginTop: 16 }}>
            {savingPrefs ? <Loader2 size={16} className="ww-spin" /> : <Save size={16} />}
            Save Preferences
          </button>
        </form>

        {/* Account Security */}
        <form onSubmit={handleChangePassword} className="ww-card">
          <h2 style={{ fontSize: "1.08rem", marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
            <Lock size={17} color="#00BAF2" />
            Account Security
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="ww-field">
              <label className="ww-label">Current Password</label>
              <input
                type="password"
                required
                className="ww-input"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div className="ww-field">
              <label className="ww-label">New Password (min 6 characters)</label>
              <input
                type="password"
                required
                minLength={6}
                className="ww-input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <button type="submit" disabled={changingPwd} className="ww-btn ww-btn-secondary">
              {changingPwd ? <Loader2 size={15} className="ww-spin" /> : <Lock size={15} />}
              Update Password
            </button>
          </div>
        </form>

        {/* Runtime Infrastructure Transparency */}
        <div className="ww-card">
          <h2 style={{ fontSize: "1.08rem", marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
            <Database size={17} color="#002970" />
            Live Runtime &amp; Integration Status
          </h2>
          <div className={styles.statusRow}>
            <div>
              <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>Persistence Layer</div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                Set <code>MONGODB_URI</code> in <code>.env</code> for MongoDB Atlas / local MongoDB
              </div>
            </div>
            <span className={`ww-badge ${sysInfo?.databaseMode === "mongodb" ? "ww-badge-success" : "ww-badge-info"}`}>
              {sysInfo?.databaseMode === "mongodb" ? "MongoDB Connected" : "Local Persistent Store"}
            </span>
          </div>

          <div className={styles.statusRow}>
            <div>
              <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>AI Assistant Engine</div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                Set <code>OPENAI_API_KEY</code> in <code>.env</code> for live GPT tool calling
              </div>
            </div>
            <span className={`ww-badge ${sysInfo?.aiMode === "openai" ? "ww-badge-teal" : "ww-badge-warning"}`}>
              <Sparkles size={12} />
              {sysInfo?.aiMode === "openai" ? "OpenAI API Live" : "Local RAG Demo Mode"}
            </span>
          </div>

          <div className={styles.statusRow}>
            <div>
              <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>RAG Vector Retrieval</div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                Optional <code>CHROMA_URL</code> for ChromaDB vector store
              </div>
            </div>
            <span className="ww-badge ww-badge-muted">{sysInfo?.vectorMode || "local-semantic-rag"}</span>
          </div>
        </div>

        {/* Data Controls & Demo Tools */}
        <div className="ww-card">
          <h2 style={{ fontSize: "1.08rem", marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
            <ShieldCheck size={17} color="#00BAF2" />
            Data Management &amp; Hackathon Demo Controls
          </h2>
          <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginBottom: 18 }}>
            Export a full copy of your saved profile, goals, and metrics, or populate/reset sample
            Indian household demo data for presentation walkthroughs.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <button
              type="button"
              className="ww-btn ww-btn-secondary"
              onClick={handleExportJson}
              disabled={exporting}
            >
              <Download size={16} />
              {exporting ? "Exporting..." : "Export My Financial Data (JSON)"}
            </button>

            <button
              type="button"
              className="ww-btn ww-btn-secondary"
              onClick={() => setConfirmSeedOpen(true)}
            >
              <RefreshCw size={16} />
              Load / Reset Sample Demo Financial Data
            </button>

            <button type="button" className="ww-btn ww-btn-danger" onClick={handleSignOut}>
              <LogOut size={16} />
              Sign Out of WealthWise
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmSeedOpen}
        title="Load Sample Financial Data?"
        description="This will replace your current Financial Profile, Transactions, Investments, Loans, and Goals with WealthWise's realistic Indian hackathon demo dataset."
        confirmLabel="Load Sample Data"
        danger={false}
        loading={seeding}
        onConfirm={handleResetSampleData}
        onCancel={() => setConfirmSeedOpen(false)}
      />
    </AppShell>
  );
}
