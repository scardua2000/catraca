import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import pg from 'pg';

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

try {
  await test('seed cria contas esperadas e armazena hashes verificáveis', async () => {
    const result = await client.query("SELECT email, role, password_hash FROM accounts WHERE email IN ('organizador.a@catraca.local', 'organizador.b@catraca.local', 'participante@catraca.local') ORDER BY email");
    assert.equal(result.rowCount, 3);
    assert.deepEqual(result.rows.map((row) => row.role), ['organizer', 'organizer', 'participant']);
    for (const account of result.rows) {
      const [algorithm, salt, hash] = account.password_hash.split(':');
      assert.equal(algorithm, 'scrypt');
      const actual = scryptSync('CatracaLocal123!', salt, 64);
      assert.ok(timingSafeEqual(actual, Buffer.from(hash, 'hex')));
    }
  });

  await test('seed reexecutável não duplica nem substitui as contas', async () => {
    const before = await client.query('SELECT id, email, password_hash FROM accounts ORDER BY email');
    execFileSync(process.execPath, ['scripts/seed.mjs'], { stdio: 'pipe' });
    execFileSync(process.execPath, ['scripts/seed.mjs'], { stdio: 'pipe' });
    const after = await client.query('SELECT id, email, password_hash FROM accounts ORDER BY email');
    assert.deepEqual(after.rows, before.rows);
  });

  await test('schema aceita cinco estados de ingresso, check-in independente e job persistente', async () => {
    await client.query('BEGIN');
    try {
      const owner = await client.query("SELECT id FROM accounts WHERE role = 'organizer' LIMIT 1");
      const eventId = randomUUID();
      await client.query("INSERT INTO events (id, owner_id, name, starts_at, location, capacity, price_cents) VALUES ($1, $2, 'Evento de teste', now() + interval '1 day', 'Local', 10, 1000)", [eventId, owner.rows[0].id]);
      for (const status of ['pending', 'confirmed', 'declined', 'cancelled', 'refunded']) {
        const ticketId = randomUUID();
        const ticket = await client.query('INSERT INTO tickets (id, event_id, buyer_email, code, price_cents, status, checked_in) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING status, checked_in', [ticketId, eventId, 'teste@example.com', randomUUID(), 1000, status, status === 'confirmed']);
        assert.equal(ticket.rows[0].status, status);
        assert.equal(ticket.rows[0].checked_in, status === 'confirmed');
        if (status === 'pending') {
          await client.query("INSERT INTO gateway_jobs (id, ticket_id, outcome, due_at) VALUES ($1, $2, 'approved', now())", [randomUUID(), ticketId]);
          const job = await client.query('SELECT outcome, completed_at FROM gateway_jobs WHERE ticket_id = $1', [ticketId]);
          assert.deepEqual(job.rows[0], { outcome: 'approved', completed_at: null });
        }
      }
    } finally {
      await client.query('ROLLBACK');
    }
  });

  await test('modo padrão não requer chave de pagamento', () => {
    assert.equal(process.env.GATEWAY_MODE, 'simulated');
    assert.ok(process.env.PARTNER_API_KEY);
    assert.equal(process.env.PAYMENT_API_KEY, undefined);
  });
} finally {
  await client.end();
}
