import { NextResponse } from "next/server";
import { handleApiError, requireAuth } from "@/lib/api-utils";
import { getDashboardSummary } from "@/services/dashboard";

export async function GET() {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const summary = await getDashboardSummary(auth.session.userId);
    return NextResponse.json({
      cashflow: summary.incomeVsExpense,
      investmentAllocation: summary.investmentAllocation,
      metrics: summary.metrics,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
