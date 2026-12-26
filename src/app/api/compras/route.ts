import { NextRequest, NextResponse } from "next/server";
import { currentIdentity } from "../../../lib/auth";
import { redirectTo, sameOrigin } from "../../../lib/http";
import { purchaseTicket } from "../../../lib/tickets";

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return new NextResponse("Origem inválida", { status: 403 });
  const account = await currentIdentity();
  if (!account) return redirectTo(request, "/entrar");
  if (account.role !== "participant") return new NextResponse("Apenas participantes compram ingressos", { status: 403 });
  let data: FormData;
  try { data = await request.formData(); } catch { return redirectTo(request, "/?erro=cartao"); }
  const result = await purchaseTicket({ eventId: String(data.get("eventId") ?? ""), participantId: account.id, buyerEmail: account.email, cardNumber: String(data.get("cardNumber") ?? "") });
  if (result.ok) return redirectTo(request, "/conta/ingressos?comprado=1");
  const code = { invalid_card: "cartao", not_available: "indisponivel", sold_out: "esgotado" }[result.reason];
  return redirectTo(request, `/?erro=${code}`);
}
