import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';

import pool from './config/db.js';
import authRoutes      from './routes/authRoutes.js';
import workspaceRoutes from './routes/workspaceRoutes.js';
import memberRoutes    from './routes/memberRoutes.js';
import groupRoutes     from './routes/groupRoutes.js';
import deviceRoutes    from './routes/deviceRoutes.js';
import fileRoutes      from './routes/fileRoutes.js';
import folderRoutes    from './routes/folderRoutes.js';
import aclRoutes       from './routes/aclRoutes.js';
import taskRoutes      from './routes/taskRoutes.js';
import sharedRoutes    from './routes/sharedRoutes.js';
import auditRoutes     from './routes/auditRoutes.js';
import releaseRoutes   from './routes/releaseRoutes.js';
import appReleaseRoutes from './routes/appReleaseRoutes.js';
import supportRoutes   from './routes/supportRoutes.js';
import { auditMiddleware } from './middleware/auditMiddleware.js';
import { apiLimiter } from './middleware/rateLimiters.js';

const app = express();
app.set('trust proxy', 1);

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------
const defaultOrigins = [
  'http://localhost:4004',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:4004',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  'https://cloud.mspk.in',
  'https://cloudstorage.mspkapps.in',
  'https://cloudbackend.mspk.in',
  'https://mystor.mspkapps.in',
];

if (process.env.WEB_ORIGIN) {
  defaultOrigins.push(process.env.WEB_ORIGIN.trim());
}

const envOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const allowedOrigins = Array.from(new Set([...defaultOrigins, ...envOrigins]));

const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser requests (no Origin header) and any configured origin or localhost/127.0.0.1
    if (!origin) return callback(null, true);
    if (
      allowedOrigins.includes(origin) ||
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
    ) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  exposedHeaders: ['Content-Disposition'],
};
app.use(cors(corsOptions));
app.options('/{*splat}', cors(corsOptions));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Request logging — never log request bodies (may contain passwords/tokens).
if (process.env.LOG_REQUESTS !== 'false') {
  app.use((req, _res, next) => {
    console.log(`[${req.method}] ${req.url}`);
    next();
  });
}

// Use audit middleware globally (it internally filters for POST/PUT/PATCH/DELETE)
app.use(auditMiddleware);

// Global API rate limit (per-IP). Individual routes may add stricter limiters.
app.use('/api', apiLimiter);

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------
app.use('/api/shared', sharedRoutes);
app.use('/api/connector', releaseRoutes);
app.use('/api/app-version', appReleaseRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/workspaces', workspaceRoutes);
app.use('/api/workspaces/:workspaceId/members', memberRoutes);
app.use('/api/workspaces/:workspaceId/groups',  groupRoutes);
app.use('/api/workspaces/:workspaceId/folders',  folderRoutes);
app.use('/api/workspaces/:workspaceId/acl',      aclRoutes);
app.use('/api/workspaces/:workspaceId/audit-logs', auditRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/devices/tasks', taskRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/support', supportRoutes);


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
    service: 'MyStor API',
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
