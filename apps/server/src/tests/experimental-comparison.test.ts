import http from 'http';
import assert from 'assert';
import { app } from '../server';

export async function runExperimentalComparisonTests(): Promise<void> {
  console.log('\n======================================================');
  console.log('  EXPERIMENTAL COMPARISON ROUTE GATING TEST SUITE');
  console.log('======================================================\n');

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address() as { port: number };
  const port = address.port;

  try {
    // 1. Verify health check metadata from package.json and experimental flag false
    const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`);
    const healthJson = (await healthRes.json()) as any;
    assert.strictEqual(healthRes.status, 200);
    assert.strictEqual(healthJson.status, 'ok');
    assert.ok(healthJson.service && !healthJson.service.includes('Backend V1'), 'Health check must not say Backend V1');
    assert.ok(healthJson.version, 'Health check must include version from package.json');
    assert.strictEqual(healthJson.experimental?.comparison, false, 'Comparison feature must be disabled by default');
    console.log('  [EXPERIMENTAL TEST] /api/health returns real package.json metadata and comparison: false ... PASSED');

    // 2. Verify /api/providers/compare returns 404 by default when flag is off
    const compareRes = await fetch(`http://127.0.0.1:${port}/api/providers/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ providers: ['HEURISTIC'], jobDescriptionText: 'test' }),
    });
    assert.strictEqual(compareRes.status, 404, 'POST /api/providers/compare must return 404 when flag is off');
    console.log('  [EXPERIMENTAL TEST] POST /api/providers/compare returns 404 when disabled ... PASSED');

    // 3. Verify /api/providers/consensus returns 404 by default when flag is off
    const consensusRes = await fetch(`http://127.0.0.1:${port}/api/providers/consensus`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ providers: ['HEURISTIC'], jobDescriptionText: 'test' }),
    });
    assert.strictEqual(consensusRes.status, 404, 'POST /api/providers/consensus must return 404 when flag is off');
    console.log('  [EXPERIMENTAL TEST] POST /api/providers/consensus returns 404 when disabled ... PASSED');

  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

// Self-run when executed directly (the aggregator system.test.ts imports and calls this instead)
if (require.main === module) {
  runExperimentalComparisonTests().catch((err) => {
    console.error('Fatal test failure:', err);
    process.exit(1);
  });
}
