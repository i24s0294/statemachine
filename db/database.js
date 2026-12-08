import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const schemaSql = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
const seedSql = readFileSync(new URL('./seed.sql', import.meta.url), 'utf8');

const defaultPath = fileURLToPath(new URL('../data/app.db', import.meta.url));

export async function openDatabase(file = process.env.DB_PATH ?? defaultPath) {
  if (file !== ':memory:') {
    mkdirSync(dirname(file), { recursive: true });
  }
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(file);

  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(schemaSql);

  const row = db.prepare('SELECT COUNT(*) AS count FROM states').get();
  if (row.count === 0) {
    db.exec(seedSql);
  }
  return db;
}
