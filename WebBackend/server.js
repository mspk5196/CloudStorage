import 'dotenv/config';
import dns from 'dns';
import app from './src/app.js';

dns.setDefaultResultOrder('ipv4first');
import { testConnection } from './src/config/db.js';
import { autoMigrate } from './src/config/migrate.js';
import { DeviceModel } from './src/models/DeviceModel.js';
import { TaskModel } from './src/models/TaskModel.js';

const PORT = process.env.PORT || 3001;

async function runMaintenanceSweep() {
  try {
    await DeviceModel.sweepOfflineDevices();
    await TaskModel.cleanStaleTasks();
  } catch (err) {
    console.error('[Maintenance] Sweep error:', err.message);
  }
}

// Test DB connection and run auto-migrations, then start server
testConnection().then(async (connected) => {
  if (connected) {
    await autoMigrate();
    // Run initial sweep on boot, then every 30 seconds
    await runMaintenanceSweep();
    setInterval(runMaintenanceSweep, 30000);
  }
  const server = app.listen(PORT, () => {
    console.log(`\n🚀 MSPK Cloud Storage API running on http://localhost:${PORT}`);
    console.log(`   Health: http://localhost:${PORT}/api/health\n`);
  });
  server.setTimeout(3600000); // 1 hour timeout for large file/video uploads
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
});
