#!/usr/bin/env node
/**
 * Hermetic test runner (works the same on Windows, macOS and Linux / CI).
 *
 *   npm test                                   -> fresh DB, run every suite via system.test.ts
 *   npm run test:suite -- src/tests/x.test.ts  -> fresh DB, run only the given suite file(s)
 *
 * Guarantees for every invocation:
 *   1. A brand-new, uniquely named PostgreSQL database with the real migrations applied
 *      (see test-db.js: embedded Postgres locally, TEST_DATABASE_URL in CI), dropped afterwards.
 *      No test can pass or fail because of rows left behind by an earlier run.
 *   2. Offline and deterministic: DEFAULT_AI_PROVIDER=HEURISTIC and every cloud AI key is set to an
 *      empty string. dotenv never overrides a variable that is already set, so keys in a local
 *      apps/server/.env cannot leak into tests (no network calls, no billing).
 */
const { spawnSync } = require('child_process');
const { createTestDatabase, hermeticEnv, serverDir } = require('./test-db');

// Run ts-node with the SAME Node binary that started this script (no npx/shell, so no PATH or
// Windows .cmd shim can swap in a different Node version).
const TS_NODE_CLI = require.resolve('ts-node/dist/bin.js', { paths: [serverDir] });

async function main() {
  const suites = process.argv.slice(2);
  if (suites.length === 0) suites.push('src/tests/system.test.ts');

  const db = await createTestDatabase();
  const env = hermeticEnv(db.url, { NODE_ENV: 'test' });
  try {
    for (const suite of suites) {
      console.log(`\n[run-tests] ${suite}`);
      const result = spawnSync(process.execPath, [TS_NODE_CLI, '--transpile-only', suite], { cwd: serverDir, env, stdio: 'inherit' });
      if (result.error) throw result.error;
      if (result.status !== 0) {
        console.error(`\n[run-tests] FAILED: ${suite} (exit ${result.status})`);
        process.exitCode = result.status ?? 1;
        return;
      }
    }
    console.log(`\n[run-tests] OK: ${suites.length} suite file(s) passed on a fresh PostgreSQL database.`);
  } finally {
    await db.drop();
  }
}

main().catch((err) => {
  console.error('[run-tests] Fatal:', err);
  process.exit(1);
});
