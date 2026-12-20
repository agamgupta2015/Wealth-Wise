import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError, requireAuth } from "@/lib/api-utils";
import { buildTrustPlan, getSavedTrustPlan } from "@/services/trust-engine";

const planSchema = z.object({
  fearText: z.string().trim().max(600).optional(),
  amount: z.number().min(5000).max(5000000).optional(),
  sleepWellInr: z.number().min(0).max(5000000).optional(),
});

/** GET /api/trust: the user's remembered Trust Ladder, or null if they never built one. */
export async function GET() {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const plan = await getSavedTrustPlan(auth.session.userId);
    return NextResponse.json({ plan });
  } catch (err) {
    return handleApiError(err);
  }
}

/** POST /api/trust: diagnose the fear, simulate the downside and build the ladder. */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const input = planSchema.parse(await req.json());
    const plan = await buildTrustPlan(auth.session.userId, input);
    return NextResponse.json({ plan });
  } catch (err) {
    return handleApiError(err);
  }
}
