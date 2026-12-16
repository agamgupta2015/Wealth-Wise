import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { handleApiError, requireAuth } from "@/lib/api-utils";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("sessionId");
    const sessions = await db.listChatSessions(auth.session.userId);

    const activeSessionId = sessionId || sessions[0]?._id || null;
    const messages = activeSessionId
      ? await db.listChatMessages(auth.session.userId, activeSessionId)
      : [];

    return NextResponse.json({
      sessions,
      activeSessionId,
      messages,
      aiMode: process.env.OPENAI_API_KEY?.trim() ? "openai" : "demo-rag",
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("sessionId");
    if (!sessionId) {
      return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
    }
    const deleted = await db.deleteChatSession(auth.session.userId, sessionId);
    if (!deleted) {
      return NextResponse.json({ error: "Chat session not found" }, { status: 404 });
    }
    return NextResponse.json({ message: "Chat session deleted" });
  } catch (err) {
    return handleApiError(err);
  }
}
