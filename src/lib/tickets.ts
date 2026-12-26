import { randomBytes, randomUUID } from "node:crypto";
import { db } from "./db";
import { isUuid } from "./events";

export type TicketStatus = "pending" | "confirmed" | "declined" | "cancelled" | "refunded";
export type PurchaseInput = { eventId: string; participantId: string | null; buyerEmail: string; cardNumber: string };
export type PurchaseResult = { ok: true; ticketId: string; code: string } | { ok: false; reason: "invalid_card" | "not_available" | "sold_out" };
export type OwnTicket = { id: string; code: string; status: TicketStatus; eventName: string; eventStartsAt: Date };

const cardPattern = /^\d{16}$/;
const codeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const ticketStatusLabels: Record<TicketStatus, string> = { pending: "Pendente", confirmed: "Confirmado", declined: "Recusado", cancelled: "Cancelado", refunded: "Estornado" };

export function validCard(card: string) {
  return cardPattern.test(card);
}

function configuredDelay(name: string, fallback: number) {
  const value = Number(process.env[name]);
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

export function gatewayPlan(card: string): { outcome: "approved" | "declined"; delayMs: number } {
  const fast = configuredDelay("GATEWAY_FAST_MS", 2500);
  const slow = configuredDelay("GATEWAY_SLOW_MS", 32000);
  switch (card.slice(-4)) {
    case "0001": return { outcome: "approved", delayMs: fast };
    case "0003": return { outcome: "approved", delayMs: slow };
    case "0004": return { outcome: "declined", delayMs: slow };
    default: return { outcome: "declined", delayMs: fast };
  }
}

function newCode() {
  return Array.from(randomBytes(8), (byte) => codeAlphabet[byte % codeAlphabet.length]).join("");
}

export async function purchaseTicket(input: PurchaseInput): Promise<PurchaseResult> {
  if (!validCard(input.cardNumber)) return { ok: false, reason: "invalid_card" };
  if (!isUuid(input.eventId)) return { ok: false, reason: "not_available" };
  const plan = gatewayPlan(input.cardNumber);
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const locked = await client.query("SELECT status, capacity, price_cents FROM events WHERE id = $1 FOR UPDATE", [input.eventId]);
    const event = locked.rows[0];
    if (!event || event.status !== "published") {
      await client.query("ROLLBACK");
      return { ok: false, reason: "not_available" };
    }
    const occupied = await client.query("SELECT count(*)::int AS total FROM tickets WHERE event_id = $1 AND status IN ('pending', 'confirmed')", [input.eventId]);
    if (occupied.rows[0].total >= event.capacity) {
      await client.query("ROLLBACK");
      return { ok: false, reason: "sold_out" };
    }
    const ticketId = randomUUID();
    let code = "";
    for (let attempt = 0; attempt < 8 && !code; attempt++) {
      const candidate = newCode();
      const inserted = await client.query("INSERT INTO tickets (id, event_id, participant_id, buyer_email, code, price_cents, status) VALUES ($1, $2, $3, $4, $5, $6, 'pending') ON CONFLICT (code) DO NOTHING RETURNING code", [ticketId, input.eventId, input.participantId, input.buyerEmail, candidate, event.price_cents]);
      if (inserted.rowCount) code = candidate;
    }
    if (!code) throw new Error("Não foi possível gerar código único de ingresso");
    await client.query("INSERT INTO gateway_jobs (id, ticket_id, outcome, due_at) VALUES ($1, $2, $3, clock_timestamp() + make_interval(secs => $4::float8))", [randomUUID(), ticketId, plan.outcome, plan.delayMs / 1000]);
    await client.query("COMMIT");
    return { ok: true, ticketId, code };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export async function listParticipantTickets(participantId: string): Promise<OwnTicket[]> {
  const result = await db.query("SELECT t.id, t.code, t.status, e.name AS event_name, e.starts_at FROM tickets t JOIN events e ON e.id = t.event_id WHERE t.participant_id = $1 ORDER BY t.created_at DESC, t.id", [participantId]);
  return result.rows.map((row) => ({ id: row.id, code: row.code, status: row.status, eventName: row.event_name, eventStartsAt: row.starts_at }));
}
