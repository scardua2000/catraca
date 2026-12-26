import { db } from "./db";
import { isUuid } from "./events";

export type CheckinOutcome = "invalido" | "cancelado" | "nao_confirmado" | "utilizado" | "liberada";
export type CheckinResult = CheckinOutcome | "not_found";
export type Panel = { confirmed: number; pending: number; checkedIn: number; availableSeats: number; revenueCents: number; refunded: number };

export const checkinMessages: Record<CheckinOutcome, string> = {
  invalido: "Ingresso inválido para este evento",
  cancelado: "Evento cancelado",
  nao_confirmado: "Ingresso não confirmado",
  utilizado: "Ingresso já utilizado",
  liberada: "Entrada liberada",
};

export function normalizeTicketCode(raw: string) {
  return raw.trim().toUpperCase();
}

export async function checkInTicket(ownerId: string, eventId: string, rawCode: string): Promise<CheckinResult> {
  if (!isUuid(eventId)) return "not_found";
  const code = normalizeTicketCode(rawCode);
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const event = await client.query("SELECT status FROM events WHERE id = $1 AND owner_id = $2 FOR UPDATE", [eventId, ownerId]);
    if (!event.rows[0]) {
      await client.query("ROLLBACK");
      return "not_found";
    }
    const ticket = code && code.length <= 64 ? await client.query("SELECT id, status, checked_in FROM tickets WHERE code = $1 AND event_id = $2 FOR UPDATE", [code, eventId]) : { rows: [] };
    let outcome: CheckinOutcome;
    if (!ticket.rows[0]) outcome = "invalido";
    else if (event.rows[0].status === "cancelled") outcome = "cancelado";
    else if (ticket.rows[0].status !== "confirmed") outcome = "nao_confirmado";
    else if (ticket.rows[0].checked_in) outcome = "utilizado";
    else {
      const updated = await client.query("UPDATE tickets SET checked_in = true WHERE id = $1 AND status = 'confirmed' AND checked_in = false", [ticket.rows[0].id]);
      outcome = updated.rowCount === 1 ? "liberada" : "utilizado";
    }
    await client.query("COMMIT");
    return outcome;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export async function eventPanel(ownerId: string, eventId: string): Promise<Panel | null> {
  if (!isUuid(eventId)) return null;
  const result = await db.query(
    `SELECT e.status, e.capacity,
      count(t.*) FILTER (WHERE t.status = 'confirmed')::int AS confirmed,
      count(t.*) FILTER (WHERE t.status = 'pending')::int AS pending,
      count(t.*) FILTER (WHERE t.status = 'confirmed' AND t.checked_in)::int AS checked_in,
      coalesce(sum(t.price_cents) FILTER (WHERE t.status = 'confirmed'), 0)::bigint AS revenue,
      count(t.*) FILTER (WHERE t.status = 'refunded')::int AS refunded
    FROM events e LEFT JOIN tickets t ON t.event_id = e.id
    WHERE e.id = $1 AND e.owner_id = $2 GROUP BY e.id`,
    [eventId, ownerId],
  );
  const row = result.rows[0];
  if (!row) return null;
  const occupied = row.confirmed + row.pending;
  return { confirmed: row.confirmed, pending: row.pending, checkedIn: row.checked_in, availableSeats: row.status === "cancelled" ? 0 : Math.max(row.capacity - occupied, 0), revenueCents: Number(row.revenue), refunded: row.refunded };
}
