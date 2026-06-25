import 'dotenv/config';
import pool from './src/config/db.js';

async function queryTables() {
  try {
    const [rows] = await pool.query('DESCRIBE devices');
    console.log(rows);
  } finally {
    await pool.end();
  }
}

queryTables();
