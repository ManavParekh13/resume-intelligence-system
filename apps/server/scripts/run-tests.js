#!/usr/bin/env node
/**
 * Hermetic test runner (works the same on Windows, macOS and Linux / CI).
 *
 *   npm test                                   -> fresh DB, run every suite via system.test.ts
 *   npm run test:suite -- src/tests/x.test.ts  -> fresh DB, run only the given suite file(s)
 *
 * Guarantees for every invocation:
 *   1. A brand-new SQLite file (prisma/test.db) is created from schema.prisma, so no test
 *      can pass or fail because of rows left behind by an earlier run. Your dev.db is never touched.
 *   2. The run is offline and deterministic: DEFAULT_AI_PROVIDER=HEURISTIC and every cloud AI
 *      key is set to an empty string. dotenv never overrides a variable that is already set,
 *      so keys in a local apps/server/.env cannot leak into tests (no network calls, no billing).
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const serverDir = path.resolve(__dirname, '..');
const prismaDir = path.join(serverDir, 'prisma');
const TEST_DB_FILE = 'test.db';

const env = {
  ...process.env,
  NODE_ENV: 'test',
  DATABASE_URL: `file:./${TEST_DB_FILE}`, // relative to prisma/schema.prisma
  DEFAULT_AI_PROVIDER: 'HEURISTIC',
  GEMINI_API_KEY: '',
  GEMINI_API_KEYS: '',
  OPENAI_API_KEY: '',
  ANTHROPIC_API_KEY: '',
};

// Run the CLIs with the SAME Node binary that started this script (no npx/shell, so no PATH or
// Windows .cmd shim can swap in a different Node version).
const PRISMA_CLI = require.resolve('prisma/build/index.js', { paths: [serverDir] });
const TS_NODE_CLI = require.resolve('ts-node/dist/bin.js', { paths: [serverDir] });

function runNode(cliPath, args) {
  const result = spawnSync(process.execPath, [cliPath, ...args], { cwd: serverDir, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

// 1. Fresh database: delete only the runner's own test file, then create it from the schema.
//    (No --force-reset: the runner can never wipe whatever database DATABASE_URL pointed at before.)
for (const suffix of ['', '-journal', '-wal', '-shm']) {
  fs.rmSync(path.join(prismaDir, TEST_DB_FILE + suffix), { force: true });
}
const pushStatus = runNode(PRISMA_CLI, ['db', 'push', '--skip-generate']);
if (pushStatus !== 0) {
  console.error(`\n[run-tests] prisma db push failed (exit ${pushStatus}); not running tests.`);
  process.exit(pushStatus);
}

// 2. Run suites sequentially, stop at the first failure
const suites = process.argv.slice(2);
if (suites.length === 0) suites.push('src/tests/system.test.ts');

for (const suite of suites) {
  console.log(`\n[run-tests] ${suite}`);
  const status = runNode(TS_NODE_CLI, ['--transpile-only', suite]);
  if (status !== 0) {
    console.error(`\n[run-tests] FAILED: ${suite} (exit ${status})`);
    process.exit(status);
  }
}
console.log(`\n[run-tests] OK: ${suites.length} suite file(s) passed on a fresh database.`);
