import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import pg from 'pg';

const base = 'http://127.0.0.1:3141';
const key = process.env.PARTNER_API_KEY;
const fast = { GATEWAY_FAST_MS: '300', GATEWAY_SLOW_MS: '1500', WORKER_POLL_MS: '50' };
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3141'], { stdio: 'ignore', env: { ...process.env, ...fast } });
const worker = spawn(process.execPath, ['scripts/worker.mjs'], { stdio: 'ignore', env: { ...process.env, ...fast } });
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
const tag = `F04-${randomUUID().slice(0, 8)}`;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let counter = 0;

const api = (path, { method = 'GET', body, headers = {}, raw } = {}) => fetch(`${base}${path}`, { method, headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...headers }, body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined) });
const authed = (path, options = {}) => api(path, { ...options, headers: { 'x-api-key': key, ...(options.headers ?? {}) } });
const purchase = (eventId, body, options = {}) => authed(`/api/partner/events/${eventId}/purchases`, { method: 'POST', body, ...options });
async function newEvent(name, { capacity = 5, priceCents = 10000, status = 'published' } = {}) {
  const owner = await client.query("SELECT id FROM accounts WHERE email = 'organizador.a@catraca.local'");
  const id = randomUUID();
  await client.query("INSERT INTO events (id, owner_id, name, starts_at, location, capacity, price_cents, status) VALUES ($1, $2, $3, now() + interval '3 days', 'Sala F04', $4, $5, $6)", [id, owner.rows[0].id, `${tag} ${name} ${++counter}`, capacity, priceCents, status]);
  return id;
}
const occupied = async (eventId) => Number((await client.query("SELECT count(*) FROM tickets WHERE event_id = $1 AND status IN ('pending','confirmed')", [eventId])).rows[0].count);
const valid = (suffix = 'a') => ({ buyerEmail: `t-${suffix}@example.com`, cardNumber: '4000000000000001' });

