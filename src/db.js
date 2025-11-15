const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

const DB_FILE = process.env.TASK_QUEUE_DB || path.join(__dirname, '..', 'tasks.db');

async function getDb() {
  const db = await open({ filename: DB_FILE, driver: sqlite3.Database });
  // Initialize schema
  await db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      payload TEXT,
      priority INTEGER DEFAULT 0,
      max_retries INTEGER DEFAULT 3,
      retries_remaining INTEGER DEFAULT 3,
      attempts INTEGER DEFAULT 0,
      status TEXT DEFAULT 'pending',
      last_error TEXT,
      scheduled_at INTEGER DEFAULT (strftime('%s','now')),
      created_at INTEGER DEFAULT (strftime('%s','now')),
      updated_at INTEGER DEFAULT (strftime('%s','now'))
    );
  `);
  return db;
}

module.exports = { getDb };
