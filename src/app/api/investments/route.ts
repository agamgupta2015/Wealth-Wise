import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { handleApiError, requireAuth } from "@/lib/api-utils";
import { investmentSchema } from "@/lib/validations";

export async function GET() {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const investments = await db.listInvestments(auth.session.userId);
    return NextResponse.json({ investments });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const body = await req.json();
    const parsed = investmentSchema.parse(body);
    const investment = await db.createInvestment(auth.session.userId, parsed);
    return NextResponse.json({ investment, message: "Investment added" }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
