import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { handleApiError, requireAuth } from "@/lib/api-utils";
import { transactionSchema } from "@/lib/validations";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");
    const category = searchParams.get("category");
    const search = searchParams.get("search")?.trim().toLowerCase();

    let transactions = await db.listTransactions(auth.session.userId);
    if (type && type !== "all") {
      transactions = transactions.filter((t) => t.type === type);
    }
    if (category && category !== "all") {
      transactions = transactions.filter((t) => t.category.toLowerCase() === category.toLowerCase());
    }
    if (search) {
      transactions = transactions.filter(
        (t) =>
          t.title.toLowerCase().includes(search) ||
          t.category.toLowerCase().includes(search) ||
          (t.notes || "").toLowerCase().includes(search)
      );
    }

    return NextResponse.json({ transactions });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const body = await req.json();
    const parsed = transactionSchema.parse(body);
    const transaction = await db.createTransaction(auth.session.userId, parsed);
    return NextResponse.json({ transaction, message: "Transaction recorded" }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
