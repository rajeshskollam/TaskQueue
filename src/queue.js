const { getDb } = require('./db');
const { v4: uuidv4 } = require('uuid');

async function addTask(payload = {}, options = {}) {
  const db = await getDb();
  const id = options.id || uuidv4();
  const priority = Number.isFinite(options.priority) ? options.priority : 0;
  const maxRetries = Number.isFinite(options.maxRetries) ? options.maxRetries : 3;
  const scheduledAt = options.scheduledAt ? Math.floor(options.scheduledAt / 1000) : Math.floor(Date.now() / 1000);

  await db.run(
    `INSERT INTO tasks (id, payload, priority, max_retries, retries_remaining, status, scheduled_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'pending', ?, strftime('%s','now'), strftime('%s','now'))`,
    id,
    JSON.stringify(payload),
    priority,
    maxRetries,
    maxRetries,
    scheduledAt
  );
  return id;
}

async function claimNextTask() {
  const db = await getDb();
  const now = Math.floor(Date.now() / 1000);
  // Pick highest priority pending task that's scheduled
  const row = await db.get(
    `SELECT * FROM tasks WHERE status = 'pending' AND scheduled_at <= ? ORDER BY priority DESC, created_at ASC LIMIT 1`,
    now
  );
  if (!row) return null;

  // Try to atomically claim it
  const res = await db.run(`UPDATE tasks SET status='processing', attempts = attempts + 1, updated_at = strftime('%s','now') WHERE id = ? AND status = 'pending'`, row.id);
  if (res.changes && res.changes > 0) {
    // Return the freshest row
    const claimed = await db.get(`SELECT * FROM tasks WHERE id = ?`, row.id);
    // parse payload
    claimed.payload = JSON.parse(claimed.payload);
    return claimed;
  }
  return null;
}

async function markCompleted(id) {
  const db = await getDb();
  await db.run(`UPDATE tasks SET status='completed', updated_at = strftime('%s','now') WHERE id = ?`, id);
}

async function markFailed(id, errorMessage, attemptCount) {
  const db = await getDb();
  // Fetch current values
  const t = await db.get(`SELECT retries_remaining, attempts, max_retries FROM tasks WHERE id = ?`, id);
  if (!t) return;
  const now = Math.floor(Date.now() / 1000);
  if (t.retries_remaining > 0) {
    const backoffSec = Math.min(60, Math.pow(2, t.attempts - 1));
    const nextScheduled = now + backoffSec;
    await db.run(
      `UPDATE tasks SET status='pending', retries_remaining = retries_remaining - 1, last_error = ?, scheduled_at = ?, updated_at = strftime('%s','now') WHERE id = ?`,
      String(errorMessage).slice(0, 1024),
      nextScheduled,
      id
    );
  } else {
    await db.run(`UPDATE tasks SET status='failed', last_error = ?, updated_at = strftime('%s','now') WHERE id = ?`, String(errorMessage).slice(0, 1024), id);
  }
}

async function getTask(id) {
  const db = await getDb();
  const row = await db.get(`SELECT * FROM tasks WHERE id = ?`, id);
  if (!row) return null;
  row.payload = JSON.parse(row.payload);
  return row;
}

module.exports = { addTask, claimNextTask, markCompleted, markFailed, getTask };
