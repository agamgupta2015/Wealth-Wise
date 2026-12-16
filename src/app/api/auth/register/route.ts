import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { attachSessionCookie, createSessionToken, hashPassword, sanitizeUser } from "@/lib/auth";
import { registerSchema } from "@/lib/validations";
import { handleApiError } from "@/lib/api-utils";
import { ensureKnowledgeBaseSeeded } from "@/lib/seed-data";

export async function POST(req: NextRequest) {
  try {
    await ensureKnowledgeBaseSeeded();
    const body = await req.json();
    const parsed = registerSchema.parse(body);

    const existing = await db.findUserByEmail(parsed.email);
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please log in instead." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.password);
    const user = await db.createUser({
      name: parsed.name,
      email: parsed.email,
      passwordHash,
      occupation: parsed.occupation || "",
      age: parsed.age,
      riskProfile: "Moderate",
      preferences: {
        currencyFormat: "INR",
        aiContextEnabled: true,
        emailDigest: true,
        budgetAlerts: true,
      },
    });

    const token = await createSessionToken({
      userId: user._id,
      email: user.email,
      name: user.name,
    });

    const res = NextResponse.json(
      { user: sanitizeUser(user), message: "Account created successfully" },
      { status: 201 }
    );
    return attachSessionCookie(res, token);
  } catch (err) {
    return handleApiError(err);
  }
}
