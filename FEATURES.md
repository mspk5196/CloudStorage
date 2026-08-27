# MSPK Cloud Storage — Feature Changelog & Documentation

This document describes the features implemented in this iteration, how to enable them, and their API contracts.

---

## 1. Security Hardening

### 1.1 Debug login endpoint gated
- **File:** `WebBackend/src/routes/authRoutes.js`
- `POST /api/auth/debug-login` is now **only registered** when the environment variable is set:
  ```
  ENABLE_DEBUG_LOGIN=true
  ```
- In production (variable unset), requests to `/api/auth/debug-login` return `404 Route not found`.

### 1.2 Configurable CORS origins
- **File:** `WebBackend/src/app.js`
- Origins are now read from env instead of hardcoded localhost ports:
  ```
  CORS_ORIGINS=https://app.mspkapps.in,https://www.mspkapps.in
  ```
- Falls back to allowing only non-browser/no-origin requests if unset — **set this in production**.
- Disallowed origins are silently denied (no CORS headers sent).

### 1.3 Request body logging removed
- **File:** `WebBackend/src/app.js`
- Previously every request body (including passwords and tokens) was printed to console.
- Now only `[METHOD] /url` is logged. Disable request logging entirely with:
  ```
  LOG_REQUESTS=false
  ```

### 1.4 Encryption key made configurable
- **Files:** `WebBackend/src/controllers/fileController.js`, `CloudStorageConnector/service/api.go` (unchanged)
- The at-rest encryption key is now sourced from:
  ```
  FILE_ENC_KEY_SECRET=<your secret>
  ```
- ⚠️ Falls back to the legacy default so existing encrypted files remain readable.
  If you change it, you must change it in **both** backend and connector, and re-encrypt existing data.

---

## 2. Trash / Restore

Deleted files and folders are now soft-deleted into a per-workspace trash instead of being removed immediately.

### Database migration
Run before deploying:
```bash
mysql -u <user> -p cloudstorage < SQL/main/migration_trash_restore.sql
```
Adds to `files` and `folders`:
| Column | Type | Purpose |
|---|---|---|
| `deleted_by_auth_user_id` | VARCHAR(100) | Who trashed the item |
| `purge_after` | TIMESTAMP | Optional scheduled auto-purge |

Plus partial indexes for fast trash listing.

### Behavior changes
- `DELETE /api/files/workspace/:id/:fileId` → soft-deletes (trash) by default.
- `DELETE /api/workspaces/:id/folders/:folderId` → soft-deletes folder + all descendants + contained files; add `?permanent=true` for immediate hard delete.
- Soft-deleted items have `link_enabled=false` (share links auto-disable).

