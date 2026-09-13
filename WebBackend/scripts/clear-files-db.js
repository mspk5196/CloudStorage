// Script to quickly wipe all files, folders, ACLs, and shares using backend db config
// Run with: node scripts/clear-files-db.js
import 'dotenv/config';
import pool from '../src/config/db.js';

async function clearDatabase() {
  console.log('🔄 Cleaning files, folders, and share records from database...');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const aclFiles = await client.query('DELETE FROM file_acl');
    const aclFolders = await client.query('DELETE FROM folder_acl');
    const files = await client.query('DELETE FROM files');
    const folders = await client.query('DELETE FROM folders');
    const tasks = await client.query(`
      DELETE FROM device_tasks 
      WHERE action IN ('DELETE_FILE', 'DELETE_FOLDER', 'FETCH_FILE', 'WIPE_STORAGE', 'INDEX_WORKSPACE')
    `);

    await client.query('COMMIT');

    console.log('✅ Cleanup successful:');
    console.log(`   - Deleted ${aclFiles.rowCount} file ACL entries`);
    console.log(`   - Deleted ${aclFolders.rowCount} folder ACL entries`);
    console.log(`   - Deleted ${files.rowCount} file records`);
    console.log(`   - Deleted ${folders.rowCount} folder records`);
    console.log(`   - Cleaned ${tasks.rowCount} file/folder device tasks`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Failed to clear database:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

clearDatabase();
