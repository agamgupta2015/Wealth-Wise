import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { handleApiError, requireAuth } from "@/lib/api-utils";
import { LEARNING_CATEGORIES, LEARNING_LESSONS } from "@/constants/learning";

export async function GET() {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    const progress = await db.listLearningProgress(auth.session.userId);
    const progressMap = new Map(progress.map((p) => [p.lessonId, p]));

    const lessons = LEARNING_LESSONS.map((lesson) => {
      const p = progressMap.get(lesson.id);
      return {
        ...lesson,
        completed: p?.completed ?? false,
        quizScore: p?.quizScore ?? null,
        completedAt: p?.completedAt ?? null,
      };
    });

    const completedCount = lessons.filter((l) => l.completed).length;

    return NextResponse.json({
      categories: LEARNING_CATEGORIES,
      lessons,
      stats: {
        totalLessons: lessons.length,
        completedLessons: completedCount,
        completionPercentage:
          lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
