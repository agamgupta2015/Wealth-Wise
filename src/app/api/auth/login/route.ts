import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  attachSessionCookie,
  createSessionToken,
  sanitizeUser,
  verifyPassword,
} from "@/lib/auth";
import { loginSchema } from "@/lib/validations";
import { handleApiError } from "@/lib/api-utils";
import { DEMO_USER_EMAIL, ensureDemoUserExists } from "@/lib/seed-data";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // 1-click Hackathon Demo Account sign-in support
    if (body?.demo === true) {
      const demoUser = await ensureDemoUserExists();
      const token = await createSessionToken({
        userId: demoUser._id,
        email: demoUser.email,
        name: demoUser.name,
      });
      const res = NextResponse.json({
        user: sanitizeUser(demoUser),
        message: "Signed in to WealthWise Demo Account",
      });
      return attachSessionCookie(res, token);
    }

    const parsed = loginSchema.parse(body);

    if (parsed.email === DEMO_USER_EMAIL) {
      await ensureDemoUserExists();
    }

    const user = await db.findUserByEmail(parsed.email);
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(parsed.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const token = await createSessionToken({
      userId: user._id,
      email: user.email,
      name: user.name,
    });

    const res = NextResponse.json({
      user: sanitizeUser(user),
      message: "Signed in successfully",
    });
    return attachSessionCookie(res, token);
  } catch (err) {
    return handleApiError(err);
  }
}
