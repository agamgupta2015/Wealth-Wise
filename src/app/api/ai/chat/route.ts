import { NextRequest, NextResponse } from "next/server";
import { handleApiError, requireAuth } from "@/lib/api-utils";
import { aiChatSchema } from "@/lib/validations";
import { runAIAssistantTurn } from "@/services/ai-assistant";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const body = await req.json();
    const parsed = aiChatSchema.parse(body);

    const result = await runAIAssistantTurn({
      userId: auth.session.userId,
      sessionId: parsed.sessionId,
      message: parsed.message,
      includeProfileContext: parsed.includeProfileContext,
    });

    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
