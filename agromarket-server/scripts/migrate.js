import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';
if (!process.env.DATABASE_URL) throw Error('DATABASE_URL обязателен');
const dir = new URL('../db/migrations/', import.meta.url);
const files = process.argv[2] ? [path.resolve(process.argv[2])] :
  (await fs.readdir(dir)).filter(name => /^\d+_.+\.sql$/.test(name)).sort().map(name => new URL(name, dir));
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  for (const file of files) {
    await client.query(await fs.readFile(file, 'utf8'));
    console.log('Миграция применена:', file instanceof URL ? path.basename(file.pathname) : path.basename(file));
  }
} finally { await client.end(); }
