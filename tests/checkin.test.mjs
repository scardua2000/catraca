import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import pg from 'pg';

const base = 'http://127.0.0.1:3142';
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3142'], { stdio: 'ignore' });
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
const tag = `F05-${randomUUID().slice(0, 8)}`;
const participantEmail = `f05-${randomUUID()}@example.com`;
let participantId;
let counter = 0;

async function request(path, options = {}) {
  return fetch(`${base}${path}`, { redirect: 'manual', ...options });
}
async function post(path, fields, cookie) {
  return request(path, { method: 'POST', headers: { origin: base, ...(cookie ? { cookie } : {}) }, body: new URLSearchParams(fields) });
}
async function login(email, password = 'CatracaLocal123!') {
  const response = await post('/api/auth/entrar', { email, password });
  assert.equal(response.status, 303);
  return response.headers.get('set-cookie').split(';')[0];
}
async function newEvent(ownerEmail, name, { capacity = 5, priceCents = 10000, status = 'published' } = {}) {
  const owner = await client.query('SELECT id FROM accounts WHERE email = $1', [ownerEmail]);
  const id = randomUUID();
  await client.query("INSERT INTO events (id, owner_id, name, starts_at, location, capacity, price_cents, status) VALUES ($1, $2, $3, now() + interval '3 days', 'Sala F05', $4, $5, $6)", [id, owner.rows[0].id, `${tag} ${name} ${++counter}`, capacity, priceCents, status]);
  return id;
}
async function newTicket(eventId, { status = 'confirmed', priceCents = 10000, checkedIn = false, viaApi = false } = {}) {
  const code = Array.from({ length: 8 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
  await client.query('INSERT INTO tickets (id, event_id, participant_id, buyer_email, code, price_cents, status, checked_in) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)', [randomUUID(), eventId, viaApi ? null : participantId, 'comprador@example.com', code, priceCents, status, checkedIn]);
  return code;
}
const checkin = (eventId, code, cookie) => post(`/api/organizador/eventos/${eventId}/checkin`, { code }, cookie);
async function message(response) {
  assert.equal(response.status, 303);
  const location = response.headers.get('location');
  assert.match(location, /\?checkin=[a-z_]+$/);
  return location;
}
async function result(eventId, code, cookie) {
  const location = await message(await checkin(eventId, code, cookie));
  const page = await request(location, { headers: { cookie } });
  assert.equal(page.status, 200);
  const html = await page.text();
  const match = /data-testid="checkin-result">([^<]*)</.exec(html);
  assert.ok(match, 'mensagem de check-in ausente');
  return match[1].replace(/&#x27;/g, "'");
}
async function panel(eventId, cookie) {
  const html = (await (await request(`/organizador/eventos/${eventId}`, { headers: { cookie } })).text()).replace(/<!-- -->/g, '');
  const read = (label) => new RegExp(`<th>${label}</th><td>([^<]*)</td>`).exec(html)?.[1];
  return { confirmed: read('Confirmados'), pending: read('Pendentes'), checkins: read('Check-ins'), vagas: read('Vagas disponíveis'), receita: read('Receita'), estornados: read('Estornados') };
}

try {
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt++) {
    try { if ((await request('/')).ok) { ready = true; break; } } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  assert.ok(ready, 'servidor Next não iniciou');
  await client.connect();
  const cookieA = await login('organizador.a@catraca.local');
  const cookieB = await login('organizador.b@catraca.local');
  await post('/api/auth/cadastro', { name: 'Participante F05', email: participantEmail, password: 'senha-de-teste-123' });
  participantId = (await client.query('SELECT id FROM accounts WHERE email = $1', [participantEmail])).rows[0].id;
  const cookieP = await login(participantEmail, 'senha-de-teste-123');

  await test('check-in segue a precedência e as mensagens exatas', async () => {
    const eventId = await newEvent('organizador.a@catraca.local', 'checkin');
    const otherEvent = await newEvent('organizador.a@catraca.local', 'outro');
    const confirmed = await newTicket(eventId);
    const pending = await newTicket(eventId, { status: 'pending' });
    const declined = await newTicket(eventId, { status: 'declined' });
    const foreign = await newTicket(otherEvent);
    assert.equal(await result(eventId, 'ZZZZZZZZ', cookieA), 'Ingresso inválido para este evento');
    assert.equal(await result(eventId, foreign, cookieA), 'Ingresso inválido para este evento');
    assert.equal(await result(eventId, pending, cookieA), 'Ingresso não confirmado');
    assert.equal(await result(eventId, declined, cookieA), 'Ingresso não confirmado');
    assert.equal(await result(eventId, confirmed, cookieA), 'Entrada liberada');
    assert.equal(await result(eventId, confirmed, cookieA), 'Ingresso já utilizado');
    assert.equal(await result(eventId, confirmed.toLowerCase(), cookieA), 'Ingresso já utilizado');
    assert.equal(await result(eventId, '   ', cookieA), 'Ingresso inválido para este evento');
    const used = await client.query('SELECT status, checked_in FROM tickets WHERE code = $1', [confirmed]);
    assert.deepEqual(used.rows[0], { status: 'confirmed', checked_in: true });
    const untouched = await client.query('SELECT count(*) FROM tickets WHERE event_id = ANY($1) AND checked_in', [[eventId, otherEvent]]);
    assert.equal(Number(untouched.rows[0].count), 1);
  });

  await test('evento cancelado responde Evento cancelado depois de código inexistente ou de outro evento', async () => {
    const eventId = await newEvent('organizador.a@catraca.local', 'cancelado', { status: 'cancelled' });
    const otherEvent = await newEvent('organizador.a@catraca.local', 'outro2');
    const refunded = await newTicket(eventId, { status: 'refunded' });
    const confirmed = await newTicket(eventId, { status: 'confirmed' });
    const foreign = await newTicket(otherEvent);
    assert.equal(await result(eventId, 'ZZZZZZZZ', cookieA), 'Ingresso inválido para este evento');
    assert.equal(await result(eventId, foreign, cookieA), 'Ingresso inválido para este evento');
    assert.equal(await result(eventId, refunded, cookieA), 'Evento cancelado');
    assert.equal(await result(eventId, confirmed, cookieA), 'Evento cancelado');
    assert.equal((await client.query('SELECT checked_in FROM tickets WHERE code = $1', [confirmed])).rows[0].checked_in, false);
  });

  await test('check-ins simultâneos do mesmo código liberam a entrada uma única vez', async () => {
    const eventId = await newEvent('organizador.a@catraca.local', 'corrida');
    const code = await newTicket(eventId);
    const responses = await Promise.all(Array.from({ length: 12 }, () => checkin(eventId, code, cookieA)));
    const locations = responses.map((response) => response.headers.get('location').split('checkin=')[1]);
    assert.equal(locations.filter((value) => value === 'liberada').length, 1);
    assert.equal(locations.filter((value) => value === 'utilizado').length, 11);
  });

  await test('painel soma todos os canais e usa o preço de cada compra', async () => {
    const eventId = await newEvent('organizador.a@catraca.local', 'painel', { capacity: 3, priceCents: 15000 });
    await newTicket(eventId, { priceCents: 10000 });
    await newTicket(eventId, { priceCents: 10000, viaApi: true });
    const used = await newTicket(eventId, { priceCents: 15000, viaApi: true });
    await newTicket(eventId, { status: 'declined' });
    await newTicket(eventId, { status: 'cancelled' });
    assert.equal(await result(eventId, used, cookieA), 'Entrada liberada');
    assert.deepEqual(await panel(eventId, cookieA), { confirmed: '3', pending: '0', checkins: '1', vagas: '0', receita: 'R$ 350,00', estornados: '0' });
    const mixed = await newEvent('organizador.a@catraca.local', 'painel2', { capacity: 5, priceCents: 5000 });
    await newTicket(mixed, { priceCents: 5000 });
    await newTicket(mixed, { status: 'pending', priceCents: 5000 });
    await newTicket(mixed, { status: 'refunded', priceCents: 5000 });
    assert.deepEqual(await panel(mixed, cookieA), { confirmed: '1', pending: '1', checkins: '0', vagas: '3', receita: 'R$ 50,00', estornados: '1' });
    const cancelled = await newEvent('organizador.a@catraca.local', 'painel3', { capacity: 5, status: 'cancelled' });
    await newTicket(cancelled, { status: 'refunded', checkedIn: true });
    await newTicket(cancelled, { status: 'cancelled' });
    assert.deepEqual(await panel(cancelled, cookieA), { confirmed: '0', pending: '0', checkins: '0', vagas: '0', receita: 'R$ 0,00', estornados: '1' });
  });

  await test('organizador só opera e vê o painel dos próprios eventos; participante e visitante não acessam', async () => {
    const eventId = await newEvent('organizador.a@catraca.local', 'isolado');
    const code = await newTicket(eventId);
    const page = `/organizador/eventos/${eventId}`;
    assert.equal((await request(page, { headers: { cookie: cookieA } })).status, 200);
    for (const headers of [{ cookie: cookieB }, { cookie: cookieP }, {}]) {
      const response = await request(page, { headers });
      assert.equal(response.status, 404);
      assert.doesNotMatch(await response.text(), /Confirmados|Receita|Check-ins/);
    }
    for (const cookie of [cookieB, cookieP, undefined]) assert.equal((await checkin(eventId, code, cookie)).status, 404);
    assert.equal((await client.query('SELECT checked_in FROM tickets WHERE code = $1', [code])).rows[0].checked_in, false);
    const crossOrigin = await request(`/api/organizador/eventos/${eventId}/checkin`, { method: 'POST', headers: { origin: 'https://outra.example', cookie: cookieA }, body: new URLSearchParams({ code }) });
    assert.equal(crossOrigin.status, 403);
    assert.equal((await client.query('SELECT checked_in FROM tickets WHERE code = $1', [code])).rows[0].checked_in, false);
    assert.equal((await checkin('nao-e-uuid', code, cookieA)).status, 404);
    assert.equal((await checkin(randomUUID(), code, cookieA)).status, 404);
    assert.equal(await result(eventId, code, cookieA), 'Entrada liberada');
  });
} finally {
  const events = `SELECT id FROM events WHERE name LIKE '${tag}%'`;
  await client.query(`DELETE FROM tickets WHERE event_id IN (${events})`).catch(() => {});
  await client.query(`DELETE FROM events WHERE name LIKE '${tag}%'`).catch(() => {});
  if (participantId) await client.query('DELETE FROM accounts WHERE id = $1', [participantId]).catch(() => {});
  await client.end().catch(() => {});
  server.kill('SIGTERM');
}
