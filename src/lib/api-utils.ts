import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getSessionFromCookies, SessionPayload } from "./auth";
import { db } from "./db";

export async function requireAuth(): Promise<
  { session: SessionPayload; error?: never } | { session?: never; error: NextResponse }
> {
  const session = await getSessionFromCookies();
  if (!session) {
    return {
      error: NextResponse.json(
        { error: "Authentication required. Please sign in." },
        { status: 401 }
      ),
    };
  }
  const user = await db.findUserById(session.userId);
  if (!user) {
    return {
      error: NextResponse.json(
        { error: "Session expired or account not found. Please sign in again." },
        { status: 401 }
      ),
    };
  }
  return { session };
}

export function handleApiError(err: unknown) {
  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: err.errors.map((e) => ({
          field: e.path.join("."),
          message: e.message,
        })),
      },
      { status: 400 }
    );
  }
  const message = err instanceof Error ? err.message : "An unexpected error occurred";
  return NextResponse.json({ error: message }, { status: 500 });
}
