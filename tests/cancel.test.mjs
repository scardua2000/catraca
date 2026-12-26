import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import pg from 'pg';

const base = 'http://127.0.0.1:3143';
const key = process.env.PARTNER_API_KEY;
const fast = { GATEWAY_FAST_MS: '300', GATEWAY_SLOW_MS: '2000', WORKER_POLL_MS: '50' };
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3143'], { stdio: 'ignore', env: { ...process.env, ...fast } });
const worker = spawn(process.execPath, ['scripts/worker.mjs'], { stdio: 'ignore', env: { ...process.env, ...fast } });
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
const tag = `F06-${randomUUID().slice(0, 8)}`;
const participantEmail = `f06-${randomUUID()}@example.com`;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const future = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 16);
let participantId;
let counter = 0;

const request = (path, options = {}) => fetch(`${base}${path}`, { redirect: 'manual', ...options });
const post = (path, fields, cookie) => request(path, { method: 'POST', headers: { origin: base, ...(cookie ? { cookie } : {}) }, body: new URLSearchParams(fields) });
async function login(email, password = 'CatracaLocal123!') {
  const response = await post('/api/auth/entrar', { email, password });
  assert.equal(response.status, 303);
  return response.headers.get('set-cookie').split(';')[0];
}
const api = (path, options = {}) => fetch(`${base}${path}`, { ...options, headers: { 'x-api-key': key, ...(options.body ? { 'content-type': 'application/json' } : {}) } });
const apiBuy = (eventId, cardNumber, email = `api-${randomUUID()}@example.com`) => api(`/api/partner/events/${eventId}/purchases`, { method: 'POST', body: JSON.stringify({ buyerEmail: email, cardNumber }) });
const ticketOf = async (ticketId) => (await api(`/api/partner/tickets/${ticketId}`)).json();
async function waitTicket(ticketId, status, timeoutMs = 8000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if ((await ticketOf(ticketId)).status === status) return;
    await sleep(50);
  }
  assert.equal((await ticketOf(ticketId)).status, status);
}
async function publishedEvent(cookie, name, capacity = 5) {
  const created = await post('/api/organizador/eventos', { name: `${tag} ${name} ${++counter}`, startsAt: future, location: 'Sala F06', capacity: String(capacity), price: '50,00' }, cookie);
  const id = created.headers.get('location').match(/eventos\/([0-9a-f-]{36})/)[1];
  assert.match((await post(`/api/organizador/eventos/${id}/publicar`, {}, cookie)).headers.get('location'), /publicado=1/);
  return id;
}
const cancel = (eventId, cookie) => post(`/api/organizador/eventos/${eventId}/cancelar`, {}, cookie);
async function panel(eventId, cookie) {
  const html = (await (await request(`/organizador/eventos/${eventId}`, { headers: { cookie } })).text()).replace(/<!-- -->/g, '');
  const read = (label) => new RegExp(`<th>${label}</th><td>([^<]*)</td>`).exec(html)?.[1];
  return { confirmed: read('Confirmados'), pending: read('Pendentes'), checkins: read('Check-ins'), vagas: read('Vagas disponíveis'), receita: read('Receita'), estornados: read('Estornados') };
}
async function checkin(eventId, code, cookie) {
  const response = await post(`/api/organizador/eventos/${eventId}/checkin`, { code }, cookie);
  const html = await (await request(response.headers.get('location'), { headers: { cookie } })).text();
  return /data-testid="checkin-result">([^<]*)</.exec(html)?.[1].replace(/&#x27;/g, "'");
}
const statusOf = async (id) => (await client.query('SELECT status FROM events WHERE id = $1', [id])).rows[0].status;

try {
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt++) {
    try { if ((await request('/')).ok) { ready = true; break; } } catch {}
    await sleep(250);
  }
  assert.ok(ready, 'servidor Next não iniciou');
  assert.ok(key, 'PARTNER_API_KEY deve estar definido nos gates');
  await client.connect();
  const cookieA = await login('organizador.a@catraca.local');
  const cookieB = await login('organizador.b@catraca.local');
  await post('/api/auth/cadastro', { name: 'Participante F06', email: participantEmail, password: 'senha-de-teste-123' });
  participantId = (await client.query('SELECT id FROM accounts WHERE email = $1', [participantEmail])).rows[0].id;
  const cookieP = await login(participantEmail, 'senha-de-teste-123');

  await test('cancelamento com confirmado e pendente lento: estorna, cancela e a resposta tardia do gateway não altera nada', async () => {
    const eventId = await publishedEvent(cookieA, 'fluxo');
    const slow = await (await apiBuy(eventId, '4000000000000003')).json();
    const fastTicket = await (await apiBuy(eventId, '4000000000000001')).json();
    await waitTicket(fastTicket.ticketId, 'confirmed');
    assert.equal((await ticketOf(slow.ticketId)).status, 'pending');
    const started = Date.now();
    const response = await cancel(eventId, cookieA);
    assert.match(response.headers.get('location'), /\?cancelado=1$/);
    assert.ok(Date.now() - started < 10000);
    assert.equal(await statusOf(eventId), 'cancelled');
    assert.equal((await ticketOf(slow.ticketId)).status, 'cancelled');
    assert.equal((await ticketOf(fastTicket.ticketId)).status, 'refunded');
    const open = await client.query('SELECT count(*) FROM gateway_jobs WHERE ticket_id = ANY($1) AND completed_at IS NULL', [[slow.ticketId, fastTicket.ticketId]]);
    assert.equal(Number(open.rows[0].count), 0);
    await sleep(3500);
    assert.equal((await ticketOf(slow.ticketId)).status, 'cancelled');
    assert.equal((await ticketOf(fastTicket.ticketId)).status, 'refunded');
    assert.deepEqual(await panel(eventId, cookieA), { confirmed: '0', pending: '0', checkins: '0', vagas: '0', receita: 'R$ 0,00', estornados: '1' });
  });

  await test('cancelado sai da vitrine e da API, bloqueia compras (404 event_not_available e recusa na vitrine), edição e republicação', async () => {
    const eventId = await publishedEvent(cookieA, 'bloqueios');
    const name = `${tag} bloqueios ${counter}`;
    assert.match(await (await request('/')).text(), new RegExp(name));
    assert.ok((await (await api('/api/partner/events')).json()).some((entry) => entry.id === eventId));
    assert.match((await cancel(eventId, cookieA)).headers.get('location'), /cancelado=1/);
    assert.doesNotMatch(await (await request('/')).text(), new RegExp(name));
    assert.ok(!(await (await api('/api/partner/events')).json()).some((entry) => entry.id === eventId));
    const apiPurchase = await apiBuy(eventId, '4000000000000001');
    assert.equal(apiPurchase.status, 404);
    assert.deepEqual(await apiPurchase.json(), { error: 'event_not_available' });
    const webPurchase = await post('/api/compras', { eventId, cardNumber: '4000000000000001' }, cookieP);
    assert.match(webPurchase.headers.get('location'), /erro=indisponivel/);
    assert.equal(Number((await client.query('SELECT count(*) FROM tickets WHERE event_id = $1', [eventId])).rows[0].count), 0);
    const fields = { name, startsAt: future, location: 'Sala F06', capacity: '9', price: '99,00' };
    assert.match((await post(`/api/organizador/eventos/${eventId}/editar`, fields, cookieA)).headers.get('location'), /erro=estado/);
    assert.match((await post(`/api/organizador/eventos/${eventId}/publicar`, {}, cookieA)).headers.get('location'), /erro=estado/);
    const repeat = await cancel(eventId, cookieA);
    assert.match(repeat.headers.get('location'), /erro=estado/);
    const row = (await client.query('SELECT status, capacity, price_cents FROM events WHERE id = $1', [eventId])).rows[0];
    assert.deepEqual(row, { status: 'cancelled', capacity: 5, price_cents: 5000 });
    const page = (await (await request(`/organizador/eventos/${eventId}`, { headers: { cookie: cookieA } })).text());
    assert.doesNotMatch(page, /Cancelar evento|name="capacity"/);
  });

  await test('rascunho não pode ser cancelado', async () => {
    const created = await post('/api/organizador/eventos', { name: `${tag} rascunho ${++counter}`, startsAt: future, location: 'Sala F06', capacity: '3', price: '10' }, cookieA);
    const id = created.headers.get('location').match(/eventos\/([0-9a-f-]{36})/)[1];
    assert.match((await cancel(id, cookieA)).headers.get('location'), /erro=estado/);
    assert.equal(await statusOf(id), 'draft');
  });

  await test('compra pela vitrine: pendente cancelado e confirmado estornado, com gateway tardio sem efeito', async () => {
    const eventId = await publishedEvent(cookieA, 'vitrine');
    await post('/api/compras', { eventId, cardNumber: '4000000000000003' }, cookieP);
    await post('/api/compras', { eventId, cardNumber: '4000000000000001' }, cookieP);
    await sleep(700);
    await cancel(eventId, cookieA);
    const rows = (await client.query('SELECT status FROM tickets WHERE event_id = $1 ORDER BY created_at', [eventId])).rows.map((row) => row.status);
    assert.deepEqual(rows, ['cancelled', 'refunded']);
    await sleep(3000);
    const later = (await client.query('SELECT status FROM tickets WHERE event_id = $1 ORDER BY created_at', [eventId])).rows.map((row) => row.status);
    assert.deepEqual(later, ['cancelled', 'refunded']);
    const mine = (await (await request('/conta/ingressos', { headers: { cookie: cookieP } })).text()).replace(/<!-- -->/g, '');
    assert.match(mine, /Status: Cancelado/);
    assert.match(mine, /Status: Estornado/);
  });

  await test('check-in em evento cancelado segue a precedência R10 e painel mantém estornados', async () => {
    const eventId = await publishedEvent(cookieA, 'checkin');
    const other = await publishedEvent(cookieA, 'checkin-outro');
    const used = await (await apiBuy(eventId, '4000000000000001')).json();
    const unused = await (await apiBuy(eventId, '4000000000000001')).json();
    const pending = await (await apiBuy(eventId, '4000000000000003')).json();
    const foreign = await (await apiBuy(other, '4000000000000001')).json();
    await Promise.all([waitTicket(used.ticketId, 'confirmed'), waitTicket(unused.ticketId, 'confirmed'), waitTicket(foreign.ticketId, 'confirmed')]);
    assert.equal(await checkin(eventId, used.code, cookieA), 'Entrada liberada');
    assert.match((await cancel(eventId, cookieA)).headers.get('location'), /cancelado=1/);
    assert.equal(await checkin(eventId, 'ZZZZZZZZ', cookieA), 'Ingresso inválido para este evento');
    assert.equal(await checkin(eventId, foreign.code, cookieA), 'Ingresso inválido para este evento');
    assert.equal(await checkin(eventId, used.code, cookieA), 'Evento cancelado');
    assert.equal(await checkin(eventId, unused.code, cookieA), 'Evento cancelado');
    assert.equal(await checkin(eventId, pending.code, cookieA), 'Evento cancelado');
    assert.equal((await client.query('SELECT checked_in FROM tickets WHERE id = $1', [unused.ticketId])).rows[0].checked_in, false);
    assert.deepEqual(await panel(eventId, cookieA), { confirmed: '0', pending: '0', checkins: '0', vagas: '0', receita: 'R$ 0,00', estornados: '2' });
    assert.equal((await ticketOf(used.ticketId)).checkedIn, true);
  });

  await test('corrida entre resposta do gateway e cancelamento nunca ressuscita o ingresso', async () => {
    for (let round = 0; round < 4; round++) {
      const eventId = await publishedEvent(cookieA, `corrida${round}`, 10);
      const created = await Promise.all(Array.from({ length: 5 }, () => apiBuy(eventId, '4000000000000001').then((response) => response.json())));
      await sleep(250 + round * 25);
      await cancel(eventId, cookieA);
      await sleep(900);
      const statuses = (await client.query('SELECT status FROM tickets WHERE event_id = $1', [eventId])).rows.map((row) => row.status);
      assert.equal(statuses.length, 5);
      assert.ok(statuses.every((status) => status === 'refunded' || status === 'cancelled'), statuses.join(','));
      assert.ok(created.length === 5);
      const open = await client.query('SELECT count(*) FROM gateway_jobs j JOIN tickets t ON t.id = j.ticket_id WHERE t.event_id = $1 AND j.completed_at IS NULL', [eventId]);
      assert.equal(Number(open.rows[0].count), 0);
    }
  });

  await test('check-in simultâneo ao cancelamento: o ingresso termina estornado e só conta check-in se a entrada foi liberada antes', async () => {
    for (let round = 0; round < 6; round++) {
      const eventId = await publishedEvent(cookieA, `checkin-corrida${round}`, 5);
      const created = await (await apiBuy(eventId, '4000000000000001')).json();
      await waitTicket(created.ticketId, 'confirmed');
      const [checkinResponse, cancelResponse] = await Promise.all([post(`/api/organizador/eventos/${eventId}/checkin`, { code: created.code }, cookieA), cancel(eventId, cookieA)]);
      const outcome = checkinResponse.headers.get('location').split('checkin=')[1];
      assert.match(cancelResponse.headers.get('location'), /cancelado=1/);
      assert.ok(outcome === 'liberada' || outcome === 'cancelado', outcome);
      const row = (await client.query('SELECT status, checked_in FROM tickets WHERE id = $1', [created.ticketId])).rows[0];
      assert.equal(row.status, 'refunded');
      assert.equal(row.checked_in, outcome === 'liberada');
      assert.equal(await statusOf(eventId), 'cancelled');
    }
  });

  await test('disputa determinística gateway x cancelamento: quem entra primeiro na fila do lock do evento decide, nos canais API e vitrine', async () => {
    const waiting = async (pattern, timeoutMs = 6000) => {
      const end = Date.now() + timeoutMs;
      while (Date.now() < end) {
        const result = await client.query("SELECT count(*)::int AS total FROM pg_stat_activity WHERE pid <> pg_backend_pid() AND wait_event_type = 'Lock' AND query LIKE $1", [pattern]);
        if (result.rows[0].total > 0) return;
        await sleep(20);
      }
      assert.fail(`ninguém esperando o lock: ${pattern}`);
    };
    const workerWaiter = 'SELECT status FROM events WHERE id = $1 FOR UPDATE%';
    const cancelWaiter = '%owner_id = $2 FOR UPDATE%';
    for (const channel of ['api', 'vitrine']) {
      for (const order of ['gateway-primeiro', 'cancelamento-primeiro']) {
        const eventId = await publishedEvent(cookieA, `disputa-${channel}-${order}`, 3);
        let ticketId;
        if (channel === 'api') ticketId = (await (await apiBuy(eventId, '4000000000000001')).json()).ticketId;
        else {
          assert.match((await post('/api/compras', { eventId, cardNumber: '4000000000000001' }, cookieP)).headers.get('location'), /comprado=1/);
          ticketId = (await client.query('SELECT id FROM tickets WHERE event_id = $1', [eventId])).rows[0].id;
        }
        await client.query("UPDATE gateway_jobs SET due_at = now() + interval '1 hour' WHERE ticket_id = $1", [ticketId]);
        await sleep(150);
        const holder = new pg.Client({ connectionString: process.env.DATABASE_URL });
        await holder.connect();
        try {
          await holder.query('BEGIN');
          await holder.query('SELECT id FROM events WHERE id = $1 FOR UPDATE', [eventId]);
          let cancelResponse;
          if (order === 'gateway-primeiro') {
            await client.query("UPDATE gateway_jobs SET due_at = now() - interval '1 second' WHERE ticket_id = $1", [ticketId]);
            await waiting(workerWaiter);
            cancelResponse = cancel(eventId, cookieA);
            await waiting(cancelWaiter);
          } else {
            cancelResponse = cancel(eventId, cookieA);
            await waiting(cancelWaiter);
            await client.query("UPDATE gateway_jobs SET due_at = now() - interval '1 second' WHERE ticket_id = $1", [ticketId]);
            await waiting(workerWaiter);
          }
          await holder.query('COMMIT');
          assert.match((await cancelResponse).headers.get('location'), /cancelado=1/);
        } finally {
          await holder.query('ROLLBACK').catch(() => {});
          await holder.end().catch(() => {});
        }
        await sleep(800);
        const expected = order === 'gateway-primeiro' ? 'refunded' : 'cancelled';
        const row = (await client.query('SELECT t.status, j.completed_at IS NOT NULL AS job_done FROM tickets t JOIN gateway_jobs j ON j.ticket_id = t.id WHERE t.id = $1', [ticketId])).rows[0];
        assert.deepEqual(row, { status: expected, job_done: true }, `${channel} ${order}`);
        await sleep(1500);
        assert.equal((await client.query('SELECT status FROM tickets WHERE id = $1', [ticketId])).rows[0].status, expected);
        assert.equal((await ticketOf(ticketId)).status, expected);
      }
    }
  });

  await test('compras simultâneas e cancelamento: ocupadas nunca excedem a lotação e nada vende depois', async () => {
    const eventId = await publishedEvent(cookieA, 'compra-cancela', 3);
    const results = await Promise.all([...Array.from({ length: 12 }, () => apiBuy(eventId, '4000000000000003')), cancel(eventId, cookieA)]);
    const accepted = results.slice(0, 12).filter((response) => response.status === 202).length;
    assert.ok(accepted <= 3);
    assert.equal(await statusOf(eventId), 'cancelled');
    const statuses = (await client.query('SELECT status FROM tickets WHERE event_id = $1', [eventId])).rows.map((row) => row.status);
    assert.equal(statuses.length, accepted);
    assert.ok(statuses.every((status) => status === 'cancelled'));
    assert.equal((await apiBuy(eventId, '4000000000000001')).status, 404);
  });

  await test('só o dono cancela o próprio evento, inclusive por URL direta', async () => {
    const eventId = await publishedEvent(cookieA, 'isolado');
    for (const cookie of [cookieB, cookieP, undefined]) {
      assert.equal((await cancel(eventId, cookie)).status, 404);
      assert.equal((await request(`/organizador/eventos/${eventId}`, { headers: cookie ? { cookie } : {} })).status, 404);
    }
    const crossOrigin = await request(`/api/organizador/eventos/${eventId}/cancelar`, { method: 'POST', headers: { origin: 'https://outra.example', cookie: cookieA } });
    assert.equal(crossOrigin.status, 403);
    assert.equal(await statusOf(eventId), 'published');
    assert.equal((await cancel(randomUUID(), cookieA)).status, 404);
    assert.equal((await cancel('nao-e-uuid', cookieA)).status, 404);
    assert.match((await cancel(eventId, cookieA)).headers.get('location'), /cancelado=1/);
  });
} finally {
  const events = `SELECT id FROM events WHERE name LIKE '${tag}%'`;
  await client.query(`DELETE FROM gateway_jobs WHERE ticket_id IN (SELECT id FROM tickets WHERE event_id IN (${events}))`).catch(() => {});
  await client.query(`DELETE FROM tickets WHERE event_id IN (${events})`).catch(() => {});
  await client.query(`DELETE FROM events WHERE name LIKE '${tag}%'`).catch(() => {});
  if (participantId) await client.query('DELETE FROM accounts WHERE id = $1', [participantId]).catch(() => {});
  await client.end().catch(() => {});
  server.kill('SIGTERM');
  worker.kill('SIGTERM');
}
