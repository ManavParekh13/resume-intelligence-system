import { PrismaClient } from '@prisma/client';

/**
 * The single PrismaClient for the whole server process.
 * Every module imports this instead of calling `new PrismaClient()`, so the app holds ONE
 * connection pool (important on Neon's free tier, which limits connections).
 */
export const prisma = new PrismaClient();

/** Cheap liveness probe used by /api/health. Resolves true if the database answers within timeoutMs. */
export async function isDatabaseReachable(timeoutMs = 3000): Promise<boolean> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<false>((resolve) => {
    timer = setTimeout(() => resolve(false), timeoutMs);
  });
  const probe = prisma
    .$queryRaw`SELECT 1`
    .then(() => true)
    .catch(() => false);
  try {
    return await Promise.race([probe, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
