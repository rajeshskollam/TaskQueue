# Priority Task Queue (SQLite)

This project implements a simple priority-based task queue backed by SQLite. Tasks are processed in background by a worker that selects the highest-priority pending task (FIFO within same priority), supports retries, and persists state across restarts.

Key features:
- Add tasks with a payload and priority
- Persistent storage in `tasks.db` (SQLite)
- Background processor that claims tasks atomically
- Configurable max retries per task and exponential backoff

Getting started (Windows PowerShell)

1. Install dependencies:

```powershell
cd E:\WORK\TaskQueue
npm install
```

2. Run the demo:

```powershell
npm run demo
```

Behavior
- The demo enqueues a few tasks with different priorities and a handler that randomly fails to demonstrate retries.
- Tasks have a `max_retries` and `retries_remaining` field. When a task fails, it is rescheduled with a backoff until retries are exhausted, then marked `failed`.

Files
- `src/db.js` — sqlite open + migrations
- `src/queue.js` — queue operations (addTask, claimNextTask, markCompleted, markFailed)
- `src/processor.js` — background processor
- `src/demo.js` — example script

Notes
- You can inspect the DB using any SQLite client (`tasks.db` file in project root).
- For production, consider robust error handling, metrics, and multiple worker processes with advisory locks.
