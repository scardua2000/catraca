import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import pg from 'pg';

const base = 'http://127.0.0.1:3137';
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3137'], { stdio: 'ignore' });
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
const email = `teste-${randomUUID()}@example.com`;
const password = 'senha-de-teste-123';
let accountId;
let eventId;

async function request(path, options = {}) {
  return fetch(`${base}${path}`, { redirect: 'manual', ...options });
}
async function post(path, fields, cookie, origin = base) {
  return request(path, { method: 'POST', headers: { origin, ...(cookie ? { cookie } : {}) }, body: new URLSearchParams(fields) });
}
async function login(user, pass = 'CatracaLocal123!') {
  const response = await post('/api/auth/entrar', { email: user, password: pass });
  assert.equal(response.status, 303);
  const setCookie = response.headers.get('set-cookie');
  assert.ok(setCookie);
  return { cookie: setCookie.split(';')[0], setCookie, location: response.headers.get('location') };
}

try {
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt++) {
    try { if ((await request('/')).ok) { ready = true; break; } } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  assert.ok(ready, 'servidor Next não iniciou');
  await client.connect();

  await test('cadastro público cria participante normalizado e rejeita duplicidade', async () => {
    const result = await post('/api/auth/cadastro', { name: 'Teste F01', email: `  ${email.toUpperCase()}  `, password, role: 'organizer' });
    assert.equal(result.status, 303);
    assert.equal(new URL(result.headers.get('location'), base).href, `${base}/entrar?cadastro=sucesso`);
    assert.equal((await fetch(new URL(result.headers.get('location'), base))).status, 200);
    const accounts = await client.query('SELECT id, email, role, password_hash FROM accounts WHERE email = $1', [email]);
    assert.equal(accounts.rowCount, 1);
    accountId = accounts.rows[0].id;
    assert.equal(accounts.rows[0].role, 'participant');
    assert.notEqual(accounts.rows[0].password_hash, password);
    assert.match(accounts.rows[0].password_hash, /^scrypt:/);
    const duplicate = await post('/api/auth/cadastro', { name: 'Outra pessoa', email: email.toUpperCase(), password });
    assert.equal(new URL(duplicate.headers.get('location'), base).href, `${base}/cadastro?erro=duplicado`);
    const message = await fetch(new URL(duplicate.headers.get('location'), base));
    assert.match(await message.text(), /e-mail já está cadastrado/i);
  });

  await test('login, senha incorreta, cookie e logout revogam sessão', async () => {
    const wrong = await post('/api/auth/entrar', { email, password: 'incorreta' });
    assert.match(wrong.headers.get('location'), /erro=invalido/);
    assert.equal(wrong.headers.get('set-cookie'), null);
    const session = await login(email, password);
    assert.equal(new URL(session.location, base).href, `${base}/conta`);
    assert.equal((await fetch(new URL(session.location, base), { headers: { cookie: session.cookie } })).status, 200);
    assert.match(session.setCookie, /HttpOnly/i);
    assert.match(session.setCookie, /SameSite=Lax/i);
    assert.equal((await request('/conta', { headers: { cookie: session.cookie } })).status, 200);
    assert.equal((await request('/organizador', { headers: { cookie: session.cookie } })).status, 404);
    const exit = await post('/api/auth/sair', {}, session.cookie);
    assert.equal(exit.status, 303);
    assert.equal(new URL(exit.headers.get('location'), base).href, `${base}/entrar?saiu=1`);
    assert.equal((await fetch(new URL(exit.headers.get('location'), base))).status, 200);
    const reuse = await request('/conta', { headers: { cookie: session.cookie } });
    assert.equal(reuse.status, 307);
    assert.match(reuse.headers.get('location'), /\/entrar$/);
  });

  await test('acesso de organizador e isolamento por proprietário são verificados no servidor', async () => {
    assert.equal((await request('/organizador')).status, 404);
    const organizerA = await login('organizador.a@catraca.local');
    const organizerB = await login('organizador.b@catraca.local');
    assert.match(organizerA.location, /\/organizador$/);
    assert.equal((await request('/organizador', { headers: { cookie: organizerA.cookie } })).status, 200);
    const owner = await client.query('SELECT id FROM accounts WHERE email = $1', ['organizador.a@catraca.local']);
    eventId = randomUUID();
    await client.query("INSERT INTO events (id, owner_id, name, starts_at, location, capacity, price_cents) VALUES ($1, $2, 'Evento de isolamento', now() + interval '1 day', 'Local', 1, 1000)", [eventId, owner.rows[0].id]);
    const url = `/organizador/eventos/${eventId}`;
    assert.equal((await request(url, { headers: { cookie: organizerA.cookie } })).status, 200);
    const denied = await request(url, { headers: { cookie: organizerB.cookie } });
    assert.equal(denied.status, 404);
    assert.doesNotMatch(await denied.text(), /Evento de isolamento/);
    assert.equal((await request(url)).status, 404);
    const participant = await login(email, password);
    assert.equal((await request(url, { headers: { cookie: participant.cookie } })).status, 404);
    assert.equal((await request('/organizador/eventos/invalido', { headers: { cookie: organizerA.cookie } })).status, 404);
  });

  await test('requisições cross-origin não podem criar sessão ou encerrar outra', async () => {
    const blocked = await post('/api/auth/entrar', { email, password }, undefined, 'https://outra-origem.example');
    assert.equal(blocked.status, 403);
    const session = await login(email, password);
    const logout = await post('/api/auth/sair', {}, session.cookie, 'https://outra-origem.example');
    assert.equal(logout.status, 403);
    assert.equal((await request('/conta', { headers: { cookie: session.cookie } })).status, 200);
  });
} finally {
  if (eventId) await client.query('DELETE FROM events WHERE id = $1', [eventId]);
  if (accountId) await client.query('DELETE FROM accounts WHERE id = $1', [accountId]);
  await client.end().catch(() => {});
  server.kill('SIGTERM');
}
