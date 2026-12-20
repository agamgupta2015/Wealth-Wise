"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Cpu,
  Play,
  CheckCircle2,
  ShieldCheck,
  Code2,
  Loader2,
  Zap,
  RefreshCw,
  PiggyBank,
  Scale,
  CalendarClock,
  Scissors,
  Footprints,
  Database,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { McpActionLogRecord, McpProposedAction, McpWorkflowAnalysis } from "@/types";
import { formatDateShort, formatINR } from "@/utils/format";
import styles from "./Autopilot.module.css";

interface McpToolCatalogItem {
  name: string;
  title: string;
  connector: string;
  description: string;
  painPoint: string;
}

interface McpResourceItem {
  uri: string;
  name: string;
  description: string;
}

const TOOL_ICONS: Record<string, React.ComponentType<{ size?: number }>> = {
  paytm_audit_sip_portfolio: RefreshCw,
  paytm_scan_idle_cash_leak: PiggyBank,
  paytm_optimize_loan_vs_sip: Scale,
  paytm_build_salary_autopilot: CalendarClock,
  paytm_detect_spending_leaks: Scissors,
  paytm_build_trust_ladder: Footprints,
};

export default function AutopilotMcpPage() {
  const { showToast } = useToast();

  const [protocolVersion, setProtocolVersion] = useState("2024-11-05");
  const [tools, setTools] = useState<McpToolCatalogItem[]>([]);
  const [resources, setResources] = useState<McpResourceItem[]>([]);
  const [logs, setLogs] = useState<McpActionLogRecord[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  // Per-tool live scan results & raw JSON-RPC inspector state
  const [results, setResults] = useState<Record<string, McpWorkflowAnalysis>>({});
  const [rawPayloads, setRawPayloads] = useState<Record<string, { req: unknown; res: unknown }>>({});
  const [openInspector, setOpenInspector] = useState<Record<string, boolean>>({});
  const [runningTool, setRunningTool] = useState<string | null>(null);
  const [runningAll, setRunningAll] = useState(false);
  const [executedTools, setExecutedTools] = useState<Record<string, boolean>>({});

  // Human-in-the-Loop Approval Dialog
  const [pendingApproval, setPendingApproval] = useState<{
    toolName: string;
    action: McpProposedAction;
  } | null>(null);
  const [executingAction, setExecutingAction] = useState(false);

  // MCP Resource live reader
  const [activeResourceUri, setActiveResourceUri] = useState<string | null>(null);
  const [resourceText, setResourceText] = useState<string>("");
  const [loadingResource, setLoadingResource] = useState(false);

  const loadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const res = await fetch("/api/mcp", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load MCP hub");
      const data = await res.json();
      setProtocolVersion(data.protocolVersion || "2024-11-05");
      setTools(data.tools || []);
      setResources(data.resources || []);
      setLogs(data.logs || []);
    } catch {
      showToast("Unable to connect to WealthWise MCP Server.", "error");
    } finally {
      setLoadingCatalog(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  async function invokeMcpTool(toolName: string, silent = false) {
    setRunningTool(toolName);
    const rpcRequest = {
      jsonrpc: "2.0",
      id: Date.now(),
      method: "tools/call",
      params: { name: toolName, arguments: {} },
    };
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rpcRequest),
      });
      const json = await res.json();
      if (!res.ok || json.error) {
        throw new Error(json.error?.message || "MCP tool execution failed");
      }
      const analysis = json.result?.structuredContent as McpWorkflowAnalysis;
      if (analysis) {
        setResults((prev) => ({ ...prev, [toolName]: analysis }));
        setRawPayloads((prev) => ({ ...prev, [toolName]: { req: rpcRequest, res: json } }));
        setExecutedTools((prev) => ({ ...prev, [toolName]: false }));
      }
      if (!silent) {
        showToast("MCP Agent scan completed! Review the proposed action below.", "success");
        await loadCatalog();
      }
    } catch (err) {
      if (!silent) {
        showToast(err instanceof Error ? err.message : "MCP scan failed", "error");
      }
    } finally {
      setRunningTool(null);
    }
  }

  async function handleRunAllScans() {
    if (tools.length === 0) return;
    setRunningAll(true);
    try {
      for (const tool of tools) {
        await invokeMcpTool(tool.name, true);
      }
      await loadCatalog();
      showToast("Full Paytm MCP Money Scan complete!", "success");
    } finally {
      setRunningAll(false);
    }
  }

  async function handleApproveAndExecute() {
    if (!pendingApproval) return;
    setExecutingAction(true);
    try {
      const res = await fetch("/api/mcp/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pendingApproval.action),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Execution failed");

      setExecutedTools((prev) => ({ ...prev, [pendingApproval.toolName]: true }));
      showToast(data.message || "Action executed cleanly in Paytm Sandbox!", "success");
      setPendingApproval(null);
      await loadCatalog();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Action execution failed", "error");
    } finally {
      setExecutingAction(false);
    }
  }

  async function handleReadResource(uri: string) {
    setActiveResourceUri(uri);
    setLoadingResource(true);
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method: "resources/read",
          params: { uri },
        }),
      });
      const json = await res.json();
      const text = json.result?.contents?.[0]?.text || JSON.stringify(json, null, 2);
      setResourceText(text);
    } catch {
      setResourceText("Unable to read MCP resource.");
    } finally {
      setLoadingResource(false);
    }
  }

  return (
    <AppShell>
      {/* Paytm Navy MCP Hero Banner */}
      <section className={styles.heroBanner}>
        <div className={styles.heroTop}>
          <div>
            <span className={styles.protocolTag}>
              <Cpu size={13} />
              MODEL CONTEXT PROTOCOL (MCP v{protocolVersion}) · HUMAN-IN-THE-LOOP CO-PILOT
            </span>
            <h1 className={styles.heroTitle}>Paytm WealthWise AI Autopilot (MCP Hub)</h1>
            <p className={styles.heroSub}>
              Don&apos;t just view charts: let AI + MCP proactively scan your SIPs, idle cash,
              high-interest loans, salary flow, and UPI spending leaks, then propose safe 1-click
              actions you explicitly approve before execution.
            </p>
          </div>
          <button
            type="button"
            className="ww-btn ww-btn-primary ww-btn-lg"
            onClick={handleRunAllScans}
            disabled={runningAll || loadingCatalog}
          >
            {runningAll ? <Loader2 size={17} className="ww-spin" /> : <Zap size={17} />}
            <span>{runningAll ? "Running all MCP tools..." : "Run Full Money Scan"}</span>
          </button>
        </div>

        <div className={styles.connectorsRow}>
          {[
            "Paytm Money MCP",
            "Account Aggregator MCP",
            "Paytm Loans MCP",
            "NPCI UPI AutoPay MCP",
            "UPI Spend Insights MCP",
          ].map((c) => (
            <span key={c} className={styles.connectorPill}>
              <span className={styles.dotLive} />
              {c} · Sandbox
            </span>
          ))}
        </div>
      </section>

      {/* Agentic MCP Workflows */}
      {loadingCatalog ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="ww-skeleton" style={{ height: 120 }} />
          <div className="ww-skeleton" style={{ height: 120 }} />
        </div>
      ) : (
        <div className={styles.workflowGrid}>
          {tools.map((tool) => {
            const Icon = TOOL_ICONS[tool.name] || Cpu;
            const analysis = results[tool.name];
            const isRunning = runningTool === tool.name;
            const isExecuted = executedTools[tool.name];

            return (
              <article
                key={tool.name}
                className={`${styles.workflowCard} ${analysis ? styles.workflowCardActive : ""}`}
              >
                <div className={styles.wfHeader}>
                  <div className={styles.wfHeaderLeft}>
                    <div className={styles.wfIcon}>
                      <Icon size={21} />
                    </div>
                    <div>
                      <h2 className={styles.wfTitle}>{tool.title}</h2>
                      <p className={styles.wfPain}>
                        <strong>User Headache Solved:</strong> {tool.painPoint}
                      </p>
                      <div className={styles.wfMetaRow}>
                        <span className="ww-badge ww-badge-teal">{tool.connector}</span>
                        <span className="ww-badge ww-badge-muted">
                          <code>{tool.name}</code>
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className={`ww-btn ${analysis ? "ww-btn-secondary" : "ww-btn-primary"} ww-btn-sm`}
                    onClick={() => void invokeMcpTool(tool.name)}
                    disabled={isRunning || runningAll}
                  >
                    {isRunning ? <Loader2 size={15} className="ww-spin" /> : <Play size={14} />}
                    <span>{isRunning ? "Scanning via MCP..." : analysis ? "Re-Scan" : "Scan with MCP"}</span>
                  </button>
                </div>

                {/* Live Analysis & Human-in-the-Loop Action Proposal */}
                {analysis && (
                  <div className={styles.resultBox}>
                    <div className={styles.headlineRow}>
                      <div className={styles.headlineText}>{analysis.headline}</div>
                      <span
                        className={`ww-badge ${
                          analysis.severity === "attention"
                            ? "ww-badge-warning"
                            : analysis.severity === "healthy"
                              ? "ww-badge-success"
                              : "ww-badge-info"
                        }`}
                      >
                        {analysis.estimatedBenefitLabel}:{" "}
                        {formatINR(analysis.estimatedBenefitInr)}
                      </span>
                    </div>

                    <div className={styles.metricsGrid}>
                      {analysis.metrics.map((m) => (
                        <div key={m.label} className={styles.metricTile}>
                          <div className={styles.metricLabel}>{m.label}</div>
                          <div className={`${styles.metricVal} tabular-nums`}>{m.value}</div>
                        </div>
                      ))}
                    </div>

                    <ul className={styles.findingsList}>
                      {analysis.findings.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>

                    {/* Human-in-the-Loop Proposed Action Card */}
                    <div className={styles.actionBox}>
                      <div className={styles.actionHead}>
                        <div>
                          <div style={{ fontSize: "0.73rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: "#00BAF2" }}>
                            Proposed Action (Requires Your Explicit Approval)
                          </div>
                          <div style={{ fontSize: "0.96rem", fontWeight: 700, color: "#002970", marginTop: 2 }}>
                            {analysis.proposedAction.label}
                          </div>
                        </div>

                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className="ww-btn ww-btn-secondary ww-btn-sm"
                            onClick={() =>
                              setOpenInspector((prev) => ({
                                ...prev,
                                [tool.name]: !prev[tool.name],
                              }))
                            }
                          >
                            <Code2 size={14} />
                            <span>MCP JSON-RPC</span>
                            {openInspector[tool.name] ? (
                              <ChevronUp size={14} />
                            ) : (
                              <ChevronDown size={14} />
                            )}
                          </button>

                          <button
                            type="button"
                            className={`ww-btn ww-btn-sm ${isExecuted ? "ww-btn-secondary" : "ww-btn-primary"}`}
                            disabled={isExecuted}
                            onClick={() =>
                              setPendingApproval({
                                toolName: tool.name,
                                action: analysis.proposedAction,
                              })
                            }
                          >
                            <CheckCircle2 size={15} />
                            <span>
                              {isExecuted
                                ? "Executed in Sandbox"
                                : "Approve & Execute"}
                            </span>
                          </button>
                        </div>
                      </div>

                      <p style={{ fontSize: "0.85rem", color: "#334155", lineHeight: 1.5 }}>
                        {analysis.proposedAction.description}
                      </p>

                      <div className={styles.safetyList}>
                        {analysis.proposedAction.safetyChecks.map((check, i) => (
                          <div key={i} className={styles.safetyItem}>
                            <ShieldCheck size={14} />
                            <span>{check}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Live JSON-RPC 2.0 Inspector */}
                    {openInspector[tool.name] && rawPayloads[tool.name] && (
                      <pre className={styles.jsonInspector}>
                        {JSON.stringify(
                          {
                            endpoint: "POST /api/mcp",
                            request: rawPayloads[tool.name].req,
                            response: rawPayloads[tool.name].res,
                          },
                          null,
                          2
                        )}
                      </pre>
                    )}

                    <div className="ww-disclaimer">
                      <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{analysis.disclaimer}</span>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Bottom Grid: Live MCP Resources Explorer + Immutable Audit Trail */}
      <div className={styles.bottomGrid}>
        <div className="ww-card">
          <h3 style={{ fontSize: "1.02rem", marginBottom: 4, display: "flex", alignItems: "center", gap: 8 }}>
            <Database size={17} color="#00BAF2" />
            Live MCP Resources (<code>resources/read</code>)
          </h3>
          <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: 14 }}>
            Click any URI to fetch your live financial state over JSON-RPC 2.0 Model Context
            Protocol.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {resources.map((resItem) => (
              <button
                key={resItem.uri}
                type="button"
                className={styles.resourceBtn}
                onClick={() => void handleReadResource(resItem.uri)}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "#002970" }}>
                    {resItem.name}
                  </div>
                  <code style={{ fontSize: "0.74rem", color: "#0284C7" }}>{resItem.uri}</code>
                </div>
                <Play size={14} color="#00BAF2" />
              </button>
            ))}
          </div>

          {activeResourceUri && (
            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#002970", marginBottom: 6 }}>
                Live Payload: <code>{activeResourceUri}</code>
              </div>
              {loadingResource ? (
                <div className="ww-skeleton" style={{ height: 120 }} />
              ) : (
                <pre className={styles.jsonInspector}>{resourceText}</pre>
              )}
            </div>
          )}
        </div>

        <div className="ww-card">
          <h3 style={{ fontSize: "1.02rem", marginBottom: 4 }}>
            MCP Action &amp; Consent Audit Trail
          </h3>
          <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: 14 }}>
            Every MCP tool scan and user-approved sandbox action is permanently logged for
            transparency.
          </p>

          {logs.length === 0 ? (
            <div className="ww-empty" style={{ padding: 28 }}>
              <p>No MCP scans executed yet. Click &ldquo;Scan with MCP&rdquo; above to begin.</p>
            </div>
          ) : (
            <div className="ww-table-wrap">
              <table className="ww-table">
                <thead>
                  <tr>
                    <th>Action / Tool</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Est. Impact</th>
                    <th style={{ textAlign: "right" }}>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.slice(0, 8).map((log) => (
                    <tr key={log._id}>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: "0.84rem" }}>{log.title}</div>
                        <div style={{ fontSize: "0.73rem", color: "var(--text-muted)" }}>
                          {log.connector} · <code>{log.toolName}</code>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`ww-badge ${
                            log.status === "executed" ? "ww-badge-success" : "ww-badge-info"
                          }`}
                        >
                          {log.status === "executed" ? "Approved & Executed" : "Analyzed"}
                        </span>
                      </td>
                      <td className="tabular-nums" style={{ textAlign: "right", fontWeight: 700 }}>
                        {formatINR(log.estimatedImpactInr)}
                      </td>
                      <td style={{ textAlign: "right", fontSize: "0.78rem", color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                        {formatDateShort(log.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Human-in-the-Loop Explicit Approval Dialog */}
      <ConfirmDialog
        open={Boolean(pendingApproval)}
        title="Approve & Execute MCP Action?"
        description={`${pendingApproval?.action.description || ""} This executes in Paytm WealthWise Sandbox Mode and updates your persisted Dashboard, Goals, Portfolio, and Transactions ledger.`}
        confirmLabel="Approve & Execute in Sandbox"
        danger={false}
        loading={executingAction}
        onConfirm={handleApproveAndExecute}
        onCancel={() => setPendingApproval(null)}
      />
    </AppShell>
  );
}
