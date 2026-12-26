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

export function redirectTo(_request: NextRequest, path: string) {
  if (!path.startsWith("/") || path.startsWith("//")) throw new Error("Caminho de redirecionamento inválido");
  return new NextResponse(null, { status: 303, headers: { Location: path } });
}

export function isSecure(request: NextRequest) {
  return request.nextUrl.protocol === "https:";
}
