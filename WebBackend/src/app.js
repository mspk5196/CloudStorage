import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';

import pool from './config/db.js';
import authRoutes      from './routes/authRoutes.js';
import workspaceRoutes from './routes/workspaceRoutes.js';
import memberRoutes    from './routes/memberRoutes.js';
import deviceRoutes    from './routes/deviceRoutes.js';
import fileRoutes      from './routes/fileRoutes.js';
import folderRoutes    from './routes/folderRoutes.js';
import aclRoutes       from './routes/aclRoutes.js';
import taskRoutes      from './routes/taskRoutes.js';
import sharedRoutes    from './routes/sharedRoutes.js';
import auditRoutes     from './routes/auditRoutes.js';
import releaseRoutes   from './routes/releaseRoutes.js';
import { auditMiddleware } from './middleware/auditMiddleware.js';

const app = express();

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://127.0.0.1:5173'],
  credentials: true,
  exposedHeaders: ['Content-Disposition']
}));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use((req, res, next) => {
  if (Object.keys(req.body || {}).length > 0) {
    console.log(`[${req.method}] ${req.url}`, req.body);
  } else {
    console.log(`[${req.method}] ${req.url}`);
  }
  next();
});

// Use audit middleware globally (it internally filters for POST/PUT/PATCH/DELETE)
app.use(auditMiddleware);

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------
app.use('/api/shared', sharedRoutes);
app.use('/api/connector', releaseRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/workspaces', workspaceRoutes);
app.use('/api/workspaces/:workspaceId/members', memberRoutes);
app.use('/api/workspaces/:workspaceId/folders',  folderRoutes);
app.use('/api/workspaces/:workspaceId/acl',      aclRoutes);
app.use('/api/workspaces/:workspaceId/audit-logs', auditRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/devices/tasks', taskRoutes);
app.use('/api/files', fileRoutes);


// Health check — tests both API and DB connectivity
app.get('/api/health', async (req, res) => {
  let dbStatus = 'disconnected';
  let dbVersion = null;

  try {
    const client = await pool.connect();
    const { rows: [{ version }] } = await client.query('SELECT VERSION() AS version');
    client.release();
    dbStatus = 'connected';
    dbVersion = version;
  } catch (err) {
    dbStatus = `error: ${err.message}`;
  }

  const healthy = dbStatus === 'connected';

  return res.status(healthy ? 200 : 503).json({
    success: healthy,
    service: 'MSPK Cloud Storage API',
    timestamp: new Date().toISOString(),
    database: {
      status:  dbStatus,
      version: dbVersion,
      host:    process.env.DB_HOST,
      name:    process.env.DB_NAME,
    },
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Global error handler
app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

export default app;
