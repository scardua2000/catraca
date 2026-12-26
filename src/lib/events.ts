import { randomUUID } from "node:crypto";
import { db } from "./db";

export type EventStatus = "draft" | "published" | "cancelled";
export type EventInput = { name: string; startsAt: Date; location: string; capacity: number; priceCents: number };
export type OwnedEvent = { id: string; name: string; startsAt: Date; location: string; capacity: number; priceCents: number; status: EventStatus; occupied: number };
export type PublicEvent = { id: string; name: string; startsAt: Date; location: string; priceCents: number; availableSeats: number };

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const startsAtPattern = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(Z|[+-]\d{2}:\d{2})?$/;
const pricePattern = /^(\d{1,7})(?:[.,](\d{1,2}))?$/;
const capacityPattern = /^\d{1,7}$/;

export const errorMessages: Record<string, string> = {
  nome: "Informe o nome do evento (até 120 caracteres).",
  local: "Informe o local do evento (até 200 caracteres).",
  data: "Informe uma data de início futura, no formato válido.",
  lotacao: "A lotação deve ser um número inteiro maior ou igual a 1.",
  preco: "O preço deve ser maior que zero, em reais (ex.: 100,00).",
  invalido: "Requisição inválida.",
  estado: "Esta operação não é permitida no estado atual do evento.",
  ocupadas: "A lotação não pode ficar abaixo das vagas já ocupadas.",
};

export function isUuid(value: string) {
  return uuidPattern.test(value);
}

export function parseStartsAt(raw: string, now: Date): Date | null {
  const match = startsAtPattern.exec(raw.trim());
  if (!match) return null;
  const [, year, month, day, hour, minute, second = "0", zone] = match;
  const parts = [year, month, day, hour, minute, second].map(Number);
  const check = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], parts[3], parts[4], parts[5]));
  if (check.getUTCFullYear() !== parts[0] || check.getUTCMonth() !== parts[1] - 1 || check.getUTCDate() !== parts[2] || check.getUTCHours() !== parts[3] || check.getUTCMinutes() !== parts[4] || check.getUTCSeconds() !== parts[5]) return null;
  if (zone && zone !== "Z") {
    const offsetHours = Number(zone.slice(1, 3));
    const offsetMinutes = Number(zone.slice(4, 6));
    if (offsetHours > 23 || offsetMinutes > 59) return null;
  }
  const instant = new Date(zone ? raw.trim() : `${raw.trim()}Z`);
  if (Number.isNaN(instant.getTime()) || instant.getTime() <= now.getTime()) return null;
  return instant;
}

export function parsePriceCents(raw: string): number | null {
  const match = pricePattern.exec(raw.trim());
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return cents > 0 ? cents : null;
}

export function parseCapacity(raw: string): number | null {
  const trimmed = raw.trim();
  if (!capacityPattern.test(trimmed)) return null;
  const capacity = Number(trimmed);
  return capacity >= 1 ? capacity : null;
}

export function parseEventForm(data: FormData, now = new Date()): { ok: true; value: EventInput } | { ok: false; errors: string[] } {
  const name = String(data.get("name") ?? "").trim();
  const location = String(data.get("location") ?? "").trim();
  const startsAt = parseStartsAt(String(data.get("startsAt") ?? ""), now);
  const capacity = parseCapacity(String(data.get("capacity") ?? ""));
  const priceCents = parsePriceCents(String(data.get("price") ?? ""));
  const errors: string[] = [];
  if (!name || name.length > 120) errors.push("nome");
  if (!startsAt) errors.push("data");
  if (!location || location.length > 200) errors.push("local");
  if (capacity === null) errors.push("lotacao");
  if (priceCents === null) errors.push("preco");
  if (errors.length || !startsAt || capacity === null || priceCents === null) return { ok: false, errors };
  return { ok: true, value: { name, startsAt, location, capacity, priceCents } };
}

export async function createEvent(ownerId: string, input: EventInput) {
  const id = randomUUID();
  await db.query("INSERT INTO events (id, owner_id, name, starts_at, location, capacity, price_cents, status) VALUES ($1, $2, $3, $4, $5, $6, $7, 'draft')", [id, ownerId, input.name, input.startsAt, input.location, input.capacity, input.priceCents]);
  return id;
}

const ownedSelect = `SELECT e.id, e.name, e.starts_at, e.location, e.capacity, e.price_cents, e.status,
  (SELECT count(*)::int FROM tickets t WHERE t.event_id = e.id AND t.status IN ('pending', 'confirmed')) AS occupied
  FROM events e`;

