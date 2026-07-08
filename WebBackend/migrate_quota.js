import 'dotenv/config';
import pool from './src/config/db.js';

async function run() {
  try {
    // Add columns if they do not exist
    await pool.query(`
      ALTER TABLE workspace_members 
      ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'INACTIVE',
      ADD COLUMN IF NOT EXISTS invite_token VARCHAR(255) UNIQUE,
      ADD COLUMN IF NOT EXISTS invite_token_expires_at TIMESTAMP WITH TIME ZONE,
      ADD COLUMN IF NOT EXISTS storage_limit_bytes BIGINT DEFAULT NULL;
    `);

    // Seed existing members as ACTIVE
    await pool.query(`
      UPDATE workspace_members 
      SET status = 'ACTIVE' 
      WHERE status IS NULL OR status = 'INACTIVE';
    `);

    console.log('Migration successful');
  } catch (e) {
    console.error('Migration failed:', e);
  } finally {
    process.exit(0);
  }
}
run();
