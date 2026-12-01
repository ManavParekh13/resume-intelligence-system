#!/usr/bin/env node
/**
 * Hermetic test runner (works the same on Windows, macOS and Linux / CI).
 *
 *   npm test                                   -> fresh DB, run every suite via system.test.ts
 *   npm run test:suite -- src/tests/x.test.ts  -> fresh DB, run only the given suite file(s)
 *
 * Guarantees for every invocation:
 *   1. A brand-new, uniquely named PostgreSQL database is created, the real migrations in
 *      prisma/migrations are applied to it (so migrations are tested too), the suites run,
 *      and the database is dropped afterwards. No test can pass or fail because of rows
 *      left behind by an earlier run, and no existing database is ever modified.
 *        - CI: TEST_DATABASE_URL points at a Postgres server (the workflow's service container).
 *        - Locally (no TEST_DATABASE_URL): an embedded PostgreSQL 17 is started in a temp
 *          directory and removed afterwards. No Docker or local Postgres install needed.
 *   2. The run is offline and deterministic: DEFAULT_AI_PROVIDER=HEURISTIC and every cloud AI
 *      key is set to an empty string. dotenv never overrides a variable that is already set,
 *      so keys in a local apps/server/.env cannot leak into tests (no network calls, no billing).
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

const serverDir = path.resolve(__dirname, '..');

// Run the CLIs with the SAME Node binary that started this script (no npx/shell, so no PATH or
// Windows .cmd shim can swap in a different Node version).
const PRISMA_CLI = require.resolve('prisma/build/index.js', { paths: [serverDir] });
const TS_NODE_CLI = require.resolve('ts-node/dist/bin.js', { paths: [serverDir] });

function runNode(cliPath, args, env) {
  const result = spawnSync(process.execPath, [cliPath, ...args], { cwd: serverDir, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function withDatabase(url, dbName) {
  const u = new URL(url);
  u.pathname = `/${dbName}`;
  return u.toString();
}

/** Start a Postgres server for this run. Returns { adminUrl, stop }. */
async function startPostgres() {
  if (process.env.TEST_DATABASE_URL) {
    console.log('[run-tests] Using Postgres server from TEST_DATABASE_URL');
    return { adminUrl: process.env.TEST_DATABASE_URL, stop: async () => {} };
  }

  const embeddedEntry = require.resolve('embedded-postgres', { paths: [serverDir] });
  const { default: EmbeddedPostgres } = await import(pathToFileURL(embeddedEntry).href);
  const port = await freePort();
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ris-test-pg-'));
  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: 'postgres',
    password: 'postgres',
    port,
    persistent: false, // data directory is deleted on stop()
    // UTF-8 like Neon and the CI container (Windows initdb would otherwise default to WIN1252)
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    onLog: () => {},
  });
  console.log(`[run-tests] Starting embedded PostgreSQL on port ${port}...`);
  await pg.initialise();
  await pg.start();
  return {
    adminUrl: `postgresql://postgres:postgres@127.0.0.1:${port}/postgres`,
    stop: async () => {
      await pg.stop();
      fs.rmSync(dataDir, { recursive: true, force: true });
    },
  };
}

async function adminQuery(adminUrl, sql) {
  const { PrismaClient } = require(require.resolve('@prisma/client', { paths: [serverDir] }));
  const admin = new PrismaClient({ datasourceUrl: adminUrl });
  try {
    await admin.$executeRawUnsafe(sql);
  } finally {
    await admin.$disconnect();
  }
}

async function main() {
  const suites = process.argv.slice(2);
  if (suites.length === 0) suites.push('src/tests/system.test.ts');

  const server = await startPostgres();
  // Unique name: lowercase letters/digits/underscore only, so it is safe to interpolate below.
  const dbName = `ris_test_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  let exitCode = 0;
  let created = false;

  try {
    await adminQuery(server.adminUrl, `CREATE DATABASE "${dbName}"`);
    created = true;
    const dbUrl = withDatabase(server.adminUrl, dbName);

    const env = {
      ...process.env,
      NODE_ENV: 'test',
      DATABASE_URL: dbUrl,
      DIRECT_URL: dbUrl,
      DEFAULT_AI_PROVIDER: 'HEURISTIC',
      GEMINI_API_KEY: '',
      GEMINI_API_KEYS: '',
      OPENAI_API_KEY: '',
      ANTHROPIC_API_KEY: '',
    };

    // Apply the committed migrations exactly as production does (prisma migrate deploy)
    const migrateStatus = runNode(PRISMA_CLI, ['migrate', 'deploy'], env);
    if (migrateStatus !== 0) {
      console.error(`\n[run-tests] prisma migrate deploy failed (exit ${migrateStatus}); not running tests.`);
      exitCode = migrateStatus;
      return;
    }

    for (const suite of suites) {
      console.log(`\n[run-tests] ${suite}`);
      const status = runNode(TS_NODE_CLI, ['--transpile-only', suite], env);
      if (status !== 0) {
        console.error(`\n[run-tests] FAILED: ${suite} (exit ${status})`);
        exitCode = status;
        return;
      }
    }
    console.log(`\n[run-tests] OK: ${suites.length} suite file(s) passed on a fresh PostgreSQL database.`);
  } finally {
    // Drop only the database this run created (never anything else), then stop embedded Postgres
    if (created) {
      await adminQuery(server.adminUrl, `DROP DATABASE IF EXISTS "${dbName}" WITH (FORCE)`).catch((err) =>
        console.error(`[run-tests] warning: could not drop ${dbName}: ${err.message}`)
      );
    }
    await server.stop().catch((err) => console.error(`[run-tests] warning: could not stop Postgres: ${err.message}`));
    process.exitCode = exitCode;
  }
}

main().catch((err) => {
  console.error('[run-tests] Fatal:', err);
  process.exit(1);
});
