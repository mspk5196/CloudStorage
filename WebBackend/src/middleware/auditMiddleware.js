import pool from '../config/db.js';

export function auditMiddleware(req, res, next) {
  // Only intercept POST, PATCH, PUT, DELETE
  if (['GET', 'OPTIONS', 'HEAD'].includes(req.method)) {
    return next();
  }

  // Hook into response finish
  res.on('finish', async () => {
    try {
      const workspaceId = req.params?.workspaceId || req.body?.workspaceId || req.query?.workspaceId;
      if (!workspaceId) return;

      const u = req.user;
      if (!u) return;
      const authUserId = u.userId || u.auth_user_id || u.id || u.user_id || u.sub
          || u.user?.id || u.user?.userId || u.user?.sub;

      // Determine clean, human-readable action for end users
      const pathLower = ((req.baseUrl || '') + (req.path || '')).toLowerCase();
      const method = req.method;

      let itemType = null;
      let itemId = null;
      let itemName = null;

      if (req.baseUrl?.includes('/files') || pathLower.includes('/files')) itemType = 'FILE';
      else if (req.baseUrl?.includes('/folders') || pathLower.includes('/folders')) itemType = 'FOLDER';
      else if (req.baseUrl?.includes('/acl') || pathLower.includes('/acl')) itemType = 'ACCESS_CONTROL';
      else if (req.baseUrl?.includes('/members') || pathLower.includes('/members')) itemType = 'MEMBER';
      else itemType = 'WORKSPACE';

      if (req.params?.fileId) itemId = req.params.fileId;
      else if (req.params?.folderId) itemId = req.params.folderId;
      else if (req.params?.memberId) itemId = req.params.memberId;
      else if (itemType === 'WORKSPACE' && req.params?.workspaceId) itemId = req.params.workspaceId;

      let action = 'Workspace Activity';
      if (pathLower.includes('/upload')) {
        action = 'Uploaded File';
      } else if (pathLower.includes('/share')) {
        action = 'Created Share Link';
      } else if (pathLower.includes('/copy')) {
        action = 'Copied File';
      } else if (pathLower.includes('/move')) {
        action = itemType === 'FOLDER' ? 'Moved Folder' : 'Moved File';
      } else if (pathLower.includes('/rename')) {
        action = itemType === 'FOLDER' ? 'Renamed Folder' : 'Renamed File';
      } else if (pathLower.includes('/star')) {
        action = pathLower.includes('/unstar') ? 'Unstarred File' : 'Starred File';
      } else if (method === 'DELETE') {
        if (itemType === 'FOLDER') action = 'Deleted Folder';
        else if (itemType === 'FILE') action = 'Deleted File';
        else if (itemType === 'MEMBER' || pathLower.includes('/members')) action = 'Removed Workspace Member';
        else if (itemType === 'WORKSPACE') action = 'Deleted Workspace';
        else action = 'Deleted Item';
      } else if (method === 'POST') {
        if (itemType === 'FOLDER') action = 'Created Folder';
        else if (itemType === 'FILE') action = 'Uploaded File';
        else if (itemType === 'MEMBER' || pathLower.includes('/members')) action = 'Added Workspace Member';
        else action = 'Created Item';
      } else if (method === 'PATCH' || method === 'PUT') {
        if (itemType === 'MEMBER' || pathLower.includes('/members')) action = 'Updated Member Role';
        else if (itemType === 'ACCESS_CONTROL' || pathLower.includes('/acl')) action = 'Updated Permissions';
        else if (itemType === 'WORKSPACE') action = 'Updated Workspace Settings';
        else action = 'Updated Item';
      }

      if (itemType === 'FILE' && itemId) {
        try {
          const { rows } = await pool.query(`
            SELECT f.file_name, fd.name as folder_name 
            FROM files f 
            LEFT JOIN folders fd ON f.folder_id = fd.id 
            WHERE f.id = $1
          `, [itemId]);
          if (rows.length > 0) {
            itemName = rows[0].file_name;
            if (rows[0].folder_name) itemName += ` (in ${rows[0].folder_name})`;
          }
        } catch(e) {}
      } else if (itemType === 'FOLDER' && itemId) {
        try {
          const { rows } = await pool.query('SELECT name FROM folders WHERE id = $1', [itemId]);
          if (rows.length > 0) itemName = rows[0].name;
        } catch(e) {}
      }

      if (!itemName && (action.includes('Upload') || pathLower.includes('/upload'))) {
        itemName = 'Uploaded File(s)';
      }

      const ipAddress = req.ip || req.connection?.remoteAddress || req.socket?.remoteAddress || null;
      const statusCode = res.statusCode;
      const userEmail = u.email || u.user?.email || null;

      try {
        await pool.query(`
          INSERT INTO audit_logs (workspace_id, auth_user_id, user_email, action, item_type, item_id, item_name, ip_address, status_code)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        `, [workspaceId, authUserId, userEmail, action, itemType, itemId, itemName, ipAddress, statusCode]);
      } catch (insertErr) {
        if (insertErr.code === '42703') {
          try {
            await pool.query('ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS user_email VARCHAR(255);');
            await pool.query(`
              INSERT INTO audit_logs (workspace_id, auth_user_id, user_email, action, item_type, item_id, item_name, ip_address, status_code)
              VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            `, [workspaceId, authUserId, userEmail, action, itemType, itemId, itemName, ipAddress, statusCode]);
          } catch {
            await pool.query(`
              INSERT INTO audit_logs (workspace_id, auth_user_id, action, item_type, item_id, item_name, ip_address, status_code)
              VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            `, [workspaceId, authUserId, action, itemType, itemId, itemName, ipAddress, statusCode]);
          }
        } else {
          throw insertErr;
        }
      }
    } catch (err) {
      console.error('[Audit Log Error]', err);
    }
  });

  next();
}
