
import { Pool } from 'pg';

const g = globalThis;

const pool =
  g.pgPool ??
  new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: {
      rejectUnauthorized: false,
    },
    max: 5,
  });

if (process.env.NODE_ENV !== 'production') {
  g.pgPool = pool;
}

export default pool;

