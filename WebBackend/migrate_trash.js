import 'dotenv/config';
import pool from './src/config/db.js';

async function migrateTrash() {
  console.log('Running trash migration...');
  const client = await pool.connect();
  try {
    await client.query(`
      ALTER TABLE files 
        ADD COLUMN IF NOT EXISTS deleted_by_auth_user_id VARCHAR(255),
        ADD COLUMN IF NOT EXISTS purge_after TIMESTAMP WITH TIME ZONE;
    `);
    console.log('files columns added.');

    await client.query(`
      ALTER TABLE folders 
        ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'ACTIVE',
        ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE,
        ADD COLUMN IF NOT EXISTS deleted_by_auth_user_id VARCHAR(255);
    `);
    console.log('folders columns added.');

    await client.query(`
      UPDATE folders SET status = 'ACTIVE' WHERE status IS NULL;
      UPDATE files SET status = 'ACTIVE' WHERE status IS NULL;
    `);
    console.log('Default statuses updated.');

    console.log('✅ Trash migration completed successfully!');
  } catch (err) {
    console.error('❌ Migration failed:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

migrateTrash();
