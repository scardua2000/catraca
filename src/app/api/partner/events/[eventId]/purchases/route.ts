import { NextRequest, NextResponse } from "next/server";
import { normalizeEmail, validEmail } from "../../../../../../lib/auth";
import { partnerAuthorized, unauthorized } from "../../../../../../lib/partner";
import { purchaseTicket, validCard } from "../../../../../../lib/tickets";

export const dynamic = "force-dynamic";

const invalidRequest = () => NextResponse.json({ error: "invalid_request" }, { status: 422 });

export async function POST(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  if (!partnerAuthorized(request)) return unauthorized();
  let body: unknown;
  try { body = await request.json(); } catch { return invalidRequest(); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return invalidRequest();
  const { buyerEmail, cardNumber } = body as Record<string, unknown>;
  if (typeof buyerEmail !== "string" || typeof cardNumber !== "string") return invalidRequest();
  const email = normalizeEmail(buyerEmail);
  if (!validEmail(email) || !validCard(cardNumber)) return invalidRequest();
  const { eventId } = await params;
  const result = await purchaseTicket({ eventId, participantId: null, buyerEmail: email, cardNumber });
  if (!result.ok) {
    if (result.reason === "sold_out") return NextResponse.json({ error: "sold_out" }, { status: 409 });
    if (result.reason === "not_available") return NextResponse.json({ error: "event_not_available" }, { status: 404 });
    return invalidRequest();
  }
  return NextResponse.json({ ticketId: result.ticketId, code: result.code, status: "pending" }, { status: 202 });
}
