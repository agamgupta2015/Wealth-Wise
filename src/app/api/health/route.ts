import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  const databaseMode = await db.getMode();
  const aiMode = process.env.OPENAI_API_KEY?.trim() ? "openai" : "demo-rag";
  const vectorMode = process.env.CHROMA_URL?.trim()
    ? "chromadb"
    : process.env.OPENAI_API_KEY?.trim()
      ? "openai-embeddings"
      : "local-semantic-rag";

  return NextResponse.json({
    status: "ok",
    app: "WealthWise",
    databaseMode,
    aiMode,
    vectorMode,
    timestamp: new Date().toISOString(),
  });
}
