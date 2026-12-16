import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { handleApiError, requireAuth } from "@/lib/api-utils";
import { learningProgressSchema } from "@/lib/validations";
import { LEARNING_LESSONS } from "@/constants/learning";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const body = await req.json();
    const parsed = learningProgressSchema.parse(body);

    const exists = LEARNING_LESSONS.some((l) => l.id === parsed.lessonId);
    if (!exists) {
      return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
    }

    const record = await db.upsertLearningProgress(
      auth.session.userId,
      parsed.lessonId,
      parsed.completed,
      parsed.quizScore
    );

    return NextResponse.json({ progress: record, message: "Learning progress updated" });
  } catch (err) {
    return handleApiError(err);
  }
}
