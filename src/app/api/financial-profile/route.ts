import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { handleApiError, requireAuth } from "@/lib/api-utils";
import { financialProfileSchema, partialFinancialProfileSchema } from "@/lib/validations";
import { assessFinancialHealth } from "@/services/financial-health";

export async function GET() {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const profile = await db.getFinancialProfile(auth.session.userId);
    const health = profile ? assessFinancialHealth(profile) : null;
    return NextResponse.json({ profile, health });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const body = await req.json();
    const parsed = financialProfileSchema.parse(body);
    const profile = await db.upsertFinancialProfile(auth.session.userId, parsed);
    const health = assessFinancialHealth(profile);
    return NextResponse.json(
      { profile, health, message: "Financial profile saved" },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const body = await req.json();
    const parsed = partialFinancialProfileSchema.parse(body);
    const profile = await db.upsertFinancialProfile(auth.session.userId, parsed);
    const health = assessFinancialHealth(profile);
    return NextResponse.json({ profile, health, message: "Financial profile updated" });
  } catch (err) {
    return handleApiError(err);
  }
}
