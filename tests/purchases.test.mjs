import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import pg from 'pg';

const base = 'http://127.0.0.1:3139';
const defaultsBase = 'http://127.0.0.1:3140';
const fast = { GATEWAY_FAST_MS: '300', GATEWAY_SLOW_MS: '1500', WORKER_POLL_MS: '50' };
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3139'], { stdio: 'ignore', env: { ...process.env, ...fast } });
const defaultsServer = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3140'], { stdio: 'ignore', env: { ...process.env, GATEWAY_FAST_MS: '', GATEWAY_SLOW_MS: '' } });
const worker = spawn(process.execPath, ['scripts/worker.mjs'], { stdio: 'ignore', env: { ...process.env, ...fast } });
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
const tag = `F03-${randomUUID().slice(0, 8)}`;
const password = 'senha-de-teste-123';
const emails = [`f03a-${randomUUID()}@example.com`, `f03b-${randomUUID()}@example.com`];
const accountIds = [];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let counter = 0;

async function request(path, options = {}, origin = base) {
  return fetch(`${origin}${path}`, { redirect: 'manual', ...options });
}
async function post(path, fields, cookie, origin = base) {
  return request(path, { method: 'POST', headers: { origin, ...(cookie ? { cookie } : {}) }, body: new URLSearchParams(fields) }, origin);
}
async function login(email, pass = 'CatracaLocal123!', origin = base) {
  const response = await post('/api/auth/entrar', { email, password: pass }, undefined, origin);
  assert.equal(response.status, 303);
  return response.headers.get('set-cookie').split(';')[0];
}
async function waitReady(origin) {
  for (let attempt = 0; attempt < 80; attempt++) {
    try { if ((await request('/', {}, origin)).ok) return; } catch {}
    await sleep(250);
  }
  assert.fail(`servidor ${origin} não iniciou`);
}
async function newEvent(name, { capacity = 2, priceCents = 10000, status = 'published' } = {}) {
  const owner = await client.query("SELECT id FROM accounts WHERE email = 'organizador.a@catraca.local'");
  const id = randomUUID();
  await client.query("INSERT INTO events (id, owner_id, name, starts_at, location, capacity, price_cents, status) VALUES ($1, $2, $3, now() + interval '3 days', 'Sala F03', $4, $5, $6)", [id, owner.rows[0].id, `${tag} ${name} ${++counter}`, capacity, priceCents, status]);
  return id;
}
const buy = (eventId, cardNumber, cookie) => post('/api/compras', { eventId, cardNumber }, cookie);
const tickets = async (eventId) => (await client.query('SELECT * FROM tickets WHERE event_id = $1 ORDER BY created_at', [eventId])).rows;
const occupied = async (eventId) => Number((await client.query("SELECT count(*) FROM tickets WHERE event_id = $1 AND status IN ('pending','confirmed')", [eventId])).rows[0].count);
async function status(ticketId) {
  return (await client.query('SELECT status FROM tickets WHERE id = $1', [ticketId])).rows[0].status;
}
async function waitStatus(ticketId, expected, timeoutMs = 8000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if ((await status(ticketId)) === expected) return;
    await sleep(50);
  }
  assert.equal(await status(ticketId), expected);
}

