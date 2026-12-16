import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { handleApiError, requireAuth } from "@/lib/api-utils";
import { loanSchema } from "@/lib/validations";

export async function GET() {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const loans = await db.listLoans(auth.session.userId);
    return NextResponse.json({ loans });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const body = await req.json();
    const parsed = loanSchema.parse(body);
    const loan = await db.createLoan(auth.session.userId, parsed);
    return NextResponse.json({ loan, message: "Loan added" }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
