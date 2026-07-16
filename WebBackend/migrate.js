import 'dotenv/config';
import pool from './src/config/db.js';

async function migrate() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id SERIAL PRIMARY KEY,
        workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
        auth_user_id VARCHAR(255) NOT NULL,
        action VARCHAR(255) NOT NULL,
        item_type VARCHAR(50),
        item_id INTEGER,
        item_name VARCHAR(255),
        ip_address VARCHAR(255),
        status_code INTEGER,
        details JSONB,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS user_profiles (
        auth_user_id VARCHAR(255) PRIMARY KEY,
        secondary_email VARCHAR(255)
      );

      ALTER TABLE user_profiles 
      ADD COLUMN IF NOT EXISTS secondary_email_token VARCHAR(255),
      ADD COLUMN IF NOT EXISTS secondary_mail_verified BOOLEAN DEFAULT FALSE;

      ALTER TABLE workspaces 
      ADD COLUMN IF NOT EXISTS delete_security_code VARCHAR(6),
      ADD COLUMN IF NOT EXISTS delete_security_code_expires_at TIMESTAMP WITH TIME ZONE;
    `);
    console.log('Migration successful');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    process.exit();
  }
}

migrate();
