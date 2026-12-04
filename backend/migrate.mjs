import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';
import { one, transaction } from './db.mjs';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
const directory = new URL('../db/', import.meta.url);
const migrations = (await readdir(directory)).filter(name => /^\d+-.+\.sql$/.test(name)).sort();
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  const applied = await transaction(pool, async db => {
    await db.query("SELECT pg_advisory_xact_lock(hashtext('arcade-nexus:migrations'))");
    await db.query('CREATE TABLE IF NOT EXISTS nexus_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    const changed = [];
    for (const name of migrations) {
      if (await one(db, 'SELECT name FROM nexus_migrations WHERE name=$1', [name])) continue;
      await db.query(await readFile(new URL(name, directory), 'utf8'));
      await db.query('INSERT INTO nexus_migrations(name) VALUES ($1)', [name]);
      changed.push(name);
    }
    return changed;
  });
  console.log(applied.length ? 'Applied ' + applied.join(', ') : 'Schema up to date');
} catch (error) {
  console.error('Migration failed (' + (error.code ?? 'unknown') + ')');
  process.exitCode = 1;
} finally {
  await pool.end();
}
