// Load .env FIRST: imports are hoisted, so this must be an import (not a later dotenv.config() call)
// for modules that read process.env at import time to see the values.
import 'dotenv/config';
import { loadConfig } from './config';
import { createApp } from './app';

if (!process.env.DATABASE_URL) {
  throw new Error(
    'DATABASE_URL is not set. Point it at a PostgreSQL database (see apps/server/.env.example; ' +
      'for local development run `npm run db:local` in apps/server).'
  );
}

// Validated config: throws at startup on bad values (e.g. missing CORS_ORIGIN in production)
const config = loadConfig(process.env);
const app = createApp(config);

export { app };

if (process.env.NODE_ENV !== 'test') {
  app.listen(config.port, () => {
    console.log(`Resume Intelligence System API listening on port ${config.port} (${config.nodeEnv})`);
    console.log(`Health check: http://localhost:${config.port}/api/health`);
  });
}
