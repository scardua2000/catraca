import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import pg from 'pg';

const base = 'http://127.0.0.1:3138';
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3138'], { stdio: 'ignore' });
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
const tag = `F02-${randomUUID().slice(0, 8)}`;
const future = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 16);
const past = new Date(Date.now() - 86400000).toISOString().slice(0, 16);
const participantEmail = `f02-${randomUUID()}@example.com`;
let participantId;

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
const valid = (name, overrides = {}) => ({ name: `${tag} ${name}`, startsAt: future(3), location: 'Sala 1', capacity: '2', price: '100,00', ...overrides });
async function create(cookie, fields) {
  const response = await post('/api/organizador/eventos', fields, cookie);
  assert.equal(response.status, 303);
  return response.headers.get('location');
}
const count = async () => Number((await client.query('SELECT count(*) FROM events WHERE name LIKE $1', [`${tag}%`])).rows[0].count);
const rowByName = async (name) => (await client.query('SELECT * FROM events WHERE name = $1', [`${tag} ${name}`])).rows[0];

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
  await post('/api/auth/cadastro', { name: 'Participante F02', email: participantEmail, password: 'senha-de-teste-123' });
  participantId = (await client.query('SELECT id FROM accounts WHERE email = $1', [participantEmail])).rows[0].id;
  const cookieP = await login(participantEmail, 'senha-de-teste-123');

  await test('criação válida gera rascunho com preço em centavos e dono correto', async () => {
    const location = await create(cookieA, valid('valido'));
    assert.match(location, /^\/organizador\/eventos\/[0-9a-f-]{36}\?criado=1$/);
    const row = await rowByName('valido');
    assert.equal(row.status, 'draft');
    assert.equal(row.capacity, 2);
    assert.equal(row.price_cents, 10000);
    assert.equal(row.location, 'Sala 1');
    const owner = await client.query('SELECT id FROM accounts WHERE email = $1', ['organizador.a@catraca.local']);
    assert.equal(row.owner_id, owner.rows[0].id);
    const page = await request(`/organizador/eventos/${row.id}`, { headers: { cookie: cookieA } });
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Rascunho/);
  });

  await test('criação rejeita nome/local ausentes, data passada, lotação inválida e preço não positivo', async () => {
    const before = await count();
    const invalid = [
      [valid('x', { name: '   ' }), 'nome'],
      [valid('x', { location: '' }), 'local'],
      [valid('x', { startsAt: past }), 'data'],
      [valid('x', { startsAt: '' }), 'data'],
      [valid('x', { startsAt: 'lixo' }), 'data'],
      [valid('x', { capacity: '0' }), 'lotacao'],
      [valid('x', { capacity: '1.5' }), 'lotacao'],
      [valid('x', { capacity: '-3' }), 'lotacao'],
      [valid('x', { capacity: '' }), 'lotacao'],
      [valid('x', { price: '0' }), 'preco'],
      [valid('x', { price: '0,00' }), 'preco'],
      [valid('x', { price: '-5' }), 'preco'],
      [valid('x', { price: 'abc' }), 'preco'],
    ];
    for (const [fields, code] of invalid) {
      const location = await create(cookieA, fields);
      assert.match(location, /^\/organizador\?erro=/, JSON.stringify(fields));
      assert.ok(location.includes(code), `${code} em ${location}`);
    }
    assert.equal(await count(), before);
    const page = await request('/organizador?erro=data', { headers: { cookie: cookieA } });
    assert.match(await page.text(), /data de início futura/);
  });

  await test('edição rejeita data passada, lotação < 1 e preço não positivo sem alterar o evento', async () => {
    await create(cookieA, valid('edicao'));
    const row = await rowByName('edicao');
    const url = `/api/organizador/eventos/${row.id}/editar`;
    for (const [fields, code] of [
      [valid('edicao', { startsAt: past }), 'data'],
      [valid('edicao', { capacity: '0' }), 'lotacao'],
      [valid('edicao', { capacity: '2.5' }), 'lotacao'],
      [valid('edicao', { price: '0' }), 'preco'],
      [valid('edicao', { price: '-1' }), 'preco'],
      [valid('edicao', { name: '' }), 'nome'],
    ]) {
      const response = await post(url, fields, cookieA);
      assert.equal(response.status, 303);
      assert.ok(response.headers.get('location').includes(`erro=${code}`), response.headers.get('location'));
    }
    const unchanged = await rowByName('edicao');
    assert.equal(unchanged.capacity, 2);
    assert.equal(unchanged.price_cents, 10000);
    assert.equal(unchanged.starts_at.getTime(), row.starts_at.getTime());
    const ok = await post(url, valid('edicao', { capacity: '5', price: '150,50', location: 'Sala 2' }), cookieA);
    assert.match(ok.headers.get('location'), /\?salvo=1$/);
    const changed = await rowByName('edicao');
    assert.equal(changed.capacity, 5);
    assert.equal(changed.price_cents, 15050);
    assert.equal(changed.location, 'Sala 2');
  });

  await test('rascunho fica oculto da vitrine; publicado e não cancelado aparece', async () => {
    await create(cookieA, valid('vitrine'));
    const row = await rowByName('vitrine');
    for (const headers of [{}, { cookie: cookieP }, { cookie: cookieA }, { cookie: cookieB }]) {
      const hidden = await (await request('/', { headers })).text();
      assert.doesNotMatch(hidden, new RegExp(`${tag} vitrine`));
    }
    const published = await post(`/api/organizador/eventos/${row.id}/publicar`, {}, cookieA);
    assert.match(published.headers.get('location'), /\?publicado=1$/);
    assert.equal((await rowByName('vitrine')).status, 'published');
    for (const headers of [{}, { cookie: cookieP }]) {
      const shown = await (await request('/', { headers })).text();
      assert.match(shown, new RegExp(`${tag} vitrine`));
      assert.match(shown, /R\$ 100,00/);
      assert.match(shown, /2 vagas/);
    }
    await client.query("UPDATE events SET status = 'cancelled' WHERE id = $1", [row.id]);
    assert.doesNotMatch(await (await request('/')).text(), new RegExp(`${tag} vitrine`));
    const edit = await post(`/api/organizador/eventos/${row.id}/editar`, valid('vitrine'), cookieA);
    assert.match(edit.headers.get('location'), /erro=estado/);
    const republish = await post(`/api/organizador/eventos/${row.id}/publicar`, {}, cookieA);
    assert.match(republish.headers.get('location'), /erro=estado/);
    assert.equal((await rowByName('vitrine')).status, 'cancelled');
  });

  await test('publicação só vale para rascunho com data ainda futura', async () => {
    await create(cookieA, valid('publicacao'));
    const row = await rowByName('publicacao');
    await client.query("UPDATE events SET starts_at = now() - interval '1 hour' WHERE id = $1", [row.id]);
    const late = await post(`/api/organizador/eventos/${row.id}/publicar`, {}, cookieA);
    assert.match(late.headers.get('location'), /erro=estado/);
    assert.equal((await rowByName('publicacao')).status, 'draft');
    await client.query("UPDATE events SET starts_at = now() + interval '2 days' WHERE id = $1", [row.id]);
    assert.match((await post(`/api/organizador/eventos/${row.id}/publicar`, {}, cookieA)).headers.get('location'), /publicado=1/);
    assert.match((await post(`/api/organizador/eventos/${row.id}/publicar`, {}, cookieA)).headers.get('location'), /erro=estado/);
  });

  await test('isolamento entre organizadores na lista, na URL direta e nas operações', async () => {
    await create(cookieA, valid('isolado'));
    const row = await rowByName('isolado');
    const url = `/organizador/eventos/${row.id}`;
    const listA = await (await request('/organizador', { headers: { cookie: cookieA } })).text();
    assert.match(listA, new RegExp(`${tag} isolado`));
    const listB = await (await request('/organizador', { headers: { cookie: cookieB } })).text();
    assert.doesNotMatch(listB, new RegExp(`${tag} isolado`));
    const direct = await request(url, { headers: { cookie: cookieB } });
    assert.equal(direct.status, 404);
    assert.doesNotMatch(await direct.text(), new RegExp(`${tag} isolado|Sala 1`));
    assert.equal((await request(url, { headers: { cookie: cookieA } })).status, 200);
    for (const headers of [{}, { cookie: cookieP }]) {
      assert.equal((await request(url, { headers })).status, 404);
      assert.equal((await request('/organizador', { headers })).status, 404);
    }
    const before = await rowByName('isolado');
    for (const cookie of [cookieB, cookieP, undefined]) {
      assert.equal((await post(`/api/organizador/eventos/${row.id}/editar`, valid('isolado', { capacity: '9' }), cookie)).status, 404);
      assert.equal((await post(`/api/organizador/eventos/${row.id}/publicar`, {}, cookie)).status, 404);
    }
    for (const cookie of [cookieP, undefined]) assert.equal((await post('/api/organizador/eventos', valid('negado'), cookie)).status, 404);
    assert.equal(await rowByName('negado'), undefined);
    const after = await rowByName('isolado');
    assert.equal(after.status, 'draft');
    assert.equal(after.capacity, before.capacity);
  });

  await test('mutações exigem mesma origem', async () => {
    const response = await request('/api/organizador/eventos', { method: 'POST', headers: { origin: 'https://outra.example', cookie: cookieA }, body: new URLSearchParams(valid('cross')) });
    assert.equal(response.status, 403);
    assert.equal(await rowByName('cross'), undefined);
  });

  await test('lotação não pode ficar abaixo das vagas ocupadas (sob lock do evento)', async () => {
    await create(cookieA, valid('ocupadas', { capacity: '2' }));
    const row = await rowByName('ocupadas');
    for (const status of ['pending', 'confirmed']) {
      await client.query("INSERT INTO tickets (id, event_id, buyer_email, code, price_cents, status) VALUES ($1, $2, 'x@example.com', $3, 10000, $4)", [randomUUID(), row.id, `${tag}-${randomUUID()}`, status]);
    }
    const url = `/api/organizador/eventos/${row.id}/editar`;
    assert.match((await post(url, valid('ocupadas', { capacity: '1' }), cookieA)).headers.get('location'), /erro=ocupadas/);
    assert.match((await post(url, valid('ocupadas', { capacity: '3', price: '150' }), cookieA)).headers.get('location'), /salvo=1/);
    const row2 = await rowByName('ocupadas');
    assert.equal(row2.capacity, 3);
    assert.equal(row2.price_cents, 15000);
  });
} finally {
  await client.query("DELETE FROM tickets WHERE event_id IN (SELECT id FROM events WHERE name LIKE $1)", [`${tag}%`]).catch(() => {});
  await client.query('DELETE FROM events WHERE name LIKE $1', [`${tag}%`]).catch(() => {});
  if (participantId) await client.query('DELETE FROM accounts WHERE id = $1', [participantId]).catch(() => {});
  await client.end().catch(() => {});
  server.kill('SIGTERM');
}