try {
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt++) {
    try { if ((await api('/')).ok) { ready = true; break; } } catch {}
    await sleep(250);
  }
  assert.ok(ready, 'servidor Next não iniciou');
  assert.ok(key, 'PARTNER_API_KEY deve estar definido nos gates');
  await client.connect();

  await test('F04-T01: as três rotas exigem chave; ausente ou inválida retorna 401 unauthorized mesmo com corpo inválido', async () => {
    const eventId = await newEvent('auth');
    const calls = [['/api/partner/events', {}], [`/api/partner/events/${eventId}/purchases`, { method: 'POST', raw: 'lixo' }], [`/api/partner/tickets/${randomUUID()}`, {}]];
    for (const [path, options] of calls) {
      for (const headers of [{}, { 'x-api-key': 'chave-errada' }, { 'x-api-key': '' }, { 'x-api-key': `${key}x` }]) {
        const response = await api(path, { ...options, headers });
        assert.equal(response.status, 401, `${path} ${JSON.stringify(headers)}`);
        assert.deepEqual(await response.json(), { error: 'unauthorized' });
      }
    }
    assert.equal(await occupied(eventId), 0);
  });

  await test('F04-T02: lista só publicados não cancelados, com campos e vagas corretos', async () => {
    const draft = await newEvent('rascunho', { status: 'draft' });
    const cancelled = await newEvent('cancelado', { status: 'cancelled' });
    const published = await newEvent('publicado', { capacity: 4, priceCents: 12345 });
    const response = await authed('/api/partner/events');
    assert.equal(response.status, 200);
    const list = await response.json();
    assert.ok(Array.isArray(list));
    const ids = list.map((item) => item.id);
    assert.ok(ids.includes(published));
    assert.ok(!ids.includes(draft));
    assert.ok(!ids.includes(cancelled));
    const item = list.find((entry) => entry.id === published);
    assert.deepEqual(Object.keys(item).sort(), ['availableSeats', 'id', 'name', 'priceCents', 'startsAt']);
    assert.equal(item.priceCents, 12345);
    assert.equal(item.availableSeats, 4);
    assert.match(item.startsAt, /^\d{4}-\d{2}-\d{2}T.*Z$/);
    await purchase(published, valid('t02'));
    assert.equal((await (await authed('/api/partner/events')).json()).find((entry) => entry.id === published).availableSeats, 3);
    await client.query("UPDATE events SET status = 'cancelled' WHERE id = $1", [published]);
    assert.ok(!(await (await authed('/api/partner/events')).json()).some((entry) => entry.id === published));
  });

  await test('F04-T03: erros 422, 404 e 409 na ordem do contrato e 202 sem vínculo a participante', async () => {
    const eventId = await newEvent('compra', { capacity: 1 });
    const missing = randomUUID();
    const invalid = [
      { raw: '{' }, { raw: 'null' }, { raw: '[]' }, { body: {} }, { body: { buyerEmail: 'a@example.com' } }, { body: { cardNumber: '4000000000000001' } },
      { body: { buyerEmail: 'sem-arroba', cardNumber: '4000000000000001' } }, { body: { buyerEmail: 'a@example.com', cardNumber: '123' } },
      { body: { buyerEmail: 'a@example.com', cardNumber: '40000000000000011' } }, { body: { buyerEmail: 'a@example.com', cardNumber: '400000000000000a' } },
      { body: { buyerEmail: 'a@example.com', cardNumber: 4000000000000001 } }, { body: { buyerEmail: 42, cardNumber: '4000000000000001' } },
    ];
    for (const options of invalid) {
      for (const target of [eventId, missing]) {
        const response = await authed(`/api/partner/events/${target}/purchases`, { method: 'POST', body: options.body, raw: options.raw });
        assert.equal(response.status, 422, JSON.stringify(options));
        assert.deepEqual(await response.json(), { error: 'invalid_request' });
      }
    }
    assert.equal(await occupied(eventId), 0);
    const draft = await newEvent('compra-rascunho', { status: 'draft' });
    const cancelled = await newEvent('compra-cancelada', { status: 'cancelled' });
    for (const target of [missing, 'id-livre', draft, cancelled]) {
      const response = await purchase(target, valid('404'));
      assert.equal(response.status, 404, target);
      assert.deepEqual(await response.json(), { error: 'event_not_available' });
    }
    const accepted = await purchase(eventId, valid('202'));
    assert.equal(accepted.status, 202);
    const created = await accepted.json();
    assert.deepEqual(Object.keys(created).sort(), ['code', 'status', 'ticketId']);
    assert.equal(created.status, 'pending');
    assert.match(created.code, /^[A-Z2-9]{8}$/);
    const row = (await client.query('SELECT participant_id, buyer_email, price_cents, status FROM tickets WHERE id = $1', [created.ticketId])).rows[0];
    assert.equal(row.participant_id, null);
    assert.equal(row.buyer_email, 't-202@example.com');
    assert.equal(row.price_cents, 10000);
    assert.equal(await occupied(eventId), 1);
    const soldOut = await purchase(eventId, valid('409'));
    assert.equal(soldOut.status, 409);
    assert.deepEqual(await soldOut.json(), { error: 'sold_out' });
    assert.equal(await occupied(eventId), 1);
    const emptyBoth = await purchase(eventId, {});
    assert.equal(emptyBoth.status, 422);
  });

  await test('F04-T04: consulta de ingresso de qualquer canal; checkedIn acompanha o check-in; inexistente 404', async () => {
    const eventId = await newEvent('consulta');
    const created = await (await purchase(eventId, valid('t04'))).json();
    let ticket = await authed(`/api/partner/tickets/${created.ticketId}`);
    assert.equal(ticket.status, 200);
    assert.deepEqual(await ticket.json(), { ticketId: created.ticketId, code: created.code, eventId, status: 'pending', checkedIn: false });
    for (let attempt = 0; attempt < 60; attempt++) {
      if ((await (await authed(`/api/partner/tickets/${created.ticketId}`)).json()).status === 'confirmed') break;
      await sleep(100);
    }
    assert.equal((await (await authed(`/api/partner/tickets/${created.ticketId}`)).json()).status, 'confirmed');
    await client.query('UPDATE tickets SET checked_in = true WHERE id = $1', [created.ticketId]);
    assert.equal((await (await authed(`/api/partner/tickets/${created.ticketId}`)).json()).checkedIn, true);
    const participant = (await client.query("SELECT id FROM accounts WHERE email = 'participante@catraca.local'")).rows[0].id;
    const web = randomUUID();
    await client.query("INSERT INTO tickets (id, event_id, participant_id, buyer_email, code, price_cents, status) VALUES ($1, $2, $3, 'participante@catraca.local', $4, 10000, 'confirmed')", [web, eventId, participant, `${tag}-W`.slice(0, 8).toUpperCase()]);
    const webTicket = await (await authed(`/api/partner/tickets/${web}`)).json();
    assert.equal(webTicket.status, 'confirmed');
    assert.equal(webTicket.eventId, eventId);
    assert.equal(webTicket.checkedIn, false);
    for (const id of [randomUUID(), 'inexistente', '']) {
      const response = await authed(`/api/partner/tickets/${id || 'x'}`);
      assert.equal(response.status, 404);
      assert.deepEqual(await response.json(), { error: 'ticket_not_found' });
    }
  });

  for (const round of [1, 2]) {
    await test(`F04-T05 rajada ${round}: lotação 5, 30 compras API simultâneas, exatamente 5 aceitas e 25 sold_out`, async () => {
      const eventId = await newEvent(`rajada${round}`, { capacity: 5 });
      const responses = await Promise.all(Array.from({ length: 30 }, (_, index) => purchase(eventId, { buyerEmail: `rajada${round}-${index}@example.com`, cardNumber: '4000000000000001' })));
      const bodies = await Promise.all(responses.map(async (response) => ({ status: response.status, body: await response.json() })));
      const accepted = bodies.filter((entry) => entry.status === 202);
      const soldOut = bodies.filter((entry) => entry.status === 409);
      console.log(`rajada API ${round}: ${accepted.length}x202, ${soldOut.length}x409`);
      assert.equal(accepted.length, 5);
      assert.equal(soldOut.length, 25);
      assert.ok(soldOut.every((entry) => entry.body.error === 'sold_out'));
      assert.equal(new Set(accepted.map((entry) => entry.body.code)).size, 5);
      assert.equal(await occupied(eventId), 5);
      const listed = (await (await authed('/api/partner/events')).json()).find((entry) => entry.id === eventId);
      assert.equal(listed.availableSeats, 0);
      const total = Number((await client.query('SELECT count(*) FROM tickets WHERE event_id = $1', [eventId])).rows[0].count);
      assert.equal(total, 5);
    });
  }

  await test('compras API contam na lotação da vitrine e na liberação por recusa', async () => {
    const eventId = await newEvent('canais', { capacity: 1 });
    const created = await (await purchase(eventId, { buyerEmail: 'canal@example.com', cardNumber: '4000000000000004' })).json();
    assert.match(await (await fetch(`${base}/`)).text(), new RegExp(`${tag} canais ${counter}.*?Ingressos esgotados`));
    for (let attempt = 0; attempt < 80; attempt++) {
      if ((await (await authed(`/api/partner/tickets/${created.ticketId}`)).json()).status === 'declined') break;
      await sleep(100);
    }
    assert.equal(await occupied(eventId), 0);
    assert.equal((await purchase(eventId, valid('depois'))).status, 202);
  });
} finally {
  const events = `SELECT id FROM events WHERE name LIKE '${tag}%'`;
  await client.query(`DELETE FROM gateway_jobs WHERE ticket_id IN (SELECT id FROM tickets WHERE event_id IN (${events}))`).catch(() => {});
  await client.query(`DELETE FROM tickets WHERE event_id IN (${events})`).catch(() => {});
  await client.query(`DELETE FROM events WHERE name LIKE '${tag}%'`).catch(() => {});
  await client.end().catch(() => {});
  server.kill('SIGTERM');
  worker.kill('SIGTERM');
}
