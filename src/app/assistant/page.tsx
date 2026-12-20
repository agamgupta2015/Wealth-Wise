"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bot,
  User,
  Send,
  Plus,
  Trash2,
  BookOpen,
  Calculator,
  Search,
  Loader2,
  ShieldAlert,
  MessageSquare,
  Sparkles,
  Cpu,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useToast } from "@/components/ui/ToastProvider";
import { ChatMessageRecord, ChatSessionRecord, CitationItem } from "@/types";
import styles from "./Assistant.module.css";

const STARTER_PROMPTS = [
  "I earn ₹1,00,000 per month. My expenses are ₹30,000 and my EMI is ₹20,000. How should I plan my remaining money?",
  "Audit my SIP portfolio via Paytm MCP for fee drag, allocation drift, and tax-safe rebalancing.",
  "Should I prepay my highest-interest loan or invest via SIP? Run a Paytm MCP optimization check.",
  "Scan my idle cash & spending leaks to find safe money I can automate into goals.",
];

const TOOL_KEY_LABELS: Record<string, string> = {
  monthlySurplus: "Monthly Surplus",
  savingsRate: "Savings Rate",
  dtiRatio: "Debt-to-Income Ratio",
  emergencyTarget6Months: "6-Month Emergency Target",
  totalInvested: "Total Invested",
  estimatedWealthGained: "Est. Wealth Gained",
  estimatedFutureValue: "Est. Future Value",
  monthlyEmi: "Monthly EMI",
  totalInterest: "Total Interest",
  totalPayment: "Total Payable",
  futureCost: "Future Cost",
  purchasingPowerToday: "Idle Cash Buying Power",
  increasePercent: "Cost Increase",
};

function formatToolKey(key: string): string {
  if (TOOL_KEY_LABELS[key]) return TOOL_KEY_LABELS[key];
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Za-z])(\d+)/g, "$1 $2 ")
    .replace(/^./, (c) => c.toUpperCase())
    .trim();
}

