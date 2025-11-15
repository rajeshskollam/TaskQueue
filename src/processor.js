const { claimNextTask, markCompleted, markFailed } = require('./queue');

class TaskProcessor {
  constructor(handler, options = {}) {
    if (typeof handler !== 'function') throw new Error('handler must be a function');
    this.handler = handler;
    this.pollIntervalMs = options.pollIntervalMs || 1000;
    this.running = false;
    this._loop = null;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this._loop = this._runLoop();
  }

  async _runLoop() {
    while (this.running) {
      try {
        const task = await claimNextTask();
        if (!task) {
          await this._sleep(this.pollIntervalMs);
          continue;
        }

        try {
          await this.handler(task.payload, { id: task.id, attempts: task.attempts });
          await markCompleted(task.id);
          // continue immediately to pick more work
        } catch (err) {
          await markFailed(task.id, err && err.message ? err.message : String(err), task.attempts);
        }
      } catch (err) {
        // Unexpected error in worker loop; wait a bit before retrying
        console.error('Processor loop error:', err);
        await this._sleep(1000);
      }
    }
  }

  stop() {
    this.running = false;
  }

  _sleep(ms) {
    return new Promise((res) => setTimeout(res, ms));
  }
}

module.exports = TaskProcessor;
