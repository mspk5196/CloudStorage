import pool from '../config/db.js';

export function auditMiddleware(req, res, next) {
  // Only intercept POST, PATCH, PUT, DELETE
  if (['GET', 'OPTIONS', 'HEAD'].includes(req.method)) {
    return next();
  }

  // Hook into response finish
  res.on('finish', async () => {
    try {
      const workspaceId = req.params.workspaceId || req.body.workspaceId;
      if (!workspaceId) return;

      const u = req.user;
      if (!u) return;
      const authUserId = u.userId || u.auth_user_id || u.id || u.user_id || u.sub
          || u.user?.id || u.user?.userId || u.user?.sub;

      const action = `${req.method} ${req.baseUrl}${req.path}`.substring(0, 255);
      
      let itemType = null;
      let itemId = null;
      let itemName = null;

      if (req.baseUrl.includes('/files')) itemType = 'FILE';
      else if (req.baseUrl.includes('/folders')) itemType = 'FOLDER';
      else if (req.baseUrl.includes('/acl')) itemType = 'ACL';
      else itemType = 'WORKSPACE';

      if (req.params.fileId) itemId = req.params.fileId;
      else if (req.params.folderId) itemId = req.params.folderId;
      else if (itemType === 'WORKSPACE' && req.params.workspaceId) itemId = req.params.workspaceId;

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

      if (!itemName && action.includes('/upload')) {
        itemName = 'Uploaded File(s)';
      }

      const ipAddress = req.ip || req.connection.remoteAddress;
      const statusCode = res.statusCode;
      const userEmail = u.email || u.user?.email || null;

      await pool.query(`
        INSERT INTO audit_logs (workspace_id, auth_user_id, user_email, action, item_type, item_id, item_name, ip_address, status_code)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `, [workspaceId, authUserId, userEmail, action, itemType, itemId, itemName, ipAddress, statusCode]);
    } catch (err) {
      console.error('[Audit Log Error]', err);
    }
  });

  next();
}
