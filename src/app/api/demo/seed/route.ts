import { NextResponse } from "next/server";
import { handleApiError, requireAuth } from "@/lib/api-utils";
import { populateSampleDataForUser } from "@/lib/seed-data";

export async function POST() {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    await populateSampleDataForUser(auth.session.userId);
    return NextResponse.json({
      message: "Sample financial profile, transactions, investments, loans, and goals loaded!",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
