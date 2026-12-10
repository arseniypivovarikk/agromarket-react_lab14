import 'dotenv/config';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import {randomBytes} from 'node:crypto';
import {readdir,readFile} from 'node:fs/promises';
import {demoProducts} from './demo-products.js';
if (!process.env.DATABASE_URL) { console.log('No database: deploying read-only demo catalog'); process.exit(0); }
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length<32) throw Error('JWT_SECRET must contain at least 32 characters');
const db=new pg.Client({connectionString:process.env.DATABASE_URL});
await db.connect();
try {
  await db.query('SELECT pg_advisory_lock(73142013)');
  const dir=new URL('../agromarket-server/db/migrations/',import.meta.url);
  await db.query('CREATE TABLE IF NOT EXISTS schema_migrations(name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
  for(const name of (await readdir(dir)).filter(n=>/^\d+_.+\.sql$/.test(n)).sort()){
    if((await db.query('SELECT name FROM schema_migrations WHERE name=$1',[name])).rowCount) continue;
    await db.query(await readFile(new URL(name,dir),'utf8'));
    await db.query('INSERT INTO schema_migrations(name) VALUES($1) ON CONFLICT DO NOTHING',[name]);
  }
  await db.query('BEGIN');
  const count=(await db.query('SELECT count(*)::int AS n FROM products')).rows[0].n;
  if(count===0 && !(await db.query("SELECT name FROM schema_migrations WHERE name='seed_catalog_v1'")).rowCount){
    const email=(process.env.FARMER_EMAIL||'farmer@agromarket.kz').toLowerCase();
    const password=process.env.FARMER_PASSWORD||randomBytes(32).toString('hex');
    if(password.length<12)throw Error('FARMER_PASSWORD must be at least 12 characters');
    await db.query("INSERT INTO users(name,email,password_hash,role) VALUES('КХ Береке',$1,$2,'farmer') ON CONFLICT(email) DO NOTHING",[email,await bcrypt.hash(password,10)]);
    const farmer=(await db.query("SELECT id FROM users WHERE email=$1 AND role='farmer'",[email])).rows[0];
    if(!farmer)throw Error('Farmer email already belongs to another role');
    for(const p of demoProducts)await db.query('INSERT INTO products(name,price,category,farmer_id,stock) VALUES($1,$2,$3,$4,20)',[p.name,p.price,p.category,farmer.id]);
    await db.query("INSERT INTO schema_migrations(name) VALUES('seed_catalog_v1')");
  }
  await db.query('COMMIT');
  console.log('Database initialized');
}catch(e){await db.query('ROLLBACK').catch(()=>{});throw e}
finally{await db.end()}