function renderFormattedText(content: string) {
  const lines = content.split(/\r?\n/);
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];
  let listOrdered = false;
  let keyCounter = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    const items = listItems;
    const ordered = listOrdered;
    listItems = [];
    if (ordered) {
      elements.push(
        <ol key={`list-${keyCounter++}`} className={styles.richList}>
          {items.map((item, i) => (
            <li key={i}>{renderInlineBold(item)}</li>
          ))}
        </ol>
      );
    } else {
      elements.push(
        <ul key={`list-${keyCounter++}`} className={styles.richList}>
          {items.map((item, i) => (
            <li key={i}>{renderInlineBold(item)}</li>
          ))}
        </ul>
      );
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      flushList();
      elements.push(
        <h4 key={`h-${keyCounter++}`} className={styles.richHeading}>
          {renderInlineBold(headingMatch[1])}
        </h4>
      );
      continue;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      if (listItems.length > 0 && listOrdered) flushList();
      listOrdered = false;
      listItems.push(bulletMatch[1]);
      continue;
    }

    const numMatch = line.match(/^\d+\.\s+(.+)$/);
    if (numMatch) {
      if (listItems.length > 0 && !listOrdered) flushList();
      listOrdered = true;
      listItems.push(numMatch[1]);
      continue;
    }

    flushList();
    elements.push(
      <p key={`p-${keyCounter++}`} className={styles.richPara}>
        {renderInlineBold(line)}
      </p>
    );
  }

  flushList();
  return elements;
}

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} style={{ color: "#002970" }}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={i} style={{ color: "#475569" }}>
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export default function AssistantPage() {
  const { showToast } = useToast();
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const [sideTab, setSideTab] = useState<"history" | "knowledge">("history");
  const [sessions, setSessions] = useState<ChatSessionRecord[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [aiMode, setAiMode] = useState<"openai" | "demo-rag">("demo-rag");
  const [includeProfile, setIncludeProfile] = useState(true);

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);

  // RAG Knowledge Base explorer state
  const [kbQuery, setKbQuery] = useState("");
  const [kbResults, setKbResults] = useState<CitationItem[]>([]);
  const [kbLoading, setKbLoading] = useState(false);
  const [kbMethod, setKbMethod] = useState<string>("");

  const loadHistory = useCallback(async (sessionId?: string | null) => {
    setLoadingHistory(true);
    try {
      const qs = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : "";
      const res = await fetch(`/api/ai/chat/history${qs}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load chat history");
      const data = await res.json();
      setSessions(data.sessions || []);
      setActiveSessionId(data.activeSessionId || null);
      setMessages(data.messages || []);
      if (data.aiMode) setAiMode(data.aiMode);
    } catch {
      showToast("Unable to load AI chat history.", "error");
    } finally {
      setLoadingHistory(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  async function handleSend(promptText?: string) {
    const text = (promptText ?? input).trim();
    if (!text || sending) return;
    setInput("");
    setSending(true);

    // Optimistic user message
    const optimisticId = `temp-${Date.now()}`;
    const optimisticMsg: ChatMessageRecord = {
      _id: optimisticId,
      sessionId: activeSessionId || "pending",
      userId: "me",
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticMsg]);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          sessionId: activeSessionId || undefined,
          includeProfileContext: includeProfile,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Assistant request failed");

      setActiveSessionId(data.sessionId);
      setAiMode(data.mode);
      setMessages((prev) => [
        ...prev.filter((m) => m._id !== optimisticId),
        data.userMessage,
        data.assistantMessage,
      ]);

      // Refresh session list
      const histRes = await fetch(`/api/ai/chat/history?sessionId=${encodeURIComponent(data.sessionId)}`);
      if (histRes.ok) {
        const histData = await histRes.json();
        setSessions(histData.sessions || []);
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m._id !== optimisticId));
      showToast(err instanceof Error ? err.message : "Could not get AI response", "error");
    } finally {
      setSending(false);
    }
  }

  async function handleDeleteSession(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/ai/chat/history?sessionId=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      showToast("Conversation removed.", "info");
      if (activeSessionId === id) {
        setActiveSessionId(null);
        setMessages([]);
      }
      await loadHistory();
    } catch {
      showToast("Failed to delete conversation.", "error");
    }
  }

  async function handleKnowledgeSearch(e: React.FormEvent) {
    e.preventDefault();
    if (kbQuery.trim().length < 2) return;
    setKbLoading(true);
    try {
      const res = await fetch("/api/ai/knowledge/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: kbQuery.trim(), topK: 4 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Search failed");
      setKbResults(data.results || []);
      setKbMethod(data.retrievalMethod || "local-semantic-rag");
    } catch {
      showToast("Knowledge search failed.", "error");
    } finally {
      setKbLoading(false);
    }
  }

  return (
    <AppShell>
      <div className="ww-page-header" style={{ marginBottom: 16 }}>
        <div>
          <h1 className="ww-page-title">AI Financial Education Assistant</h1>
          <p className="ww-page-subtitle">
            Context-aware financial guidance backed by deterministic backend calculations and
            SEBI/RBI/AMFI RAG citations.
          </p>
        </div>
        <span className={`ww-badge ${aiMode === "openai" ? "ww-badge-teal" : "ww-badge-warning"}`}>
          <Sparkles size={13} />
          {aiMode === "openai" ? "OpenAI + Tool Calling Active" : "Local RAG + Deterministic Tool Mode"}
        </span>
      </div>

      <div className={styles.workspace}>
        {/* Left Panel: Sessions & RAG Explorer */}
        <aside className={styles.sidePanel}>
          <div className={styles.sideTabs}>
            <button
              type="button"
              className={`${styles.sideTab} ${sideTab === "history" ? styles.sideTabActive : ""}`}
              onClick={() => setSideTab("history")}
            >
              <MessageSquare size={14} />
              Chats
            </button>
            <button
              type="button"
              className={`${styles.sideTab} ${sideTab === "knowledge" ? styles.sideTabActive : ""}`}
              onClick={() => setSideTab("knowledge")}
            >
              <BookOpen size={14} />
              RAG Search
            </button>
          </div>

          {sideTab === "history" ? (
            <div className={styles.sideBody}>
              <button
                type="button"
                className="ww-btn ww-btn-primary ww-btn-sm"
                style={{ width: "100%", marginBottom: 6 }}
                onClick={() => {
                  setActiveSessionId(null);
                  setMessages([]);
                }}
              >
                <Plus size={15} />
                New Conversation
              </button>

              {loadingHistory ? (
                <div className="ww-skeleton" style={{ height: 100 }} />
              ) : sessions.length === 0 ? (
                <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", textAlign: "center", padding: 16 }}>
                  Your saved conversations will appear here.
                </p>
              ) : (
                sessions.map((s) => (
                  <div
                    key={s._id}
                    className={`${styles.sessionItem} ${activeSessionId === s._id ? styles.sessionItemActive : ""}`}
                    onClick={() => void loadHistory(s._id)}
                  >
                    <span className={styles.sessionTitle}>{s.title}</span>
                    <button
                      type="button"
                      className={styles.sessionDel}
                      onClick={(e) => handleDeleteSession(s._id, e)}
                      aria-label="Delete chat"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className={styles.sideBody}>
              <form onSubmit={handleKnowledgeSearch} style={{ display: "flex", gap: 6 }}>
                <input
                  type="text"
                  className="ww-input"
                  style={{ padding: "8px 10px", fontSize: "0.82rem" }}
                  placeholder="Search SEBI, SIP, FD, EMI..."
                  value={kbQuery}
                  onChange={(e) => setKbQuery(e.target.value)}
                />
                <button type="submit" className="ww-btn ww-btn-primary ww-btn-sm" disabled={kbLoading}>
                  {kbLoading ? <Loader2 size={14} className="ww-spin" /> : <Search size={14} />}
                </button>
              </form>
              {kbMethod && (
                <div style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                  Retrieval engine: <code>{kbMethod}</code>
                </div>
              )}
              {kbResults.length === 0 ? (
                <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", lineHeight: 1.5, marginTop: 6 }}>
                  Query our curated Indian financial literacy vector knowledge base (SEBI, RBI,
                  AMFI, DICGC, PFRDA) directly to see exact retrieved chunks.
                </p>
              ) : (
                kbResults.map((r) => (
                  <div key={r.docId} className={styles.kbResultCard}>
                    <div style={{ fontWeight: 700, color: "#002970" }}>{r.title}</div>
                    <div style={{ fontSize: "0.71rem", color: "var(--text-muted)" }}>
                      {r.source} · Match {(r.score * 100).toFixed(0)}%
                    </div>
                    <p style={{ color: "var(--text-secondary)", lineHeight: 1.45 }}>{r.excerpt}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </aside>

        {/* Right Panel: Chat Stream */}
        <section className={styles.chatPanel}>
          <div className={styles.chatTopBar}>
            <label className={styles.contextToggle}>
              <input
                type="checkbox"
                checked={includeProfile}
                onChange={(e) => setIncludeProfile(e.target.checked)}
              />
              <span>Personalize using my saved Financial Profile &amp; Goals</span>
            </label>
            <Link href="/autopilot" className="ww-btn ww-btn-secondary ww-btn-sm">
              <Cpu size={14} />
              <span>Open MCP Autopilot</span>
            </Link>
          </div>

          <div className={styles.messagesArea}>
            {messages.length === 0 ? (
              <div className={styles.welcomeWrap}>
                <div className={styles.welcomeIcon}>
                  <Bot size={28} />
                </div>
                <h2 style={{ fontSize: "1.25rem" }}>Ask WealthWise AI Anything About Personal Finance</h2>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                  Ask about budgeting, surplus allocation, SIP compounding, FDs, loan EMIs,
                  inflation, or your own financial profile. Calculations run deterministically on
                  the backend with SEBI/RBI/AMFI citations.
                </p>
                <div className={styles.promptGrid}>
                  {STARTER_PROMPTS.map((p, i) => (
                    <button
                      key={i}
                      type="button"
                      className={styles.promptCard}
                      onClick={() => void handleSend(p)}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg._id}
                  className={`${styles.msgRow} ${msg.role === "user" ? styles.msgRowUser : ""}`}
                >
                  <div
                    className={`${styles.msgAvatar} ${
                      msg.role === "user" ? styles.avatarUser : styles.avatarAi
                    }`}
                  >
                    {msg.role === "user" ? <User size={16} /> : <Bot size={16} />}
                  </div>

                  <div
                    className={`${styles.bubble} ${
                      msg.role === "user" ? styles.bubbleUser : styles.bubbleAi
                    }`}
                  >
                    <div>{msg.role === "user" ? msg.content : renderFormattedText(msg.content)}</div>

                    {/* Tool Call Results */}
                    {msg.toolCalls && msg.toolCalls.length > 0 && (
                      <div className={styles.toolCardsWrap}>
                        {msg.toolCalls.map((tc, i) => (
                          <div key={i} className={styles.toolCard}>
                            <div className={styles.toolCardTitle}>
                              <Calculator size={13} />
                              <span>Backend Tool Executed: {tc.label}</span>
                            </div>
                            <div className={styles.toolOutputs}>
                              {Object.entries(tc.outputs).map(([k, v]) => (
                                <span key={k} className={`${styles.toolMetric} tabular-nums`}>
                                  {formatToolKey(k)}:
                                  <strong>{String(v)}</strong>
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Number grounding check (model-written answers only) */}
                    {msg.verification && msg.verification.checked > 0 && (
                      <div
                        className={`ww-badge ${
                          msg.verification.unverified.length === 0 ? "ww-badge-success" : "ww-badge-warning"
                        }`}
                        style={{ marginTop: 10 }}
                      >
                        {msg.verification.unverified.length === 0
                          ? `All ${msg.verification.checked} figures traced to a calculator or source`
                          : `${msg.verification.verified} of ${msg.verification.checked} figures traced; ${msg.verification.unverified.length} unverified`}
                      </div>
                    )}

                    {/* Grounded RAG Citations */}
                    {msg.citations && msg.citations.length > 0 && (
                      <div className={styles.citationsBox}>
                        <div className={styles.citationsTitle}>
                          <BookOpen size={12} />
                          <span>Retrieved RAG Knowledge Sources</span>
                        </div>
                        {msg.citations.slice(0, 2).map((cit) => (
                          <div key={cit.docId} className={styles.citationItem}>
                            <div className={styles.citationHeader}>
                              <span>{cit.title}</span>
                              <span className="ww-badge ww-badge-muted">{cit.category}</span>
                            </div>
                            <div className={styles.citationSource}>{cit.source}</div>
                            <div className={styles.citationExcerpt}>
                              {cit.excerpt.slice(0, 200)}
                              {cit.excerpt.length > 200 ? "…" : ""}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}

            {sending && (
              <div className={styles.msgRow}>
                <div className={`${styles.msgAvatar} ${styles.avatarAi}`}>
                  <Bot size={16} />
                </div>
                <div className={`${styles.bubble} ${styles.bubbleAi}`} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <Loader2 size={16} className="ww-spin" color="#00BAF2" />
                  <span style={{ color: "var(--text-secondary)" }}>
                    Running financial calculations &amp; retrieving educational sources...
                  </span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className={styles.composerWrap}>
            <form
              className={styles.composerForm}
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
            >
              <input
                type="text"
                className="ww-input"
                placeholder="Ask about budgeting, SIPs, FDs, EMIs, inflation, or how to plan your surplus..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={sending}
              />
              <button
                type="submit"
                className="ww-btn ww-btn-primary"
                disabled={sending || !input.trim()}
              >
                {sending ? <Loader2 size={16} className="ww-spin" /> : <Send size={16} />}
                <span>Send</span>
              </button>
            </form>
            <div className={styles.composerDisclaimer}>
              <ShieldAlert size={13} color="#D97706" />
              <span>
                Educational assistant only, not a SEBI-registered investment adviser. Market-linked
                returns are illustrative and never guaranteed.
              </span>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
