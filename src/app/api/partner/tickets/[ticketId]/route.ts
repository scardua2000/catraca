import { NextRequest, NextResponse } from "next/server";
import { isUuid } from "../../../../../lib/events";
import { partnerAuthorized, unauthorized } from "../../../../../lib/partner";
import { db } from "../../../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ ticketId: string }> }) {
  if (!partnerAuthorized(request)) return unauthorized();
  const { ticketId } = await params;
  const result = isUuid(ticketId) ? await db.query("SELECT id, code, event_id, status, checked_in FROM tickets WHERE id = $1", [ticketId]) : { rows: [] };
  const row = result.rows[0];
  if (!row) return NextResponse.json({ error: "ticket_not_found" }, { status: 404 });
  return NextResponse.json({ ticketId: row.id, code: row.code, eventId: row.event_id, status: row.status, checkedIn: row.checked_in });
}
