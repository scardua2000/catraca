import { NextRequest, NextResponse } from "next/server";
import { createParticipant, normalizeEmail, validEmail } from "../../../../lib/auth";
import { redirectTo, sameOrigin } from "../../../../lib/http";

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return new NextResponse("Origem inválida", { status: 403 });
  let data: FormData;
  try { data = await request.formData(); } catch { return redirectTo(request, "/cadastro?erro=invalido"); }
  const name = String(data.get("name") ?? "").trim();
  const email = normalizeEmail(String(data.get("email") ?? ""));
  const password = String(data.get("password") ?? "");
  if (!name || name.length > 120 || !validEmail(email) || password.length < 8 || password.length > 256) return redirectTo(request, "/cadastro?erro=invalido");
  try {
    await createParticipant(name, email, password);
  } catch (error) {
    if ((error as { code?: string }).code === "23505") return redirectTo(request, "/cadastro?erro=duplicado");
    throw error;
  }
  return redirectTo(request, "/entrar?cadastro=sucesso");
}
