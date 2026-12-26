import { NextRequest, NextResponse } from "next/server";
import { endSession } from "../../../../lib/auth";
import { isSecure, redirectTo, sameOrigin } from "../../../../lib/http";

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return new NextResponse("Origem inválida", { status: 403 });
  await endSession(isSecure(request));
  return redirectTo(request, "/entrar?saiu=1");
}
