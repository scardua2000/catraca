import { NextRequest, NextResponse } from "next/server";
import { authenticate, normalizeEmail, startSession, validEmail } from "../../../../lib/auth";
import { isSecure, redirectTo, sameOrigin } from "../../../../lib/http";

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return new NextResponse("Origem inválida", { status: 403 });
  let data: FormData;
  try { data = await request.formData(); } catch { return redirectTo(request, "/entrar?erro=invalido"); }
  const email = normalizeEmail(String(data.get("email") ?? ""));
  const password = String(data.get("password") ?? "");
  if (!validEmail(email) || password.length > 256 || !password) return redirectTo(request, "/entrar?erro=invalido");
  const account = await authenticate(email, password);
  if (!account) return redirectTo(request, "/entrar?erro=invalido");
  await startSession(account, isSecure(request));
  return redirectTo(request, account.role === "organizer" ? "/organizador" : "/conta");
}
