import 'dotenv/config';
import app from './src/app.js';
import { testConnection } from './src/config/db.js';
import { autoMigrate } from './src/config/migrate.js';

const PORT = process.env.PORT || 3001;

// Test DB connection and run auto-migrations, then start server
testConnection().then(async (connected) => {
  if (connected) {
    await autoMigrate();
  }
  app.listen(PORT, () => {
    console.log(`\n🚀 MSPK Cloud Storage API running on http://localhost:${PORT}`);
    console.log(`   Health: http://localhost:${PORT}/api/health\n`);
  });
});
