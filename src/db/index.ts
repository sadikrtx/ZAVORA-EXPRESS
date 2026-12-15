import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
  var _processHandlersRegistered: boolean | undefined;
}

if (!global._processHandlersRegistered) {
  global._processHandlersRegistered = true;
  process.on('uncaughtException', (err) => {
    console.error('Handled uncaught exception in server process:', err);
  });
  process.on('unhandledRejection', (reason) => {
    console.error('Handled unhandled rejection in server process:', reason);
  });
}

function normalizeDatabaseUrlForSsl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const sslmode = parsed.searchParams.get('sslmode');
    if (
      (sslmode === 'require' || sslmode === 'prefer' || sslmode === 'allow') &&
      !parsed.searchParams.has('uselibpqcompat') &&
      !parsed.searchParams.has('sslrootcert')
    ) {
      parsed.searchParams.set('uselibpqcompat', 'true');
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

export const createPool = () => {
  if (!global._postgresPool) {
    const databaseUrl = process.env.DATABASE_URL?.trim();
    global._postgresPool = new Pool(
      databaseUrl
        ? {
            connectionString: normalizeDatabaseUrlForSsl(databaseUrl),
            ssl: { rejectUnauthorized: false },
            max: 10,
            connectionTimeoutMillis: 15000,
            idleTimeoutMillis: 10000,
            keepAlive: true,
            keepAliveInitialDelayMillis: 10000,
          }
        : {
            host: process.env.SQL_HOST,
            user: process.env.SQL_USER,
            password: process.env.SQL_PASSWORD,
            database: process.env.SQL_DB_NAME,
            max: 10,
            connectionTimeoutMillis: 15000,
            idleTimeoutMillis: 10000,
            keepAlive: true,
            keepAliveInitialDelayMillis: 10000,
          }
    );

    const handleClientError = (err: any) => {
      const message = err?.message || String(err || '');
      const isIdleSocketDisconnect =
        message.includes('Connection terminated unexpectedly') ||
        err?.code === 'ECONNRESET' ||
        err?.code === 'EPIPE' ||
        err?.code === '57P01';

      if (isIdleSocketDisconnect) {
        console.warn('PostgreSQL idle client socket closed by remote host (handled):', message);
      } else {
        console.error('Unexpected error on SQL pool client:', err);
      }
    };

    // Handle pool-level and active client-level socket errors
    global._postgresPool.on('error', handleClientError);
    global._postgresPool.on('connect', (client) => {
      client.on('error', handleClientError);
    });
  }
  return global._postgresPool;
};

const pool = createPool();

export const db = drizzle(pool, { schema });
