import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hashPassword, sanitizeUser, verifyPassword } from "@/lib/auth";
import { handleApiError, requireAuth } from "@/lib/api-utils";
import { updateUserSchema } from "@/lib/validations";

export async function GET() {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const user = await db.findUserById(auth.session.userId);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    return NextResponse.json({ user: sanitizeUser(user) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const body = await req.json();
    const parsed = updateUserSchema.parse(body);

    const existing = await db.findUserById(auth.session.userId);
    if (!existing) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const updates: Record<string, unknown> = {};
    if (parsed.name !== undefined) updates.name = parsed.name;
    if (parsed.phone !== undefined) updates.phone = parsed.phone;
    if (parsed.occupation !== undefined) updates.occupation = parsed.occupation;
    if (parsed.age !== undefined) updates.age = parsed.age;
    if (parsed.riskProfile !== undefined) updates.riskProfile = parsed.riskProfile;
    if (parsed.preferences !== undefined) {
      updates.preferences = {
        currencyFormat: parsed.preferences.currencyFormat ?? existing.preferences?.currencyFormat ?? "INR",
        aiContextEnabled: parsed.preferences.aiContextEnabled ?? existing.preferences?.aiContextEnabled ?? true,
        emailDigest: parsed.preferences.emailDigest ?? existing.preferences?.emailDigest ?? true,
        budgetAlerts: parsed.preferences.budgetAlerts ?? existing.preferences?.budgetAlerts ?? true,
      };
    }

    if (parsed.newPassword) {
      if (!parsed.currentPassword) {
        return NextResponse.json(
          { error: "Current password is required to change your password." },
          { status: 400 }
        );
      }
      const match = await verifyPassword(parsed.currentPassword, existing.passwordHash);
      if (!match) {
        return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
      }
      updates.passwordHash = await hashPassword(parsed.newPassword);
    }

    const updated = await db.updateUser(auth.session.userId, updates);
    if (!updated) {
      return NextResponse.json({ error: "Failed to update user" }, { status: 404 });
    }
    return NextResponse.json({ user: sanitizeUser(updated), message: "Profile updated" });
  } catch (err) {
    return handleApiError(err);
  }
}
