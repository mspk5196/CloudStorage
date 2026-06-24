import 'dotenv/config';
import app from './src/app.js';
import { testConnection } from './src/config/db.js';

const PORT = process.env.PORT || 3001;

// Test DB connection first, then start server
testConnection().then(() => {
  app.listen(PORT, () => {
    console.log(`\n🚀 MSPK Cloud Storage API running on http://localhost:${PORT}`);
    console.log(`   Health: http://localhost:${PORT}/api/health\n`);
  });
});
