import { NextRequest, NextResponse } from "next/server";

export function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    return parsed.protocol === request.nextUrl.protocol && parsed.host === request.headers.get("host");
  } catch {
    return false;
  }
}

export function redirectTo(request: NextRequest, path: string) {
  return NextResponse.redirect(new URL(path, request.url), 303);
}

export function isSecure(request: NextRequest) {
  return request.nextUrl.protocol === "https:";
}
