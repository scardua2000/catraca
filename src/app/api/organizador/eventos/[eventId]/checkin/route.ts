import { NextRequest, NextResponse } from "next/server";
import { checkInTicket } from "../../../../../../lib/checkin";
import { redirectTo } from "../../../../../../lib/http";
import { organizerForPost } from "../../../../../../lib/organizer";

export async function POST(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const auth = await organizerForPost(request);
  if ("response" in auth) return auth.response;
  const { eventId } = await params;
  let code = "";
  try { code = String((await request.formData()).get("code") ?? ""); } catch {}
  const result = await checkInTicket(auth.account.id, eventId, code);
  if (result === "not_found") return new NextResponse("Não encontrado", { status: 404 });
  return redirectTo(request, `/organizador/eventos/${eventId}?checkin=${result}`);
}
