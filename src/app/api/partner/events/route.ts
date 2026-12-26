import { NextRequest, NextResponse } from "next/server";
import { listPublishedEvents } from "../../../../lib/events";
import { partnerAuthorized, unauthorized } from "../../../../lib/partner";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!partnerAuthorized(request)) return unauthorized();
  const events = await listPublishedEvents();
  return NextResponse.json(events.map((event) => ({ id: event.id, name: event.name, startsAt: event.startsAt.toISOString(), priceCents: event.priceCents, availableSeats: event.availableSeats })));
}
