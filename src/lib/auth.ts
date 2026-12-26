import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { db } from "./db";

const scrypt = promisify(scryptCallback);
const cookieName = "catraca_session";
const sessionSeconds = 60 * 60 * 24 * 7;
export type Identity = { id: string; name: string; email: string; role: "organizer" | "participant" };

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function validEmail(email: string) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function passwordHash(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt:${salt}:${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [algorithm, salt, hash] = stored.split(":");
  if (algorithm !== "scrypt" || !/^[a-f0-9]{32}$/.test(salt ?? "") || !/^[a-f0-9]{128}$/.test(hash ?? "")) return false;
  const actual = (await scrypt(password, salt, 64)) as Buffer;
  return timingSafeEqual(actual, Buffer.from(hash, "hex"));
}

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createParticipant(name: string, email: string, password: string) {
  const hash = await passwordHash(password);
  await db.query("INSERT INTO accounts (id, name, email, password_hash, role) VALUES ($1, $2, $3, $4, 'participant')", [randomUUID(), name, email, hash]);
}

export async function authenticate(email: string, password: string): Promise<Identity | null> {
  const result = await db.query("SELECT id, name, email, role, password_hash FROM accounts WHERE email = $1", [email]);
  const account = result.rows[0];
  if (!account || !(await verifyPassword(password, account.password_hash))) return null;
  return { id: account.id, name: account.name, email: account.email, role: account.role };
}

export async function startSession(account: Identity, secure: boolean) {
  const token = randomBytes(32).toString("hex");
  await db.query("INSERT INTO sessions (token_hash, account_id, expires_at) VALUES ($1, $2, now() + interval '7 days')", [tokenHash(token), account.id]);
  (await cookies()).set(cookieName, token, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: sessionSeconds });
}

export async function currentIdentity(): Promise<Identity | null> {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const result = await db.query("SELECT a.id, a.name, a.email, a.role FROM sessions s JOIN accounts a ON a.id = s.account_id WHERE s.token_hash = $1 AND s.expires_at > now()", [tokenHash(token)]);
  return result.rows[0] ?? null;
}

export async function endSession(secure: boolean) {
  const store = await cookies();
  const token = store.get(cookieName)?.value;
  if (token && /^[a-f0-9]{64}$/.test(token)) await db.query("DELETE FROM sessions WHERE token_hash = $1", [tokenHash(token)]);
  store.set(cookieName, "", { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 0 });
}

export async function ownedEvent(identity: Identity, eventId: string) {
  if (identity.role !== "organizer" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(eventId)) return null;
  const result = await db.query("SELECT id FROM events WHERE id = $1 AND owner_id = $2", [eventId, identity.id]);
  return result.rows[0] ?? null;
}
