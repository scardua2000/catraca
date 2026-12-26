import { NextRequest, NextResponse } from "next/server";
import { publishOwnedEvent } from "../../../../../../lib/events";
import { redirectTo } from "../../../../../../lib/http";
import { organizerForPost } from "../../../../../../lib/organizer";

export async function POST(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const auth = await organizerForPost(request);
  if ("response" in auth) return auth.response;
  const { eventId } = await params;
  const result = await publishOwnedEvent(auth.account.id, eventId);
  if (result === "not_found") return new NextResponse("Não encontrado", { status: 404 });
  if (result !== "ok") return redirectTo(request, `/organizador/eventos/${eventId}?erro=${result}`);
  return redirectTo(request, `/organizador/eventos/${eventId}?publicado=1`);
}
