import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { handleApiError, requireAuth } from "@/lib/api-utils";
import { partialGoalSchema } from "@/lib/validations";
import { calculateGoalMetrics } from "@/services/calculators";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const { id } = await context.params;
    const body = await req.json();
    const parsed = partialGoalSchema.parse(body);

    const updated = await db.updateGoal(auth.session.userId, id, parsed);
    if (!updated) {
      return NextResponse.json({ error: "Goal not found" }, { status: 404 });
    }
    return NextResponse.json({ goal: calculateGoalMetrics(updated), message: "Goal updated" });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const { id } = await context.params;
    const deleted = await db.deleteGoal(auth.session.userId, id);
    if (!deleted) {
      return NextResponse.json({ error: "Goal not found" }, { status: 404 });
    }
    return NextResponse.json({ message: "Goal deleted" });
  } catch (err) {
    return handleApiError(err);
  }
}
