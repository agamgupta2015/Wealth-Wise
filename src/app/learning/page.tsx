"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Clock,
  CheckCircle2,
  Award,
  X,
  Loader2,
  ChevronRight,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useToast } from "@/components/ui/ToastProvider";
import { LearningLesson } from "@/constants/learning";
import styles from "./Learning.module.css";

interface EnrichedLesson extends LearningLesson {
  completed: boolean;
  quizScore: number | null;
  completedAt: string | null;
}

export default function LearningPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<string[]>([]);
  const [lessons, setLessons] = useState<EnrichedLesson[]>([]);
  const [stats, setStats] = useState({ totalLessons: 0, completedLessons: 0, completionPercentage: 0 });
  const [loading, setLoading] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState<"All" | "Beginner" | "Intermediate">("All");

  // Reader modal state
  const [activeLesson, setActiveLesson] = useState<EnrichedLesson | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [updating, setUpdating] = useState(false);

  const loadLearning = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/learning", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load lessons");
      const data = await res.json();
      setCategories(data.categories || []);
      setLessons(data.lessons || []);
      setStats(data.stats || { totalLessons: 0, completedLessons: 0, completionPercentage: 0 });
    } catch {
      showToast("Unable to load learning centre.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadLearning();
  }, [loadLearning]);

  const filtered = useMemo(() => {
    return lessons.filter((l) => {
      if (selectedCategory !== "All" && l.category !== selectedCategory) return false;
      if (selectedDifficulty !== "All" && l.difficulty !== selectedDifficulty) return false;
      return true;
    });
  }, [lessons, selectedCategory, selectedDifficulty]);

  function openLesson(lesson: EnrichedLesson) {
    setActiveLesson(lesson);
    setQuizAnswers({});
  }

  async function toggleComplete(lesson: EnrichedLesson, targetCompleted: boolean) {
    setUpdating(true);
    try {
      let quizScore: number | undefined;
      if (lesson.quiz.length > 0 && Object.keys(quizAnswers).length > 0) {
        const correct = lesson.quiz.filter((q, idx) => quizAnswers[idx] === q.correctIndex).length;
        quizScore = Math.round((correct / lesson.quiz.length) * 100);
      }
      const res = await fetch("/api/learning/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: lesson.id,
          completed: targetCompleted,
          quizScore,
        }),
      });
      if (!res.ok) throw new Error("Failed to save progress");
      showToast(
        targetCompleted ? `Completed "${lesson.title}"!` : "Marked lesson as incomplete.",
        targetCompleted ? "success" : "info"
      );
      await loadLearning();
      setActiveLesson((prev) => (prev ? { ...prev, completed: targetCompleted } : null));
    } catch {
      showToast("Could not update learning progress.", "error");
    } finally {
      setUpdating(false);
    }
  }

  return (
    <AppShell>
      <div className="ww-page-header">
        <div>
          <h1 className="ww-page-title">Financial Learning Centre</h1>
          <p className="ww-page-subtitle">
            Structured, jargon-free lessons on Indian personal finance, SIPs, EMIs, risk protection,
            and retirement planning.
          </p>
        </div>
      </div>

      {/* Progress Banner */}
      <div className={styles.progressBanner}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
              background: "rgba(0, 186, 242, 0.18)",
              border: "1px solid rgba(0, 186, 242, 0.4)",
              color: "#00BAF2",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Award size={26} />
          </div>
          <div>
            <h2 style={{ fontSize: "1.12rem", marginBottom: 2 }}>Your Learning Progress</h2>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.86rem" }}>
              <strong style={{ color: "#00BAF2" }}>{stats.completedLessons}</strong> of{" "}
              <strong>{stats.totalLessons}</strong> lessons completed across {categories.length}{" "}
              financial literacy tracks
            </p>
          </div>
        </div>
        <div className={styles.progressRight}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", marginBottom: 6 }}>
            <span style={{ color: "#BAE6FD" }}>Overall Mastery</span>
            <strong className="tabular-nums" style={{ color: "#FFFFFF" }}>
              {stats.completionPercentage}%
            </strong>
          </div>
          <div className="ww-progress-track" style={{ height: 10 }}>
            <div className="ww-progress-fill" style={{ width: `${stats.completionPercentage}%` }} />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className={styles.filterRow}>
        <div className={styles.catPills}>
          {["All", ...categories].map((cat) => (
            <button
              key={cat}
              type="button"
              className={`${styles.pill} ${selectedCategory === cat ? styles.pillActive : ""}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <select
          className="ww-select"
          style={{ width: "auto", minWidth: 165 }}
          value={selectedDifficulty}
          onChange={(e) => setSelectedDifficulty(e.target.value as "All" | "Beginner" | "Intermediate")}
          aria-label="Filter by difficulty"
        >
          <option value="All">All Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
        </select>
      </div>

      {/* Lessons Grid */}
      {loading ? (
        <div className="ww-grid-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="ww-skeleton" style={{ height: 210 }} />
          ))}
        </div>
      ) : (
        <div className={styles.lessonsGrid}>
          {filtered.map((lesson) => (
            <article
              key={lesson.id}
              className={`ww-card ww-card-interactive ${styles.lessonCard} ${
                lesson.completed ? styles.lessonCompleted : ""
              }`}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div className={styles.lessonTop}>
                  <span className="ww-badge ww-badge-teal">{lesson.category}</span>
                  <div style={{ display: "flex", gap: 6 }}>
                    <span
                      className={`ww-badge ${
                        lesson.difficulty === "Beginner" ? "ww-badge-info" : "ww-badge-warning"
                      }`}
                    >
                      {lesson.difficulty}
                    </span>
                    {lesson.completed && (
                      <span className="ww-badge ww-badge-success">
                        <CheckCircle2 size={11} /> Done
                      </span>
                    )}
                  </div>
                </div>
                <h3 className={styles.lessonTitle}>{lesson.title}</h3>
                <p className={styles.lessonSummary}>{lesson.summary}</p>
              </div>

              <div className={styles.lessonFooter}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "0.78rem", color: "var(--text-muted)" }}>
                  <Clock size={13} />
                  {lesson.readingTimeMinutes} min read
                </span>
                <button
                  type="button"
                  className={`ww-btn ww-btn-sm ${lesson.completed ? "ww-btn-secondary" : "ww-btn-primary"}`}
                  onClick={() => openLesson(lesson)}
                >
                  <BookOpen size={14} />
                  <span>{lesson.completed ? "Review" : "Start Lesson"}</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Interactive Lesson Reader Modal */}
      {activeLesson && (
        <div className="ww-modal-backdrop" onClick={() => setActiveLesson(null)}>
          <div
            className={`ww-modal ${styles.readerModal}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ww-modal-header">
              <div>
                <div style={{ display: "flex", gap: 8, marginBottom: 6, flexWrap: "wrap" }}>
                  <span className="ww-badge ww-badge-teal">{activeLesson.category}</span>
                  <span className="ww-badge ww-badge-info">{activeLesson.difficulty}</span>
                  <span className="ww-badge ww-badge-muted">
                    {activeLesson.readingTimeMinutes} min read
                  </span>
                </div>
                <h3 style={{ fontSize: "1.25rem" }}>{activeLesson.title}</h3>
              </div>
              <button
                type="button"
                className="ww-btn ww-btn-ghost ww-btn-sm"
                onClick={() => setActiveLesson(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className={styles.takeawaysBox}>
              <strong style={{ fontSize: "0.86rem", color: "#002970" }}>Key Takeaways</strong>
              <ul>
                {activeLesson.keyTakeaways.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>

            {activeLesson.sections.map((sec, idx) => (
              <div key={idx} className={styles.sectionBlock}>
                <h4>{sec.heading}</h4>
                <p>{sec.body}</p>
                {sec.example && (
                  <div className={styles.exampleBox}>
                    <strong>Example: </strong>
                    {sec.example}
                  </div>
                )}
              </div>
            ))}

            {/* Quick Knowledge Check */}
            {activeLesson.quiz.length > 0 && (
              <div className={styles.quizBox}>
                <h4 style={{ fontSize: "0.95rem" }}>Quick Knowledge Check</h4>
                {activeLesson.quiz.map((q, qIdx) => {
                  const chosen = quizAnswers[qIdx];
                  const answered = chosen !== undefined;
                  return (
                    <div key={qIdx} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      <div style={{ fontSize: "0.88rem", fontWeight: 600 }}>
                        {qIdx + 1}. {q.question}
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {q.options.map((opt, oIdx) => {
                          let cls = styles.quizOption;
                          if (answered && oIdx === q.correctIndex) {
                            cls += ` ${styles.quizOptionCorrect}`;
                          } else if (answered && oIdx === chosen && oIdx !== q.correctIndex) {
                            cls += ` ${styles.quizOptionWrong}`;
                          }
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              className={cls}
                              onClick={() =>
                                setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                              }
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {answered && (
                        <div style={{ fontSize: "0.8rem", color: "#475569" }}>
                          <strong>Explanation:</strong> {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: 14 }}>
              {activeLesson.sourceNote}
            </p>

            <div className="ww-modal-footer">
              <button
                type="button"
                className="ww-btn ww-btn-secondary"
                onClick={() => setActiveLesson(null)}
              >
                Close
              </button>
              <button
                type="button"
                disabled={updating}
                className={`ww-btn ${activeLesson.completed ? "ww-btn-secondary" : "ww-btn-primary"}`}
                onClick={() => void toggleComplete(activeLesson, !activeLesson.completed)}
              >
                {updating ? <Loader2 size={15} className="ww-spin" /> : <CheckCircle2 size={15} />}
                <span>
                  {activeLesson.completed ? "Mark as Incomplete" : "Mark Lesson Complete"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
