#!/usr/bin/env node
/**
 * Local development database: `npm run db:local` (from apps/server).
 *
 * Runs a real PostgreSQL 17 (via the embedded-postgres package) with data kept in
 * apps/server/.pgdata (gitignored), creates the `resume_intelligence` database on first run and
 * applies the migrations. No Docker or system Postgres install needed. Keep it running in its own
 * terminal and press Ctrl+C to stop; your data stays in .pgdata.
 *
 * Then in apps/server/.env:
 *   DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/resume_intelligence
 *   DIRECT_URL=postgresql://postgres:postgres@127.0.0.1:5433/resume_intelligence
 * (local-only credentials; the port can be changed with LOCAL_PG_PORT)
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const serverDir = path.resolve(__dirname, '..');
const dataDir = path.join(serverDir, '.pgdata');
const port = Number(process.env.LOCAL_PG_PORT || 5433);
const dbName = 'resume_intelligence';
const url = `postgresql://postgres:postgres@127.0.0.1:${port}/${dbName}`;

async function main() {
  const entry = require.resolve('embedded-postgres', { paths: [serverDir] });
  const { default: EmbeddedPostgres } = await import(pathToFileURL(entry).href);
  const firstRun = !fs.existsSync(path.join(dataDir, 'PG_VERSION'));

  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: 'postgres',
    password: 'postgres',
    port,
    persistent: true,
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    onLog: () => {},
  });

  if (firstRun) {
    console.log(`[db:local] Initialising a new PostgreSQL data directory in ${dataDir} ...`);
    await pg.initialise();
  }
  await pg.start();

  const client = pg.getPgClient();
  await client.connect();
  const exists = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
  if (exists.rowCount === 0) await pg.createDatabase(dbName);
  await client.end();

  const prismaCli = require.resolve('prisma/build/index.js', { paths: [serverDir] });
  const migrate = spawnSync(process.execPath, [prismaCli, 'migrate', 'deploy'], {
    cwd: serverDir,
    env: { ...process.env, DATABASE_URL: url, DIRECT_URL: url },
    stdio: 'inherit',
  });
  if (migrate.status !== 0) console.error('[db:local] warning: prisma migrate deploy failed');

  console.log(`\n[db:local] PostgreSQL is running on port ${port}. Put this in apps/server/.env:`);
  console.log(`  DATABASE_URL=${url}`);
  console.log(`  DIRECT_URL=${url}`);
  console.log('[db:local] Press Ctrl+C to stop (data is kept in .pgdata).');

  const shutdown = async () => {
    console.log('\n[db:local] Stopping PostgreSQL...');
    await pg.stop().catch(() => undefined);
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  setInterval(() => undefined, 1 << 30); // keep the process alive
}

main().catch((err) => {
  console.error('[db:local] Failed:', err.message || err);
  process.exit(1);
});
