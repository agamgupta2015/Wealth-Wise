import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError, requireAuth } from "@/lib/api-utils";
import { executeApprovedMcpAction } from "@/services/mcp-server";

const executeActionSchema = z.object({
  actionType: z.enum([
    "rebalance_sip_split",
    "sweep_idle_cash_to_goal",
    "prepay_highest_rate_loan",
    "execute_salary_autopilot",
    "create_leak_recovery_sip",
    "start_trust_ladder_rung",
  ]),
  label: z.string().min(2),
  description: z.string().min(2),
  safetyChecks: z.array(z.string()).default([]),
  params: z.record(z.unknown()).default({}),
});

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    const body = await req.json();
    const parsed = executeActionSchema.parse(body);

    const result = await executeApprovedMcpAction(auth.session.userId, parsed);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
