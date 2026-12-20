import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/financial-health",
  "/transactions",
  "/simulator",
  "/goals",
  "/assistant",
  "/autopilot",
  "/trust",
  "/learning",
  "/profile",
  "/settings",
];

const AUTH_ROUTES = ["/login", "/register"];

function getSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET?.trim() || "wealthwise-hackathon-dev-secret-change-in-production-2026";
  return new TextEncoder().encode(secret);
}

async function isValidSession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    await jwtVerify(token, getSecret());
    return true;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("ww_session")?.value;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  const isAuthPage = AUTH_ROUTES.some((route) => pathname === route);

  if (isProtected) {
    const valid = await isValidSession(token);
    if (!valid) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  if (isAuthPage && token) {
    const valid = await isValidSession(token);
    if (valid) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/financial-health/:path*",
    "/transactions/:path*",
    "/simulator/:path*",
    "/goals/:path*",
    "/assistant/:path*",
    "/autopilot/:path*",
    "/learning/:path*",
    "/profile/:path*",
    "/settings/:path*",
    "/login",
    "/register",
  ],
};
