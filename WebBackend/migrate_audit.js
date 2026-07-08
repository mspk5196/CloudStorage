import 'dotenv/config';
import pool from './src/config/db.js';

async function run() {
  try {
    await pool.query('ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS user_email VARCHAR(255);');
    console.log('Success');
  } catch (e) {
    console.error(e);
  } finally {
    process.exit(0);
  }
}
run();
