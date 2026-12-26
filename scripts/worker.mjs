import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 4 });
const pollMs = Number(process.env.WORKER_POLL_MS) > 0 ? Number(process.env.WORKER_POLL_MS) : 250;
let stopping = false;

async function processCandidate(candidate) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const event = await client.query('SELECT status FROM events WHERE id = $1 FOR UPDATE', [candidate.event_id]);
    const job = await client.query('SELECT id, ticket_id, outcome FROM gateway_jobs WHERE id = $1 AND completed_at IS NULL AND due_at <= clock_timestamp() FOR UPDATE', [candidate.id]);
    if (job.rowCount && event.rows[0]) {
      if (event.rows[0].status === 'published') {
        const status = job.rows[0].outcome === 'approved' ? 'confirmed' : 'declined';
        await client.query("UPDATE tickets SET status = $2 WHERE id = $1 AND status = 'pending'", [job.rows[0].ticket_id, status]);
      }
      await client.query('UPDATE gateway_jobs SET completed_at = clock_timestamp() WHERE id = $1 AND completed_at IS NULL', [job.rows[0].id]);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('worker: falha ao processar job, será repetido:', error.code ?? error.message);
  } finally {
    client.release();
  }
}

async function tick() {
  const due = await pool.query('SELECT j.id, t.event_id FROM gateway_jobs j JOIN tickets t ON t.id = j.ticket_id WHERE j.completed_at IS NULL AND j.due_at <= clock_timestamp() ORDER BY j.due_at LIMIT 50');
  for (const candidate of due.rows) await processCandidate(candidate);
  return due.rowCount;
}

async function main() {
  console.log('worker: iniciado');
  while (!stopping) {
    let handled = 0;
    try { handled = await tick(); } catch (error) { console.error('worker: banco indisponível:', error.code ?? error.message); }
    if (!handled) await new Promise((resolve) => setTimeout(resolve, pollMs));
  }
  await pool.end();
}

for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => { stopping = true; });
await main();
