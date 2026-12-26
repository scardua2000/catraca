import { randomBytes, randomUUID, scryptSync } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import pg from 'pg';

const { Client } = pg;
const client = new Client({ connectionString: process.env.DATABASE_URL });
const seedAccounts = [
  { name: 'Organizador A', email: 'organizador.a@catraca.local', role: 'organizer', password: 'CatracaLocal123!' },
  { name: 'Organizador B', email: 'organizador.b@catraca.local', role: 'organizer', password: 'CatracaLocal123!' },
  { name: 'Participante', email: 'participante@catraca.local', role: 'participant', password: 'CatracaLocal123!' },
];

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

try {
  await client.connect();
  await client.query('BEGIN');
  await client.query("SELECT pg_advisory_xact_lock(hashtext('catraca-schema-seed'))");
  await client.query(await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  for (const account of seedAccounts) {
    await client.query(
      'INSERT INTO accounts (id, name, email, password_hash, role) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (email) DO NOTHING',
      [randomUUID(), account.name, account.email, hashPassword(account.password), account.role],
    );
  }
  await client.query('COMMIT');
  console.log('Schema inicial e seed aplicados.');
} catch (error) {
  await client.query('ROLLBACK').catch(() => {});
  console.error('Falha ao aplicar schema e seed:', error.message);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
