import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { handleApiError, requireAuth } from "@/lib/api-utils";
import { goalSchema } from "@/lib/validations";
import { calculateGoalMetrics } from "@/services/calculators";

export async function GET() {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const goals = await db.listGoals(auth.session.userId);
    return NextResponse.json({ goals: goals.map(calculateGoalMetrics) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const body = await req.json();
    const parsed = goalSchema.parse(body);
    const created = await db.createGoal(auth.session.userId, parsed);
    return NextResponse.json(
      { goal: calculateGoalMetrics(created), message: "Goal created" },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
