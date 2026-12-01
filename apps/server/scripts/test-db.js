/**
 * Throwaway PostgreSQL databases for automated tests (shared by run-tests.js and the browser e2e runner).
 *
 *   const db = await createTestDatabase();   // { url, drop }
 *   ... run things with DATABASE_URL = DIRECT_URL = db.url ...
 *   await db.drop();
 *
 * - CI: TEST_DATABASE_URL points at a Postgres server (the workflow's service container).
 * - Locally (no TEST_DATABASE_URL): an embedded PostgreSQL 17 is started in a temp directory and
 *   removed on drop(). No Docker or local Postgres install needed.
 * Each call creates a uniquely named database, applies the committed migrations with
 * `prisma migrate deploy`, and drop() removes only that database. Nothing else is ever touched.
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

const serverDir = path.resolve(__dirname, '..');
const PRISMA_CLI = require.resolve('prisma/build/index.js', { paths: [serverDir] });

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

/** Start (or reuse) a Postgres server. Returns { adminUrl, stop }. */
async function startPostgres() {
  if (process.env.TEST_DATABASE_URL) {
    return { adminUrl: process.env.TEST_DATABASE_URL, stop: async () => {} };
  }
  const entry = require.resolve('embedded-postgres', { paths: [serverDir] });
  const { default: EmbeddedPostgres } = await import(pathToFileURL(entry).href);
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
  console.log(`[test-db] Starting embedded PostgreSQL on port ${port}...`);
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

function withDatabase(url, dbName) {
  const u = new URL(url);
  u.pathname = `/${dbName}`;
  return u.toString();
}

/** Create a fresh, migrated database. Returns { url, drop }. Throws if migrations fail. */
async function createTestDatabase() {
  const server = await startPostgres();
  // Unique name: lowercase letters/digits/underscore only, so it is safe to interpolate
  const dbName = `ris_test_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  let created = false;
  const drop = async () => {
    if (created) {
      await adminQuery(server.adminUrl, `DROP DATABASE IF EXISTS "${dbName}" WITH (FORCE)`).catch((err) =>
        console.error(`[test-db] warning: could not drop ${dbName}: ${err.message}`)
      );
    }
    await server.stop().catch((err) => console.error(`[test-db] warning: could not stop Postgres: ${err.message}`));
  };

  try {
    await adminQuery(server.adminUrl, `CREATE DATABASE "${dbName}"`);
    created = true;
    const url = withDatabase(server.adminUrl, dbName);
    // Apply the committed migrations exactly as production does
    const migrate = spawnSync(process.execPath, [PRISMA_CLI, 'migrate', 'deploy'], {
      cwd: serverDir,
      env: { ...process.env, DATABASE_URL: url, DIRECT_URL: url },
      stdio: 'inherit',
    });
    if (migrate.error) throw migrate.error;
    if (migrate.status !== 0) throw new Error(`prisma migrate deploy failed (exit ${migrate.status})`);
    return { url, drop };
  } catch (err) {
    await drop();
    throw err;
  }
}

/** Environment for anything that must run offline and deterministic against `url`. */
function hermeticEnv(url, extra = {}) {
  return {
    ...process.env,
    DATABASE_URL: url,
    DIRECT_URL: url,
    DEFAULT_AI_PROVIDER: 'HEURISTIC',
    GEMINI_API_KEY: '',
    GEMINI_API_KEYS: '',
    OPENAI_API_KEY: '',
    ANTHROPIC_API_KEY: '',
    ...extra,
  };
}

module.exports = { createTestDatabase, hermeticEnv, freePort, serverDir };
