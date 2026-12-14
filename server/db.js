// Database access. In production DATABASE_URL points at Supabase PostgreSQL.
// Without DATABASE_URL (local development) an embedded PostgreSQL (PGlite)
// keeps its data in server/.data/pglite, so no database install is needed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const here = path.dirname(fileURLToPath(import.meta.url));
let impl = null;

export async function initDb() {
  const url = process.env.DATABASE_URL;
  if (url) {
    pg.types.setTypeParser(1082, (v) => v); // DATE columns stay 'YYYY-MM-DD' strings
    const parsed = new URL(url);
    parsed.searchParams.delete('sslmode');
    const local = ['localhost', '127.0.0.1'].includes(parsed.hostname);
    const pool = new pg.Pool({
      connectionString: parsed.toString(),
      ssl: local ? undefined : { rejectUnauthorized: false },
      max: 5,
    });
    pool.on('error', (err) => console.error('Database pool error:', err.message));
    impl = {
      kind: 'postgres',
      query: (text, params) => pool.query(text, params),
      exec: (sql) => pool.query(sql),
      tx: async (fn) => {
        const client = await pool.connect();
        try {
          await client.query('begin');
          const result = await fn((text, params) => client.query(text, params));
          await client.query('commit');
          return result;
        } catch (err) {
          await client.query('rollback').catch(() => {});
          throw err;
        } finally {
          client.release();
        }
      },
    };
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    const dataDir = path.join(here, '.data', 'pglite');
    fs.mkdirSync(dataDir, { recursive: true });
    const db = new PGlite(dataDir, { parsers: { 1082: (v) => v } });
    await db.waitReady;
    impl = {
      kind: 'pglite',
      query: (text, params) => db.query(text, params),
      exec: (sql) => db.exec(sql),
      tx: (fn) => db.transaction((tx) => fn((text, params) => tx.query(text, params))),
    };
  }
  const schema = fs.readFileSync(path.join(here, 'schema.sql'), 'utf8');
  await impl.exec(schema);
  return impl.kind;
}

export async function q(text, params = []) {
  const result = await impl.query(text, params);
  return result.rows;
}

export async function one(text, params = []) {
  const rows = await q(text, params);
  return rows[0] || null;
}

// Runs fn inside one transaction. fn receives a query function that returns rows.
export function tx(fn) {
  return impl.tx(async (rawQuery) => {
    const query = async (text, params = []) => (await rawQuery(text, params)).rows;
    return fn(query);
  });
}