try {
  await Promise.all([waitReady(base), waitReady(defaultsBase)]);
  await client.connect();
  for (const email of emails) {
    await post('/api/auth/cadastro', { name: 'Participante F03', email, password });
    accountIds.push((await client.query('SELECT id FROM accounts WHERE email = $1', [email])).rows[0].id);
  }
  const cookieP = await login(emails[0], password);
  const cookieQ = await login(emails[1], password);
  const cookieA = await login('organizador.a@catraca.local');

  await test('cartão fora de 16 dígitos é rejeitado sem criar ingresso; rascunho e visitante não compram', async () => {
    const eventId = await newEvent('cartoes');
    for (const card of ['400000000000000', '40000000000000011', 'abcdefghijklmnop', '4000 0000 0000 0001', '']) {
      const response = await buy(eventId, card, cookieP);
      assert.equal(response.status, 303);
      assert.match(response.headers.get('location'), /erro=cartao/, card);
    }
    assert.equal((await tickets(eventId)).length, 0);
    const draft = await newEvent('rascunho', { status: 'draft' });
    assert.match((await buy(draft, '4000000000000001', cookieP)).headers.get('location'), /erro=indisponivel/);
    const cancelled = await newEvent('cancelado', { status: 'cancelled' });
    assert.match((await buy(cancelled, '4000000000000001', cookieP)).headers.get('location'), /erro=indisponivel/);
    assert.match((await buy(randomUUID(), '4000000000000001', cookieP)).headers.get('location'), /erro=indisponivel/);
    assert.match((await buy('nao-e-uuid', '4000000000000001', cookieP)).headers.get('location'), /erro=indisponivel/);
    assert.match((await buy(eventId, '4000000000000001')).headers.get('location'), /\/entrar$/);
    assert.equal((await buy(eventId, '4000000000000001', cookieA)).status, 403);
    assert.equal((await request('/api/compras', { method: 'POST', headers: { origin: 'https://outra.example', cookie: cookieP }, body: new URLSearchParams({ eventId, cardNumber: '4000000000000001' }) })).status, 403);
    assert.equal((await tickets(eventId)).length + (await tickets(draft)).length + (await tickets(cancelled)).length, 0);
  });

  await test('compra nasce pendente, ocupa vaga, responde sem esperar gateway e não guarda cartão', async () => {
    const eventId = await newEvent('pendente', { capacity: 2 });
    const card = '4000000000000003';
    const started = Date.now();
    const response = await buy(eventId, card, cookieP);
    assert.ok(Date.now() - started < 1400, 'resposta deve ocorrer antes do gateway lento (1500 ms nos testes)');
    assert.equal(response.status, 303);
    assert.match(response.headers.get('location'), /\/conta\/ingressos\?comprado=1$/);
    const rows = await tickets(eventId);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].status, 'pending');
    assert.equal(rows[0].price_cents, 10000);
    assert.equal(rows[0].participant_id, accountIds[0]);
    assert.match(rows[0].code, /^[A-Z2-9]{8}$/);
    assert.equal(await occupied(eventId), 1);
    assert.match(await (await request('/')).text(), new RegExp(`${tag} pendente ${counter}.*?1 vagas`));
    const job = (await client.query('SELECT * FROM gateway_jobs WHERE ticket_id = $1', [rows[0].id])).rows[0];
    assert.equal(job.outcome, 'approved');
    assert.equal(job.completed_at, null);
    assert.ok(!JSON.stringify(rows[0]).includes(card) && !JSON.stringify(job).includes(card));
    await waitStatus(rows[0].id, 'confirmed');
    assert.ok((await client.query('SELECT completed_at FROM gateway_jobs WHERE ticket_id = $1', [rows[0].id])).rows[0].completed_at);
    assert.equal(await occupied(eventId), 1);
  });

  await test('final do cartão define resultado: 0001 confirma, 0002/0004/outros recusam e liberam a vaga', async () => {
    const eventId = await newEvent('gateway', { capacity: 5 });
    const expected = { '4000000000000001': 'confirmed', '4000000000000002': 'declined', '4000000000000003': 'confirmed', '4000000000000004': 'declined', '4000000000009999': 'declined' };
    for (const card of Object.keys(expected)) await buy(eventId, card, cookieP);
    const rows = await tickets(eventId);
    assert.equal(rows.length, 5);
    assert.equal(await occupied(eventId), 5);
    const plans = new Map();
    for (const row of rows) plans.set(row.id, (await client.query('SELECT outcome, due_at - created_at AS delay FROM gateway_jobs WHERE ticket_id = $1', [row.id])).rows[0]);
    const cards = Object.keys(expected);
    for (const [index, row] of rows.entries()) await waitStatus(row.id, expected[cards[index]], 10000);
    assert.equal(await occupied(eventId), 2);
    assert.match(await (await request('/')).text(), new RegExp(`${tag} gateway ${counter}.*?3 vagas`));
  });

  await test('padrão do avaliador permanece: 2,5 s para rápidos e 32 s para lentos', async () => {
    const eventId = await newEvent('padrao', { capacity: 6 });
    const cookie = await login(emails[0], password, defaultsBase);
    const expected = { '4000000000000001': ['approved', 2500], '4000000000000002': ['declined', 2500], '4000000000000003': ['approved', 32000], '4000000000000004': ['declined', 32000], '4000000000005555': ['declined', 2500] };
    for (const [card, [outcome, delayMs]] of Object.entries(expected)) {
      const response = await post('/api/compras', { eventId, cardNumber: card }, cookie, defaultsBase);
      assert.match(response.headers.get('location'), /comprado=1/);
      const row = (await client.query("SELECT j.outcome, extract(epoch from (j.due_at - j.created_at)) * 1000 AS ms FROM gateway_jobs j JOIN tickets t ON t.id = j.ticket_id WHERE t.event_id = $1 ORDER BY t.created_at DESC LIMIT 1", [eventId])).rows[0];
      assert.equal(row.outcome, outcome, card);
      assert.ok(Math.abs(Number(row.ms) - delayMs) < 300, `${card}: ${row.ms}`);
    }
  });

  await test('esgotado: sem vaga a compra é negada, a vitrine mostra Ingressos esgotados e recusa devolve a vaga', async () => {
    const eventId = await newEvent('esgotado', { capacity: 1 });
    assert.match((await buy(eventId, '4000000000000004', cookieP)).headers.get('location'), /comprado=1/);
    const second = await buy(eventId, '4000000000000001', cookieQ);
    assert.match(second.headers.get('location'), /erro=esgotado/);
    assert.equal((await tickets(eventId)).length, 1);
    const page = await (await request('/')).text();
    const item = page.split('<li>').find((entry) => entry.includes(`${tag} esgotado`));
    assert.match(item, /Ingressos esgotados/);
    assert.doesNotMatch(item, /<form/);
    assert.match(await (await request('/?erro=esgotado')).text(), /Ingressos esgotados/);
    await waitStatus((await tickets(eventId))[0].id, 'declined');
    assert.equal(await occupied(eventId), 0);
    assert.match((await buy(eventId, '4000000000000001', cookieQ)).headers.get('location'), /comprado=1/);
    assert.equal((await tickets(eventId)).length, 2);
  });

  for (const round of [1, 2]) {
    await test(`rajada ${round}: lotação 5 com 30 compras simultâneas aceita exatamente 5 e esgota 25`, async () => {
      const eventId = await newEvent(`rajada${round}`, { capacity: 5 });
      const results = await Promise.all(Array.from({ length: 30 }, (_, index) => buy(eventId, '4000000000000003', index % 2 ? cookieP : cookieQ)));
      const accepted = results.filter((response) => /comprado=1/.test(response.headers.get('location')));
      const soldOut = results.filter((response) => /erro=esgotado/.test(response.headers.get('location')));
      console.log(`rajada ${round}: ${accepted.length} aceitas, ${soldOut.length} esgotadas`);
      assert.equal(accepted.length, 5);
      assert.equal(soldOut.length, 25);
      assert.equal((await tickets(eventId)).length, 5);
      assert.equal(await occupied(eventId), 5);
      const codes = new Set((await tickets(eventId)).map((row) => row.code));
      assert.equal(codes.size, 5);
    });
  }

  await test('rajada com recusas simultâneas nunca ultrapassa a lotação', async () => {
    const eventId = await newEvent('rajadaMista', { capacity: 3 });
    const cards = ['4000000000000001', '4000000000000002', '4000000000000003'];
    let overbooked = false;
    const watcher = (async () => { for (let index = 0; index < 60; index++) { if ((await occupied(eventId)) > 3) overbooked = true; await sleep(30); } })();
    await Promise.all(Array.from({ length: 24 }, (_, index) => buy(eventId, cards[index % 3], index % 2 ? cookieP : cookieQ)));
    await watcher;
    assert.equal(overbooked, false);
    assert.ok((await occupied(eventId)) <= 3);
  });

  await test('Meus ingressos mostra evento, status e código só das compras do próprio participante', async () => {
    const eventId = await newEvent('meus', { capacity: 5 });
    await buy(eventId, '4000000000000001', cookieP);
    await buy(eventId, '4000000000000002', cookieP);
    const apiTicket = randomUUID();
    await client.query("INSERT INTO tickets (id, event_id, participant_id, buyer_email, code, price_cents, status) VALUES ($1, $2, NULL, $3, $4, 10000, 'confirmed')", [apiTicket, eventId, emails[0], 'APICODE2']);
    const rows = (await tickets(eventId)).filter((row) => row.participant_id);
    assert.equal(rows.length, 2);
    await waitStatus(rows[0].id, 'confirmed');
    await waitStatus(rows[1].id, 'declined');
    const own = await request('/conta/ingressos', { headers: { cookie: cookieP } });
    assert.equal(own.status, 200);
    const html = (await own.text()).replace(/<!-- -->/g, '');
    const codes = rows.map((row) => row.code);
    assert.notEqual(codes[0], codes[1]);
    for (const code of codes) assert.match(html, new RegExp(`Código: <strong>${code}</strong>`));
    assert.match(html, new RegExp(`${tag} meus ${counter}`));
    assert.match(html, /Status: Confirmado/);
    assert.match(html, /Status: Recusado/);
    assert.doesNotMatch(html, /APICODE2/);
    const other = (await (await request('/conta/ingressos', { headers: { cookie: cookieQ } })).text()).replace(/<!-- -->/g, '');
    for (const code of codes) assert.doesNotMatch(other, new RegExp(code));
    assert.equal((await request('/conta/ingressos', { headers: { cookie: cookieA } })).status, 404);
    const visitor = await request('/conta/ingressos');
    assert.equal(visitor.status, 307);
    assert.match(visitor.headers.get('location'), /\/entrar$/);
  });

  await test('preço vigente é gravado em cada compra e não muda com edições posteriores', async () => {
    const eventId = await newEvent('preco', { capacity: 4, priceCents: 10000 });
    await buy(eventId, '4000000000000001', cookieP);
    const edit = await post(`/api/organizador/eventos/${eventId}/editar`, { name: `${tag} preco ${counter}`, startsAt: new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 16), location: 'Sala F03', capacity: '4', price: '150,00' }, cookieA);
    assert.match(edit.headers.get('location'), /salvo=1/);
    await buy(eventId, '4000000000000001', cookieQ);
    const rows = await tickets(eventId);
    assert.deepEqual(rows.map((row) => row.price_cents), [10000, 15000]);
    await Promise.all(rows.map((row) => waitStatus(row.id, 'confirmed')));
    const revenue = await client.query("SELECT sum(price_cents)::int AS total FROM tickets WHERE event_id = $1 AND status = 'confirmed'", [eventId]);
    assert.equal(revenue.rows[0].total, 25000);
  });

  await test('F02-T03 com compras reais: lotação abaixo das ocupadas é rejeitada, aumento e novo preço valem para compras posteriores', async () => {
    const eventId = await newEvent('lotacao', { capacity: 2, priceCents: 10000 });
    await buy(eventId, '4000000000000003', cookieP);
    await buy(eventId, '4000000000000003', cookieQ);
    assert.equal(await occupied(eventId), 2);
    const fields = (capacity, price) => ({ name: `${tag} lotacao ${counter}`, startsAt: new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 16), location: 'Sala F03', capacity, price });
    const url = `/api/organizador/eventos/${eventId}/editar`;
    assert.match((await post(url, fields('1', '100,00'), cookieA)).headers.get('location'), /erro=ocupadas/);
    assert.equal((await client.query('SELECT capacity FROM events WHERE id = $1', [eventId])).rows[0].capacity, 2);
    assert.match((await post(url, fields('3', '150,00'), cookieA)).headers.get('location'), /salvo=1/);
    assert.match((await buy(eventId, '4000000000000001', cookieP)).headers.get('location'), /comprado=1/);
    assert.match((await buy(eventId, '4000000000000001', cookieP)).headers.get('location'), /erro=esgotado/);
    assert.deepEqual((await tickets(eventId)).map((row) => row.price_cents), [10000, 10000, 15000]);
  });

  await test('estados terminais são preservados e jobs concluem sem alterar cancelado/estornado', async () => {
    const eventId = await newEvent('terminal', { capacity: 4 });
    for (let index = 0; index < 3; index++) await buy(eventId, '4000000000000001', cookieP);
    const rows = await tickets(eventId);
    await client.query("UPDATE tickets SET status = 'cancelled' WHERE id = $1", [rows[0].id]);
    await client.query("UPDATE tickets SET status = 'refunded' WHERE id = $1", [rows[1].id]);
    await waitStatus(rows[2].id, 'confirmed');
    await sleep(500);
    assert.equal(await status(rows[0].id), 'cancelled');
    assert.equal(await status(rows[1].id), 'refunded');
    const open = await client.query('SELECT count(*) FROM gateway_jobs WHERE ticket_id = ANY($1) AND completed_at IS NULL', [rows.map((row) => row.id)]);
    assert.equal(Number(open.rows[0].count), 0);
    const late = await newEvent('tardio', { capacity: 2 });
    await buy(late, '4000000000000001', cookieP);
    const pending = (await tickets(late))[0];
    await client.query("UPDATE events SET status = 'cancelled' WHERE id = $1", [late]);
    await sleep(1000);
    assert.equal(await status(pending.id), 'pending');
    assert.ok((await client.query('SELECT completed_at FROM gateway_jobs WHERE ticket_id = $1', [pending.id])).rows[0].completed_at);
  });
} finally {
  const events = `SELECT id FROM events WHERE name LIKE '${tag}%'`;
  await client.query(`DELETE FROM gateway_jobs WHERE ticket_id IN (SELECT id FROM tickets WHERE event_id IN (${events}))`).catch(() => {});
  await client.query(`DELETE FROM tickets WHERE event_id IN (${events})`).catch(() => {});
  await client.query(`DELETE FROM events WHERE name LIKE '${tag}%'`).catch(() => {});
  for (const id of accountIds) await client.query('DELETE FROM accounts WHERE id = $1', [id]).catch(() => {});
  await client.end().catch(() => {});
  server.kill('SIGTERM');
  defaultsServer.kill('SIGTERM');
  worker.kill('SIGTERM');
}
