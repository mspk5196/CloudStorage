// One-off script: verifies all required tables exist in the cloudstorage database.
// Run with: node scripts/verify-schema.js
import 'dotenv/config';
import pool from '../src/config/db.js';

const REQUIRED_TABLES = [
  'workspaces',
  'roles',
  'permissions',
  'role_permissions',
  'workspace_members',
  'workspace_invitations',
  'devices',
  'device_storage',
  'folders',
  'files',
  'activity_logs',
];

async function verify() {
  console.log(`\n🔍 Verifying schema in database: ${process.env.DB_NAME}\n`);

  let conn;
  try {
    conn = await pool.getConnection();

    const [rows] = await conn.query(`
      SELECT TABLE_NAME
      FROM INFORMATION_SCHEMA.TABLES
      WHERE TABLE_SCHEMA = ?
      ORDER BY TABLE_NAME
    `, [process.env.DB_NAME]);

    const existingTables = rows.map(r => r.TABLE_NAME);

    let allOk = true;
    for (const table of REQUIRED_TABLES) {
      const exists = existingTables.includes(table);
      console.log(`  ${exists ? '✅' : '❌'} ${table}`);
      if (!exists) allOk = false;
    }

    // Extra tables not in schema (harmless but good to know)
    const extra = existingTables.filter(t => !REQUIRED_TABLES.includes(t));
    if (extra.length) {
      console.log(`\n  ℹ️  Extra tables found (not in schema): ${extra.join(', ')}`);
    }

    console.log(allOk
      ? '\n✅ All required tables exist. Schema is ready.\n'
      : '\n⚠️  Some tables are missing. Run the schema.sql to create them.\n'
    );

    process.exit(allOk ? 0 : 1);
  } catch (err) {
    console.error('\n❌ Error:', err.message);
    process.exit(1);
  } finally {
    if (conn) conn.release();
    await pool.end();
  }
}

verify();