### New API endpoints
All require auth (`Bearer` token) and workspace access.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/files/workspace/:workspaceId/trash` | List trashed files + folders |
| POST | `/api/files/workspace/:workspaceId/trash/empty?all=true\|false` | Empty trash (`all=true`) or purge only expired items |
| POST | `/api/files/workspace/:workspaceId/trash/files/:fileId/restore` | Restore file (re-homes to root if original folder is gone) |
| DELETE | `/api/files/workspace/:workspaceId/trash/files/:fileId` | Permanently delete file + queue device wipe task |
| POST | `/api/files/workspace/:workspaceId/trash/folders/:folderId/restore` | Restore folder tree + contents |
| DELETE | `/api/files/workspace/:workspaceId/trash/folders/:folderId` | Permanently delete trashed folder |

Example response of trash listing:
```json
{
  "success": true,
  "data": {
    "files": [{ "id": 42, "file_name": "report.pdf", "deleted_at": "...", "...": "..." }],
    "folders": [{ "id": 7, "name": "Old Projects", "deleted_at": "..." }],
    "totalItems": 2
  }
}
```

### Web UI
- New page: `CloudStorageWeb/src/pages/TrashPage.jsx`, route `/workspaces/:id/trash`.
- Toolbar button **Trash** added in the File Browser page.
- Supports per-item restore/permanent-delete and "Empty trash" with confirmation modal.
- API client: `CloudStorageWeb/src/api/trash.js`.

---

## 3. Enhanced Share Links

Public share links on files and folders now support **password protection**, **expiry dates**, and **download limits**.

### Database migration
```bash
mysql -u <user> -p cloudstorage < SQL/main/migration_share_links.sql
```
Adds to `files` and `folders`:
| Column | Type | Purpose |
|---|---|---|
| `link_password_hash` | VARCHAR(255) | scrypt hash, format `scrypt$<salt>$<hash>` |
| `link_expires_at` | TIMESTAMP | Link expiry (null = never) |
| `link_max_downloads` | INT | Download cap (null = unlimited) |
| `link_download_count` | INT | Counter, reset when a new cap is set |

### Setting link options
Existing endpoints extended (`POST .../acl/link` style routes in `aclRoutes.js`):
```jsonc
// PATCH body for file or folder link sharing
{
  "enabled": true,
  "accessLevel": "READ",
  "password": "s3cret",        // optional; "" clears password protection
  "expiresAt": "2026-12-31T23:59:59Z",  // optional; null clears expiry
  "maxDownloads": 10           // optional; null = unlimited
}
```
Passwords are hashed with salted scrypt (`WebBackend/src/utils/linkPassword.js`) using `timingSafeEqual` comparison.

### Enforcement (public `/api/shared/*` routes)
- **Expired links** → `410 LINK_EXPIRED`.
- **Password-protected links** → `401 LINK_PASSWORD_REQUIRED` with `requiresPassword: true`. Supply the password via any of:
  - JSON body: `{ "linkPassword": "..." }` (batch download)
  - Query param: `?pw=...`
  - Header: `x-link-password: ...`
- **Download cap reached** → `429 LINK_LIMIT_REACHED`. Counters are incremented **atomically** via `UPDATE ... WHERE count < max RETURNING id` (no race conditions).
- Public metadata responses no longer leak `link_password_hash`.

---

## 4. File Search

### Backend
- **Endpoint:** `GET /api/files/workspace/:workspaceId/search?q=<term>&limit=50&offset=0`
- Case-insensitive substring match on `file_name` and `relative_path` (Postgres `ILIKE`).
- Requires auth + workspace access. Max limit 100, query capped at 200 chars.

```json
{
  "success": true,
  "query": "report",
  "data": [
    { "id": 42, "file_name": "report.pdf", "relative_path": "docs/report.pdf", "file_size": 10240 }
  ]
}
```

### Web UI
- Search box added to the File Browser toolbar with **300ms debounce**.
- While searching, results replace the folder listing with path context and a Clear button.
- API client: `filesApi.search()` in `CloudStorageWeb/src/api/files.js`.

---

## 5. Rate Limiting

Uses `express-rate-limit` (new dependency). All limits are per-IP with standard `RateLimit-*` headers.

| Limiter | Scope | Default | Env override |
|---|---|---|---|
| `apiLimiter` | All `/api/*` routes | 600 req / 15 min | `RATE_LIMIT_MAX` |
| `authLimiter` | `/api/auth/login`, `/register`, `/google*` | 20 failed req / 15 min | `RATE_LIMIT_AUTH_MAX` |
| `sharedLimiter` | `/api/shared/*` public links | 120 req / 15 min | `RATE_LIMIT_SHARED_MAX` |
| `uploadLimiter` | Available for upload routes | 200 req / 15 min | `RATE_LIMIT_UPLOAD_MAX` |

Window size: `RATE_LIMIT_WINDOW_MS` (default 900000).
Auth limiter counts only **failed** attempts (`skipSuccessfulRequests: true`).
Exceeded requests receive:
```json
{ "success": false, "message": "Too many authentication attempts, please try again later", "code": "RATE_LIMITED" }
```

> Note: behind a reverse proxy, set `app.set('trust proxy', 1)` in `src/app.js` so IPs resolve correctly.

---

## Deployment Checklist

1. ✅ Run both migrations:
   ```bash
  mysql -u <user> -p cloudstorage < SQL/main/migration_trash_restore.sql
  mysql -u <user> -p cloudstorage < SQL/main/migration_share_links.sql
   ```
2. ✅ `cd WebBackend && npm install` (pulls `express-rate-limit`)
3. ✅ Add to `.env` (production):
   ```
   CORS_ORIGINS=https://your-frontend-domain
   # ENABLE_DEBUG_LOGIN   ← do NOT set in production
   LOG_REQUESTS=false     # optional
   FILE_ENC_KEY_SECRET=   # only if rotating keys (coordinate with connectors!)
   RATE_LIMIT_*           # optional tuning
   ```
4. ✅ Restart backend. Web frontend needs no build config changes.

## Files Changed

| Area | Files |
|---|---|
| Backend security | `src/app.js`, `src/routes/authRoutes.js`, `src/controllers/fileController.js` |
| Trash/restore | `SQL/main/migration_trash_restore.sql`, `src/models/FileModel.js`, `src/models/FolderModel.js`, `src/controllers/fileController.js`, `src/controllers/folderController.js`, `src/routes/fileRoutes.js` |
| Share links | `SQL/main/migration_share_links.sql`, `src/utils/linkPassword.js` (new), `src/models/FileModel.js`, `src/models/FolderModel.js`, `src/controllers/aclController.js`, `src/controllers/sharedController.js` |
| Search | `src/models/FileModel.js`, `src/controllers/fileController.js`, `src/routes/fileRoutes.js` |
| Rate limiting | `package.json`, `src/middleware/rateLimiters.js` (new), `src/app.js`, `src/routes/authRoutes.js`, `src/routes/sharedRoutes.js` |
| Web frontend | `src/api/trash.js` (new), `src/api/files.js`, `src/pages/TrashPage.jsx` (new), `src/pages/FileBrowserPage.jsx`, `src/App.jsx` |
