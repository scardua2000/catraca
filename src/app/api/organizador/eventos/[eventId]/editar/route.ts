import { NextRequest, NextResponse } from "next/server";
import { getOwnedEvent, parseEventForm, updateOwnedEvent } from "../../../../../../lib/events";
import { redirectTo } from "../../../../../../lib/http";
import { organizerForPost } from "../../../../../../lib/organizer";

export async function POST(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const auth = await organizerForPost(request);
  if ("response" in auth) return auth.response;
  const { eventId } = await params;
  if (!(await getOwnedEvent(auth.account.id, eventId))) return new NextResponse("Não encontrado", { status: 404 });
  let data: FormData;
  try { data = await request.formData(); } catch { return redirectTo(request, `/organizador/eventos/${eventId}?erro=invalido`); }
  const parsed = parseEventForm(data);
  if (!parsed.ok) return redirectTo(request, `/organizador/eventos/${eventId}?erro=${parsed.errors.join(",")}`);
  const result = await updateOwnedEvent(auth.account.id, eventId, parsed.value);
  if (result === "not_found") return new NextResponse("Não encontrado", { status: 404 });
  if (result !== "ok") return redirectTo(request, `/organizador/eventos/${eventId}?erro=${result}`);
  return redirectTo(request, `/organizador/eventos/${eventId}?salvo=1`);
}