function toOwned(row: Record<string, unknown>): OwnedEvent {
  return { id: row.id as string, name: row.name as string, startsAt: row.starts_at as Date, location: row.location as string, capacity: row.capacity as number, priceCents: row.price_cents as number, status: row.status as EventStatus, occupied: row.occupied as number };
}

export async function listOwnedEvents(ownerId: string): Promise<OwnedEvent[]> {
  const result = await db.query(`${ownedSelect} WHERE e.owner_id = $1 ORDER BY e.starts_at, e.id`, [ownerId]);
  return result.rows.map(toOwned);
}

export async function getOwnedEvent(ownerId: string, eventId: string): Promise<OwnedEvent | null> {
  if (!isUuid(eventId)) return null;
  const result = await db.query(`${ownedSelect} WHERE e.id = $1 AND e.owner_id = $2`, [eventId, ownerId]);
  return result.rows[0] ? toOwned(result.rows[0]) : null;
}

export async function listPublishedEvents(): Promise<PublicEvent[]> {
  const result = await db.query(`SELECT e.id, e.name, e.starts_at, e.location, e.price_cents,
    e.capacity - (SELECT count(*)::int FROM tickets t WHERE t.event_id = e.id AND t.status IN ('pending', 'confirmed')) AS available_seats
    FROM events e WHERE e.status = 'published' ORDER BY e.starts_at, e.id`);
  return result.rows.map((row) => ({ id: row.id, name: row.name, startsAt: row.starts_at, location: row.location, priceCents: row.price_cents, availableSeats: Math.max(row.available_seats, 0) }));
}

export type MutationResult = "ok" | "not_found" | "estado" | "ocupadas";

async function withLockedEvent(ownerId: string, eventId: string, work: (client: import("pg").PoolClient, status: EventStatus, startsAt: Date) => Promise<MutationResult>): Promise<MutationResult> {
  if (!isUuid(eventId)) return "not_found";
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const locked = await client.query("SELECT status, starts_at FROM events WHERE id = $1 AND owner_id = $2 FOR UPDATE", [eventId, ownerId]);
    if (!locked.rows[0]) {
      await client.query("ROLLBACK");
      return "not_found";
    }
    const outcome = await work(client, locked.rows[0].status, locked.rows[0].starts_at);
    await client.query(outcome === "ok" ? "COMMIT" : "ROLLBACK");
    return outcome;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export function updateOwnedEvent(ownerId: string, eventId: string, input: EventInput) {
  return withLockedEvent(ownerId, eventId, async (client, status) => {
    if (status === "cancelled") return "estado";
    const occupied = await client.query("SELECT count(*)::int AS total FROM tickets WHERE event_id = $1 AND status IN ('pending', 'confirmed')", [eventId]);
    if (input.capacity < occupied.rows[0].total) return "ocupadas";
    await client.query("UPDATE events SET name = $2, starts_at = $3, location = $4, capacity = $5, price_cents = $6 WHERE id = $1", [eventId, input.name, input.startsAt, input.location, input.capacity, input.priceCents]);
    return "ok";
  });
}

export function publishOwnedEvent(ownerId: string, eventId: string, now = new Date()) {
  return withLockedEvent(ownerId, eventId, async (client, status, startsAt) => {
    if (status !== "draft" || startsAt.getTime() <= now.getTime()) return "estado";
    await client.query("UPDATE events SET status = 'published' WHERE id = $1", [eventId]);
    return "ok";
  });
}

export function cancelOwnedEvent(ownerId: string, eventId: string) {
  return withLockedEvent(ownerId, eventId, async (client, status) => {
    if (status !== "published") return "estado";
    await client.query("UPDATE events SET status = 'cancelled' WHERE id = $1", [eventId]);
    await client.query("UPDATE tickets SET status = 'refunded' WHERE event_id = $1 AND status = 'confirmed'", [eventId]);
    await client.query("UPDATE tickets SET status = 'cancelled' WHERE event_id = $1 AND status = 'pending'", [eventId]);
    await client.query("UPDATE gateway_jobs SET completed_at = clock_timestamp() WHERE completed_at IS NULL AND ticket_id IN (SELECT id FROM tickets WHERE event_id = $1)", [eventId]);
    return "ok";
  });
}

export function formatCents(cents: number) {
  const reais = String(Math.floor(cents / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `R$ ${reais},${String(cents % 100).padStart(2, "0")}`;
}

export function formatUtc(date: Date) {
  return `${date.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

export const statusLabels: Record<EventStatus, string> = { draft: "Rascunho", published: "Publicado", cancelled: "Cancelado" };
