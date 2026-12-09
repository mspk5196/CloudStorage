import pool from '../config/db.js';
import { WorkspaceModel } from './WorkspaceModel.js';
import { FolderModel } from './FolderModel.js';

export const ACLModel = {
  /**
   * Get all ACL entries for a specific folder.
   * Includes a summary of who granted access (for admin UI).
   */
  async getForFolder(folderId) {
    const { rows: rows } = await pool.query(`
      SELECT fa.*, COALESCE(fa.email, fa.auth_user_id) as grantee_email
      FROM folder_acl fa
      WHERE fa.folder_id = $1
      ORDER BY fa.created_at ASC
    `, [folderId]);
    return rows;
  },

  /**
   * Set access for a member on a folder (upsert).
   * @param {number} folderId
   * @param {number} workspaceId
   * @param {string} authUserId      — the member being granted access
   * @param {'READ'|'WRITE'|'FULL'} accessLevel
   * @param {number|null} storageLimitBytes — null = unlimited
   * @param {string} grantedBy       — admin's auth_user_id
   */
  async setAccess(folderId, workspaceId, authUserId, accessLevel, storageLimitBytes, grantedBy) {
    await pool.query(`
      INSERT INTO folder_acl (folder_id, workspace_id, auth_user_id, access_level, storage_limit_bytes, granted_by)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (folder_id, auth_user_id) DO UPDATE SET
        access_level        = EXCLUDED.access_level,
        storage_limit_bytes = EXCLUDED.storage_limit_bytes,
        granted_by          = EXCLUDED.granted_by,
        updated_at          = CURRENT_TIMESTAMP RETURNING id
    `, [folderId, workspaceId, authUserId, accessLevel, storageLimitBytes ?? null, grantedBy]);
  },

  /** Revoke a member's access to a folder */
  async revokeAccess(folderId, authUserId) {
    const result = await pool.query(`
      DELETE FROM folder_acl WHERE folder_id = $1 AND auth_user_id = $2
    `, [folderId, authUserId]);
    return result.rowCount > 0;
  },

  // ---------------- FILE ACL ---------------- //
  async getForFile(fileId) {
    const { rows } = await pool.query(`
      SELECT fa.*, COALESCE(fa.email, fa.auth_user_id) as grantee_email
      FROM file_acl fa
      WHERE fa.file_id = $1
      ORDER BY fa.created_at ASC
    `, [fileId]);
    return rows;
  },

  async setFileAccess(fileId, workspaceId, authUserId, accessLevel) {
    await pool.query(`
      INSERT INTO file_acl (file_id, workspace_id, auth_user_id, access_level)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (file_id, auth_user_id) DO UPDATE SET
        access_level = EXCLUDED.access_level
    `, [fileId, workspaceId, authUserId, accessLevel]);
  },

  async revokeFileAccess(fileId, authUserId) {
    const result = await pool.query(`
      DELETE FROM file_acl WHERE file_id = $1 AND auth_user_id = $2
    `, [fileId, authUserId]);
    return result.rowCount > 0;
  },

  async checkFileAccess(fileId, authUserId, userEmail, requiredLevel) {
    const levelRank = { READ: 1, WRITE: 2, FULL: 3 };
    const required  = levelRank[requiredLevel] || 1;
    const uid = authUserId ? String(authUserId) : '';
    const email = userEmail ? String(userEmail).trim() : '';

    const { rows: [row] } = await pool.query(`
      SELECT * FROM file_acl
      WHERE file_id = $1
        AND (
          ($2 <> '' AND (auth_user_id = $2 OR lower(auth_user_id) = lower($2)))
          OR ($3 <> '' AND lower(email) = lower($3))
        )
        AND (expires_at IS NULL OR expires_at > NOW())
      LIMIT 1
    `, [fileId, uid, email]);

    if (!row) return null;
    if (row.access_level === 'DENY') return { ...row, denied: true };
    const granted = levelRank[row.access_level] || 0;
    return granted >= required ? row : null;
  },
  // ------------------------------------------ //

  /**
   * Check if a user has at least the required access level on a folder.
   * Workspace owners always pass (handled at route level).
   * Returns the ACL row, { denied: true } for DENY, or null if no access.
   */
  async checkAccess(folderId, authUserId, userEmail, requiredLevel) {
    const levelRank = { READ: 1, WRITE: 2, FULL: 3 };
    const required  = levelRank[requiredLevel] || 1;
    const uid = authUserId ? String(authUserId) : '';
    const email = userEmail ? String(userEmail).trim() : '';

    const { rows: [row] } = await pool.query(`
      SELECT * FROM folder_acl
      WHERE folder_id = $1
        AND (
          ($2 <> '' AND (auth_user_id = $2 OR lower(auth_user_id) = lower($2)))
          OR ($3 <> '' AND lower(email) = lower($3))
        )
        AND (expires_at IS NULL OR expires_at > NOW())
      LIMIT 1
    `, [folderId, uid, email]);

    if (!row) return null;
    if (row.access_level === 'DENY') return { ...row, denied: true };
    const granted = levelRank[row.access_level] || 0;
    return granted >= required ? row : null;
  },

  /**
   * Check group-level ACL for a user on a folder or file.
   * Returns 'GRANTED' | 'DENIED' | 'NONE'
   */
  async checkGroupAccess(itemType, itemId, authUserId, userEmail, requiredLevel) {
    const levelRank = { READ: 1, WRITE: 2, FULL: 3 };
    const required = levelRank[requiredLevel] || 1;
    const uid = authUserId ? String(authUserId) : '';
    const email = userEmail ? String(userEmail).trim() : '';
    if (!uid && !email) return 'NONE';

    const table = itemType === 'file' ? 'group_file_acl' : 'group_folder_acl';
    const col = itemType === 'file' ? 'file_id' : 'folder_id';

    const { rows } = await pool.query(`
      SELECT ga.access_level
      FROM ${table} ga
      JOIN workspace_group_members wgm ON wgm.group_id = ga.group_id
      WHERE ga.${col} = $1
        AND (
          ($2 <> '' AND (wgm.auth_user_id = $2 OR lower(wgm.auth_user_id) = lower($2)))
          OR ($3 <> '' AND lower(wgm.email) = lower($3))
        )
        AND (ga.expires_at IS NULL OR ga.expires_at > NOW())
        AND (wgm.expires_at IS NULL OR wgm.expires_at > NOW())
    `, [itemId, uid, email]);

    if (rows.length === 0) return 'NONE';
    if (rows.some(r => r.access_level === 'DENY')) return 'DENIED';
    const maxRank = Math.max(...rows.map(r => levelRank[r.access_level] || 0));
    return maxRank >= required ? 'GRANTED' : 'DENIED';
  },

  /**
   * Walk up the folder tree to find the closest owning group (for isolated group folders/subgroups).
   * Returns groupId (integer) or null if the folder is a normal workspace folder.
   */
  async getOwningGroupId(folderId) {
    let currentId = folderId;
    let depth = 0;
    while (currentId && depth < 50) {
      const { rows: [row] } = await pool.query(
        'SELECT parent_folder_id, owner_group_id FROM folders WHERE id = $1',
        [currentId]
      );
      if (!row) return null;
      if (row.owner_group_id) return row.owner_group_id;
      currentId = row.parent_folder_id;
      depth++;
    }
    return null;
  },

  /**
   * Check access with inheritance.
   * Resolution order:
   * 0. If folder belongs to an isolated group (owner_group_id), ONLY members of that exact group
   *    (GROUP_ADMIN = FULL, MEMBER = explicit/group ACL or READ) can access it — NOT workspace owner/admin/direct members.
   * 1. Workspace owner -> FULL (for non-group folders)
   * 2. Walk up folder tree:
   *    - User explicit DENY -> false
   *    - User explicit grant -> true (or false if lower than required)
   *    - Group explicit DENY -> false
   *    - Group explicit grant (highest across groups) -> true (or false if lower)
   * 3. Fallback to base workspace role capabilities / name.
   */
  async checkInheritedAccess(folderId, workspaceId, authUserId, userEmail, requiredLevel) {
    const levelRank = { READ: 1, WRITE: 2, FULL: 3 };
    const required = levelRank[requiredLevel] || 1;
    const uid = authUserId ? String(authUserId) : '';
    const email = userEmail ? String(userEmail).trim() : '';

    // 0. Strict Group Isolation check
    if (folderId) {
      const owningGroupId = await this.getOwningGroupId(folderId);
      if (owningGroupId) {
        const { rows: [gm] } = await pool.query(`
          SELECT role FROM workspace_group_members
          WHERE group_id = $1
            AND (
              ($2 <> '' AND (auth_user_id = $2 OR lower(auth_user_id) = lower($2)))
              OR ($3 <> '' AND lower(email) = lower($3))
            )
            AND (expires_at IS NULL OR expires_at > NOW())
          LIMIT 1
        `, [owningGroupId, uid, email]);
        if (!gm) return false; // Blocked even for workspace owner/admin & parent group members
        if (gm.role === 'GROUP_ADMIN') return true;

        // Check explicit user ACL or group ACL on folder tree up to group root
        let cur = folderId;
        while (cur) {
          const explicit = await this.checkAccess(cur, uid, email, requiredLevel);
          if (explicit?.denied) return false;
          if (explicit) return true;
          const groupStatus = await this.checkGroupAccess('folder', cur, uid, email, requiredLevel);
          if (groupStatus === 'DENIED') return false;
          if (groupStatus === 'GRANTED') return true;
          const { rows: [f] } = await pool.query('SELECT parent_folder_id, owner_group_id FROM folders WHERE id = $1', [cur]);
          if (!f || f.owner_group_id === owningGroupId) break;
          cur = f.parent_folder_id;
        }
        // Group MEMBER default inside their own group is READ
        return 1 >= required;
      }
    }

    // Check if they are a workspace member and if their status is INACTIVE or expired
    if (uid || email) {
      const { rows: [memberStatus] } = await pool.query(`
        SELECT status, expires_at FROM workspace_members
        WHERE workspace_id = $1
          AND (
            ($2 <> '' AND (auth_user_id = $2 OR lower(auth_user_id) = lower($2)))
            OR ($3 <> '' AND lower(email) = lower($3))
          )
        LIMIT 1
      `, [workspaceId, uid, email]);
      if (memberStatus) {
        if (memberStatus.status === 'INACTIVE') return false;
        if (memberStatus.expires_at && new Date(memberStatus.expires_at).getTime() <= Date.now()) return false;
      }
    }

    // 1. Check if workspace owner
    const { rows: [ws] } = await pool.query('SELECT owner_auth_user_id FROM workspaces WHERE id = $1', [workspaceId]);
    if (!ws) return false;
    if (ws.owner_auth_user_id === uid) return true;

    // 2. Walk up the folder tree
    let currentId = folderId;
    while (currentId) {
      // User explicit ACL
      const explicit = await this.checkAccess(currentId, uid, email, requiredLevel);
      if (explicit?.denied) return false;
      if (explicit) return true;

      const { rows: [userRow] } = await pool.query(`
        SELECT access_level FROM folder_acl
        WHERE folder_id = $1
          AND (
            ($2 <> '' AND (auth_user_id = $2 OR lower(auth_user_id) = lower($2)))
            OR ($3 <> '' AND lower(email) = lower($3))
          )
          AND (expires_at IS NULL OR expires_at > NOW())
        LIMIT 1
      `, [currentId, uid, email]);
      if (userRow) return false;

      // Group ACL on this folder
      const groupStatus = await this.checkGroupAccess('folder', currentId, uid, email, requiredLevel);
      if (groupStatus === 'DENIED') return false;
      if (groupStatus === 'GRANTED') return true;

      // Move up to parent
      const { rows: [folder] } = await pool.query('SELECT parent_folder_id FROM folders WHERE id = $1', [currentId]);
      if (!folder) break;
      currentId = folder.parent_folder_id;
    }

    // 3. Fallback to base workspace role if no explicit folder ACL was found
    const { rows: [member] } = await pool.query(`
      SELECT r.name as role_name, r.capabilities
      FROM workspace_members wm
      JOIN roles r ON r.id = wm.role_id
      WHERE wm.workspace_id = $1
        AND (
          ($2 <> '' AND (wm.auth_user_id = $2 OR lower(wm.auth_user_id) = lower($2)))
          OR ($3 <> '' AND lower(wm.email) = lower($3))
        )
        AND wm.status = 'ACTIVE'
        AND (wm.expires_at IS NULL OR wm.expires_at > NOW())
      LIMIT 1
    `, [workspaceId, uid, email]);

    if (!member || !member.role_name) return false;

    let caps = member.capabilities;
    if (typeof caps === 'string') {
      try { caps = JSON.parse(caps); } catch (_) { caps = null; }
    }

    let baseLevel = 0;
    if (caps && typeof caps === 'object') {
      if (caps.FILES_DELETE || caps.MEMBERS_MANAGE) baseLevel = 3;
      else if (caps.FILES_UPLOAD || caps.FOLDERS_CREATE) baseLevel = 2;
      else if (member.role_name.toLowerCase().includes('restricted')) baseLevel = 0;
      else baseLevel = 1;
    } else {
      const roleName = member.role_name.toLowerCase();
      if (roleName.includes('restricted')) baseLevel = 0;
      else if (roleName.includes('viewer')) baseLevel = 1;
      else if (roleName.includes('editor')) baseLevel = 2;
      else if (roleName.includes('admin') || roleName.includes('owner')) baseLevel = 3;
      else baseLevel = 1;
    }

    return baseLevel >= required;
  },

  async checkFileInheritedAccess(fileId, folderId, workspaceId, authUserId, userEmail, requiredLevel) {
    const uid = authUserId ? String(authUserId) : '';
    const email = userEmail ? String(userEmail).trim() : '';

    // 0. If file is inside an isolated group folder, enforce strict group isolation
    if (folderId) {
      const owningGroupId = await this.getOwningGroupId(folderId);
      if (owningGroupId) {
        const explicitFile = await this.checkFileAccess(fileId, uid, email, requiredLevel);
        if (explicitFile?.denied) return false;
        if (explicitFile) return true;
        return await this.checkInheritedAccess(folderId, workspaceId, uid, email, requiredLevel);
      }
    }

    // 1. Check workspace owner
    const { rows: [ws] } = await pool.query('SELECT owner_auth_user_id FROM workspaces WHERE id = $1', [workspaceId]);
    if (!ws) return false;
    if (ws.owner_auth_user_id === uid) return true;

    // 2. Check explicit file ACL
    const explicitFile = await this.checkFileAccess(fileId, uid, email, requiredLevel);
    if (explicitFile?.denied) return false;
    if (explicitFile) return true;

    const { rows: [row] } = await pool.query(`
      SELECT access_level FROM file_acl
      WHERE file_id = $1
        AND (
          ($2 <> '' AND (auth_user_id = $2 OR lower(auth_user_id) = lower($2)))
          OR ($3 <> '' AND lower(email) = lower($3))
        )
        AND (expires_at IS NULL OR expires_at > NOW())
      LIMIT 1
    `, [fileId, uid, email]);
    if (row) return false;

    // 3. Check group file ACL
    const groupFileStatus = await this.checkGroupAccess('file', fileId, uid, email, requiredLevel);
    if (groupFileStatus === 'DENIED') return false;
    if (groupFileStatus === 'GRANTED') return true;

    // 4. Fallback to folder inheritance
    return await this.checkInheritedAccess(folderId, workspaceId, uid, email, requiredLevel);
  },

  /**
   * Get effective storage limit for a user in a workspace (and optionally folder).
   * Returns null if unlimited.
   */
  async getEffectiveStorageLimit(folderId, workspaceId, authUserId) {
    if (folderId) {
      const { rows: [acl] } = await pool.query(
        'SELECT storage_limit_bytes FROM folder_acl WHERE folder_id = $1 AND auth_user_id = $2',
        [folderId, authUserId]
      );
      if (acl && acl.storage_limit_bytes !== null && acl.storage_limit_bytes !== undefined) {
        return parseInt(acl.storage_limit_bytes);
      }
    }

    const { rows: [member] } = await pool.query(
      'SELECT storage_limit_bytes FROM workspace_members WHERE workspace_id = $1 AND auth_user_id = $2',
      [workspaceId, authUserId]
    );
    if (member && member.storage_limit_bytes !== null && member.storage_limit_bytes !== undefined) {
      return parseInt(member.storage_limit_bytes);
    }

    // Fallback: check if member has a group-level storage limit in this workspace
    const { rows: groupLimits } = await pool.query(`
      SELECT wgm.storage_limit_bytes
      FROM workspace_group_members wgm
      JOIN workspace_groups wg ON wg.id = wgm.group_id
      WHERE wg.workspace_id = $1 AND wgm.auth_user_id = $2
        AND wgm.storage_limit_bytes IS NOT NULL
        AND (wgm.expires_at IS NULL OR wgm.expires_at > NOW())
    `, [workspaceId, authUserId]);
    if (groupLimits.length > 0) {
      return Math.max(...groupLimits.map(g => parseInt(g.storage_limit_bytes)));
    }

    return null;
  }
};
