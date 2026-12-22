import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Pool } = pg;

function normalizePem(value: string): string {
  return value.replace(/\\n/g, '\n').trim();
}

function readDatabaseUrl(): string {
  return (process.env.DATABASE_URL ?? '').trim();
}

/** True when the server has a PostgreSQL connection string for Supabase. */
export function isDbConfigured(): boolean {
  return readDatabaseUrl().length > 0;
}

function buildPoolConfig(): pg.PoolConfig | null {
  const raw = readDatabaseUrl();
  if (!raw) return null;

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    console.error('[db] DATABASE_URL is not a valid connection URL');
    return null;
  }

  // node-postgres handles TLS through the `ssl` option; drop URL-level ssl
  // params so they cannot conflict with the trusted CA below.
  parsed.searchParams.delete('sslmode');
  parsed.searchParams.delete('ssl');

  const ca = normalizePem(process.env.SUPABASE_DB_CA_CERT ?? '');
  const ssl: pg.PoolConfig['ssl'] = ca
    ? { ca, rejectUnauthorized: true }
    : { rejectUnauthorized: false };

  return {
    connectionString: parsed.toString(),
    ssl,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 15_000,
    application_name: 'sreenidhi-portfolio',
  };
}

let pool: pg.Pool | null = null;

export function getPool(): pg.Pool {
  if (pool) return pool;
  const config = buildPoolConfig();
  if (!config) {
    throw new Error('DATABASE_URL is not configured');
  }
  pool = new Pool(config);
  pool.on('error', (err) => {
    console.error('[db] idle client error', err.message);
  });
  return pool;
}

export async function dbQuery<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<pg.QueryResult<T>> {
  return getPool().query<T>(text, params as never[]);
}

const REQUIRED_TABLES = [
  'profiles',
  'projects',
  'skills',
  'education',
  'certifications',
  'contact_messages',
  'admin_users',
] as const;

export type SchemaOutcome = 'applied' | 'ready' | 'not-configured' | 'failed';

/**
 * Applies supabase/schema.sql the first time the app boots against an empty
 * Supabase project. The script is idempotent, so a partially-applied schema is
 * safely re-run. Returns `ready` when every portfolio table already exists.
 */
export async function ensureSchema(): Promise<SchemaOutcome> {
  if (!isDbConfigured()) return 'not-configured';

  try {
    // Each column must be aliased to its table name: unaliased to_regclass()
    // columns all come back as "to_regclass", so the readiness check could
    // never match and the schema would be re-applied on every boot.
    const existing = await dbQuery<Record<string, string | null>>(
      `select ${REQUIRED_TABLES.map((t) => `to_regclass('public.${t}') as ${t}`).join(', ')}`,
    );
    const row = existing.rows[0];
    const allPresent = REQUIRED_TABLES.every((t) => Boolean(row?.[t]));
    if (allPresent) return 'ready';

    const schemaPath = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      '../../../supabase/schema.sql',
    );
    const sql = fs.readFileSync(schemaPath, 'utf8');
    const client = await getPool().connect();
    try {
      await client.query('begin');
      await client.query(sql);
      await client.query('commit');
    } catch (err) {
      await client.query('rollback').catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
    console.log('[schema] applied supabase/schema.sql');
    return 'applied';
  } catch (err) {
    console.error('[schema] could not apply supabase/schema.sql:', err instanceof Error ? err.message : err);
    return 'failed';
  }
}
