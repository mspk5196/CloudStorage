import 'dotenv/config';
import { v4 as uuidv4 } from 'uuid';
import pool from './src/config/db.js';

async function testDevices() {
  console.log('Testing Device DB methods directly...');
  try {
    const { WorkspaceModel } = await import('./src/models/WorkspaceModel.js');
    const { DeviceModel } = await import('./src/models/DeviceModel.js');

    const mockUserId = `test_user_${uuidv4()}`;

    // 1. Create a workspace to bind the device to
    console.log('Creating workspace...');
    const workspace = await WorkspaceModel.create({
      name: 'Device Test Workspace',
      description: 'Testing devices from script',
      authUserId: mockUserId
    });
    console.log('Created Workspace:', workspace.name, '(ID:', workspace.id, ')');

    // 2. Register Device
    console.log('Registering Device...');
    const device = await DeviceModel.register({
      workspaceId: workspace.id,
      authUserId: mockUserId,
      name: 'TEST-SERVER-01',
      osType: 'WINDOWS',
      totalStorageBytes: 1024 * 1024 * 1024 * 500, // 500 GB
      storagePath: 'D:\\CloudData'
    });
    console.log('Registered Device:', device.name, 'Status:', device.status);

    // 3. Get Devices by workspace
    console.log('Fetching devices for workspace...');
    const devices = await DeviceModel.getByWorkspace(workspace.id);
    console.log(`Found ${devices.length} devices.`);

    // 4. Update status
    console.log('Updating status to OFFLINE...');
    await DeviceModel.updateStatus(device.id, 'OFFLINE');
    const updatedDevices = await DeviceModel.getByWorkspace(workspace.id);
    console.log('Status is now:', updatedDevices[0].status);

    // 5. Cleanup
    console.log('Cleaning up...');
    const conn = await pool.getConnection();
    await conn.query('DELETE FROM devices WHERE workspace_id = ?', [workspace.id]);
    await conn.query('DELETE FROM workspaces WHERE id = ?', [workspace.id]);
    conn.release();
    console.log('Cleanup complete.');

  } catch (err) {
    console.error('Test failed:', err);
  } finally {
    await pool.end();
  }
}

testDevices();
