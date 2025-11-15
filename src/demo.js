const { addTask, getTask } = require('./queue');
const TaskProcessor = require('./processor');

// Example handler that randomly fails to demonstrate retries
async function exampleHandler(payload, meta) {
  console.log(`Processing task ${meta.id} (attempt ${meta.attempts}) payload:`, payload);
  // Simulate work time
  await new Promise((r) => setTimeout(r, 500));
  // Fail sometimes
  if (payload.shouldFail && Math.random() < payload.failProbability) {
    throw new Error('Simulated failure');
  }
  console.log(`Task ${meta.id} processed successfully`);
}

async function main() {
  // Enqueue some tasks with different priorities and retry settings
  console.log('Adding demo tasks...');
  await addTask({ name: 'low-priority-ok', shouldFail: false }, { priority: 1, maxRetries: 2 });
  await addTask({ name: 'high-priority-flaky', shouldFail: true, failProbability: 0.7 }, { priority: 10, maxRetries: 5 });
  await addTask({ name: 'medium-priority-flaky', shouldFail: true, failProbability: 0.5 }, { priority: 5, maxRetries: 3 });

  const processor = new TaskProcessor(exampleHandler, { pollIntervalMs: 800 });
  processor.start();

  // Run for a fixed time then stop
  setTimeout(async () => {
    console.log('Stopping processor...');
    processor.stop();
    // print statuses
    console.log('Demo finished. Inspect the tasks.db to see final states.');
  }, 30000);
}

main().catch((err) => console.error(err));
