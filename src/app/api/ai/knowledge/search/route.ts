import { NextRequest, NextResponse } from "next/server";
import { handleApiError, requireAuth } from "@/lib/api-utils";
import { knowledgeSearchSchema } from "@/lib/validations";
import { searchFinancialKnowledge } from "@/services/rag";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const body = await req.json();
    const parsed = knowledgeSearchSchema.parse(body);

    const data = await searchFinancialKnowledge(parsed);
    return NextResponse.json(data);
  } catch (err) {
    return handleApiError(err);
  }
}
