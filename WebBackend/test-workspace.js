import 'dotenv/config';
import { v4 as uuidv4 } from 'uuid';
import pool from './src/config/db.js';

// We'll create a fake token and test the backend logic directly using the DB
async function testWorkspace() {
  console.log('Testing Workspace DB methods directly...');
  try {
    const { WorkspaceModel } = await import('./src/models/WorkspaceModel.js');

    const mockUserId = `test_user_${uuidv4()}`;
    console.log('Mock Auth User ID:', mockUserId);

    console.log('Creating workspace...');
    const workspace = await WorkspaceModel.create({
      name: 'Direct Test Workspace',
      description: 'Testing from script',
      authUserId: mockUserId
    });
    console.log('Created:', workspace.name, '(ID:', workspace.id, ')');

    console.log('Getting by user...');
    const workspaces = await WorkspaceModel.getByUser(mockUserId);
    console.log(`Found ${workspaces.length} workspaces for user.`);

    console.log('Getting members...');
    const members = await WorkspaceModel.getMembers(workspace.id);
    console.log(`Found ${members.length} members. First member role:`, members[0].role_name);

    console.log('Success! Cleaning up test data...');
    const conn = await pool.getConnection();
    await conn.query('DELETE FROM workspaces WHERE id = ?', [workspace.id]);
    conn.release();
    console.log('Cleaned up.');

  } catch (err) {
    console.error('Test failed:', err);
  } finally {
    await pool.end();
  }
}

testWorkspace();
