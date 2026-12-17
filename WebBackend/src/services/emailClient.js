import { EmailClient as MspkEmailClient } from '@mspkapps/email-client';

/**
 * MSPK Email Client for Cloud Storage (MyStor)
 * Built on top of the official @mspkapps/email-client SDK.
 */
class EmailClient {
  constructor(config = {}) {
    this.baseUrl =
      (config.baseUrl ||
        process.env.MSPK_EMAIL_SERVICE_URL ||
        process.env.MSPK_EMAIL_API_URL ||
        'http://admin-backend:8000').replace(/\/api\/email-service\/?$/, '').replace(/\/+$/, '');
    this.serviceKeyId =
      config.serviceKeyId ||
      process.env.MSPK_EMAIL_SERVICE_KEY_ID ||
      process.env.MSPK_EMAIL_KEY_ID ||
      'esk_af1db0333837968b70a78e25da563a40';
    this.serviceKeySecret =
      config.serviceKeySecret ||
      process.env.MSPK_EMAIL_SERVICE_KEY_SECRET ||
      process.env.MSPK_EMAIL_KEY_SECRET ||
      'esks_b692efb4240c859225ddad571a3416624b0be4b6434be7d9aef03571f1ca8a41';
    this.supportEmail =
      config.supportEmail ||
      process.env.PRODUCT_SUPPORT_EMAIL ||
      'mystor@mspkapps.in';

    try {
      this.client = new MspkEmailClient({
        baseUrl: this.baseUrl,
        serviceKeyId: this.serviceKeyId,
        serviceKeySecret: this.serviceKeySecret
      });
    } catch (err) {
      console.warn('[EmailClient] @mspkapps/email-client init warning:', err.message);
      this.client = null;
    }
  }

  /**
   * Send authenticated request via @mspkapps/email-client SDK
   */
  async send({
    to,
    subject,
    html,
    fromName = 'MSPK Cloud Storage',
    smtpProfileName = 'default',
    parentRefId = null,
    threadId = null,
    metadata = {}
  }) {
    if (!this.client) {
      console.warn('[EmailClient] @mspkapps/email-client is not initialized.');
      return { success: false, message: 'Email client not initialized' };
    }

    try {
      const resp = await this.client.send({
        to: Array.isArray(to) ? to : [to],
        subject,
        html,
        fromName,
        smtpProfileName,
        parentRefId,
        threadId,
        metadata
      });

      return {
        success: resp?.success !== false,
        data: resp,
        refId: resp?.refId,
        threadId: resp?.threadId
      };
    } catch (err) {
      console.error('[EmailClient] Send email error:', err.message || err);
      return { success: false, message: err.message || err };
    }
  }

  /**
   * Notify Admin when a user opens a new ticket or submits feedback
   */
  async notifyAdminNewTicket(ticket) {
    const subject = `[New Support Ticket #${ticket.id}] ${ticket.subject}`;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b;">
        <div style="background-color: #0284c7; color: white; padding: 16px 20px; border-radius: 8px 8px 0 0;">
          <h2 style="margin: 0; font-size: 18px;">MSPK Cloud Storage — New Support Ticket</h2>
        </div>
        <div style="padding: 20px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 8px 8px;">
          <p style="font-size: 14px; margin-top: 0;"><strong>Category:</strong> ${ticket.category} | <strong>Priority:</strong> ${ticket.priority}</p>
          <p style="font-size: 14px;"><strong>From:</strong> ${ticket.user_name || 'User'} (${ticket.user_email || 'No email'})</p>
          <p style="font-size: 14px;"><strong>Subject:</strong> ${ticket.subject}</p>
          
          <div style="background-color: #f8fafc; border-left: 4px solid #0284c7; padding: 14px; margin: 16px 0; border-radius: 4px;">
            <p style="font-size: 14px; line-height: 1.6; margin: 0; white-space: pre-wrap;">${ticket.description}</p>
          </div>

          <p style="font-size: 12px; color: #64748b;">Ticket Reference: <strong>#${ticket.id}</strong></p>
        </div>
      </div>
    `;

    return this.send({
      to: this.supportEmail,
      subject,
      html,
      fromName: 'MSPK Cloud Storage',
      smtpProfileName: 'default',
      metadata: { ticketId: ticket.id, authUserId: ticket.auth_user_id, event: 'new_ticket_admin_alert' }
    });
  }

  /**
   * Send Ticket Confirmation / Acknowledgment receipt to User
   */
  async sendUserTicketAck(ticket, refId = null, threadId = null) {
    if (!ticket.user_email) return;

    const subject = `[Ticket Received] ${ticket.subject}`;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b;">
        <h2 style="color: #0284c7; margin-bottom: 8px;">We've Received Your Support Request</h2>
        <p style="font-size: 14px; color: #64748b; margin-top: 0;">Hello ${ticket.user_name || 'there'},</p>
        
        <p style="font-size: 14px; line-height: 1.6;">
          Thank you for reaching out to MSPK Cloud Storage Support. We have received your ticket and our team is reviewing it.
        </p>

        <div style="background-color: #f0f9ff; border: 1px solid #bae6fd; padding: 16px; margin: 20px 0; border-radius: 8px;">
          <p style="font-size: 14px; margin: 0 0 6px 0;"><strong>Subject:</strong> ${ticket.subject}</p>
          <p style="font-size: 14px; margin: 0 0 6px 0;"><strong>Category:</strong> ${ticket.category}</p>
          <p style="font-size: 13px; color: #0369a1; margin: 0;"><strong>Reference ID:</strong> ${refId || `#${ticket.id}`}</p>
        </div>

        <p style="font-size: 14px; line-height: 1.6;">
          Check your dashboard at any time for updates.
        </p>

        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
        <p style="font-size: 12px; color: #94a3b8;">
          MSPK Cloud Storage Support Team &bull; <a href="https://mspkapps.in" style="color: #0284c7;">mspkapps.in</a>
        </p>
      </div>
    `;

    return this.send({
      to: ticket.user_email,
      subject,
      html,
      fromName: 'MSPK Cloud Storage',
      smtpProfileName: 'default',
      parentRefId: refId,
      threadId: threadId,
      metadata: { ticketId: ticket.id, authUserId: ticket.auth_user_id, event: 'user_ticket_ack' }
    });
  }

  /**
   * Workspace Member Invitation
   */
  async sendWorkspaceInvitation({ to, inviterName, workspaceName, inviteLink }) {
    const subject = `${inviterName ? `${inviterName} invited you to join` : 'Workspace Invitation:'} ${workspaceName}`;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b;">
        <h2 style="color: #0284c7;">Workspace Invitation</h2>
        <p style="font-size: 15px;">You have been invited to join the workspace <strong>"${workspaceName}"</strong> on MSPK Cloud Storage.</p>
        <p style="font-size: 14px; color: #64748b;">Click the link below to verify your email and activate your workspace access:</p>
        <div style="margin: 28px 0;">
          <a href="${inviteLink}" style="background-color: #0284c7; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px; display: inline-block;">
            Accept Invitation &rarr;
          </a>
        </div>
        <p style="font-size: 13px; color: #94a3b8;">Or copy and paste this link: ${inviteLink}</p>
      </div>
    `;

    return this.send({
      to,
      subject,
      html,
      fromName: 'MSPK Cloud Storage',
      smtpProfileName: 'default',
      metadata: { workspaceName, event: 'workspace_invite' }
    });
  }

  /**
   * Workspace Deletion Security Code
   */
  async sendWorkspaceDeletionCode({ to, workspaceName, code }) {
    const subject = `Security Code: Workspace Deletion Request for "${workspaceName}"`;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b;">
        <h2 style="color: #ef4444;">Workspace Deletion Security Code</h2>
        <p style="font-size: 14px;">You requested to delete the workspace: <strong>${workspaceName}</strong>.</p>
        <p style="font-size: 14px;">Your 6-digit security verification code is:</p>
        <div style="background-color: #fef2f2; border: 1px solid #fecaca; padding: 16px; border-radius: 8px; margin: 16px 0; text-align: center;">
          <h1 style="letter-spacing: 6px; color: #ef4444; margin: 0;">${code}</h1>
        </div>
        <p style="font-size: 13px; color: #64748b;">This code is valid for 15 minutes. If you did not make this request, please secure your account immediately.</p>
      </div>
    `;

    return this.send({
      to,
      subject,
      html,
      fromName: 'MSPK Cloud Storage',
      smtpProfileName: 'default',
      metadata: { workspaceName, event: 'workspace_deletion_code' }
    });
  }

  /**
   * Workspace Ownership Transfer OTP (sent to current owner)
   */
  async sendWorkspaceTransferOtp({ to, workspaceName, targetEmail, code }) {
    const subject = `Security Code: Ownership Transfer for "${workspaceName}"`;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b;">
        <h2 style="color: #0284c7;">Workspace Ownership Transfer Verification</h2>
        <p style="font-size: 14px;">You requested to transfer ownership of <strong>${workspaceName}</strong> to <strong>${targetEmail}</strong>.</p>
        <p style="font-size: 14px;">Your 6-digit email verification OTP is:</p>
        <div style="background-color: #f0f9ff; border: 1px solid #bae6fd; padding: 16px; border-radius: 8px; margin: 16px 0; text-align: center;">
          <h1 style="letter-spacing: 6px; color: #0284c7; margin: 0;">${code}</h1>
        </div>
        <p style="font-size: 13px; color: #64748b;">This code is valid for 15 minutes. If you did not initiate this transfer, please secure your account immediately.</p>
      </div>
    `;

    return this.send({
      to,
      subject,
      html,
      fromName: 'MSPK Cloud Storage',
      smtpProfileName: 'default',
      metadata: { workspaceName, targetEmail, event: 'workspace_transfer_otp' }
    });
  }

  /**
   * Workspace Ownership Transfer Invitation (sent to new owner)
   */
  async sendWorkspaceTransferInvitation({ to, inviterName, workspaceName, transferLink }) {
    const subject = `Ownership Transfer Invitation: "${workspaceName}"`;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b;">
        <h2 style="color: #0284c7;">Workspace Ownership Transfer</h2>
        <p style="font-size: 15px;"><strong>${inviterName || 'The workspace owner'}</strong> has invited you to become the new owner of <strong>"${workspaceName}"</strong> on MyStor.</p>
        <p style="font-size: 14px; color: #64748b;">Click the button below to accept ownership of this workspace:</p>
        <div style="margin: 28px 0;">
          <a href="${transferLink}" style="background-color: #0284c7; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px; display: inline-block;">
            Accept Workspace Ownership &rarr;
          </a>
        </div>
        <p style="font-size: 13px; color: #94a3b8;">Or copy and paste this link: ${transferLink}</p>
      </div>
    `;

    return this.send({
      to,
      subject,
      html,
      fromName: 'MSPK Cloud Storage',
      smtpProfileName: 'default',
      metadata: { workspaceName, event: 'workspace_transfer_invite' }
    });
  }

  /**
   * File / Folder Share Access Notification (backwards-compatible wrapper)
   */
  async sendAccessNotification({ toEmail, itemName, itemType, accessLevel, shareUrl, grantedBy, workspaceName = null, fileSize = null, fileExtension = null, expiresAt = null, hasPassword = false }) {
    if (itemType === 'folder') {
      return this.sendFolderShareNotification({
        toEmail,
        folderName: itemName,
        workspaceName,
        accessLevel,
        expiresAt,
        hasPassword,
        shareUrl,
        grantedByName: grantedBy,
      });
    }
    return this.sendFileShareNotification({
      toEmail,
      fileName: itemName,
      fileExt: fileExtension,
      fileSize,
      workspaceName,
      accessLevel,
      expiresAt,
      hasPassword,
      shareUrl,
      grantedByName: grantedBy,
    });
  }

  _accessBadge(accessLevel) {
    const map = {
      READ: { label: 'Viewer — can view and download', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
      WRITE: { label: 'Editor — can view, upload, rename', bg: '#fffbeb', color: '#b45309', border: '#fde68a' },
      FULL: { label: 'Full Access — can manage and delete', bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' },
    };
    return map[accessLevel] || map.READ;
  }

  _formatBytes(bytes) {
    if (!bytes) return '';
    const k = 1024, s = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${s[i]}`;
  }

  async sendFileShareNotification({ toEmail, fileName, fileExt, fileSize, workspaceName, accessLevel, expiresAt, hasPassword, shareUrl, grantedByName }) {
    const badge = this._accessBadge(accessLevel);
    const sizeStr = fileSize ? this._formatBytes(fileSize) : '';
    const metaParts = [workspaceName, fileExt ? fileExt.toUpperCase() : null, sizeStr].filter(Boolean).join(' &bull; ');
    const expiryHtml = expiresAt ? `<p style="font-size:12px;color:#b45309;margin:8px 0 0;">&#9203; Access expires: ${new Date(expiresAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>` : '';
    const pwHtml = hasPassword ? `<p style="font-size:12px;color:#475569;margin:4px 0 0;">&#128274; Password required to open</p>` : '';

    const subject = `${grantedByName || 'Someone'} shared "${fileName}" with you on MSPK Cloud Storage`;
    const html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
        <div style="background:linear-gradient(135deg,#0284c7,#2563eb);color:#ffffff;padding:18px 24px;">
          <div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;opacity:0.85;">MSPK Cloud Storage</div>
          <h2 style="margin:4px 0 0;font-size:18px;font-weight:700;">File Shared With You</h2>
        </div>
        <div style="padding:24px;background:#ffffff;">
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px;margin-bottom:20px;">
            <div style="font-size:16px;font-weight:700;color:#0f172a;">&#128196; ${fileName}</div>
            ${metaParts ? `<div style="font-size:12px;color:#64748b;margin-top:4px;">${metaParts}</div>` : ''}
            <div style="margin-top:10px;">
              <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;background:${badge.bg};color:${badge.color};border:1px solid ${badge.border};">
                ${badge.label}
              </span>
            </div>
            ${expiryHtml}
            ${pwHtml}
          </div>
          <p style="font-size:14px;color:#334155;line-height:1.5;margin:0 0 20px;">
            <strong>${grantedByName || 'A teammate'}</strong> shared this file with you.
          </p>
          <div style="text-align:center;margin:24px 0;">
            <a href="${shareUrl}" style="display:inline-block;padding:12px 28px;background:#0284c7;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
              Open File &rarr;
            </a>
          </div>
          <hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0;" />
          <p style="color:#94a3b8;font-size:12px;margin:0;word-break:break-all;">
            Can't click? Copy this link: ${shareUrl}
          </p>
        </div>
      </div>
    `;
    return this.send({
      to: toEmail,
      subject,
      html,
      fromName: 'MSPK Cloud Storage',
      smtpProfileName: 'default',
      metadata: { itemName: fileName, itemType: 'file', accessLevel, event: 'share_access_notification' },
    });
  }

  async sendFolderShareNotification({ toEmail, folderName, workspaceName, accessLevel, expiresAt, hasPassword, shareUrl, grantedByName }) {
    const badge = this._accessBadge(accessLevel);
    const expiryHtml = expiresAt ? `<p style="font-size:12px;color:#b45309;margin:8px 0 0;">&#9203; Access expires: ${new Date(expiresAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>` : '';
    const pwHtml = hasPassword ? `<p style="font-size:12px;color:#475569;margin:4px 0 0;">&#128274; Password required to open</p>` : '';

    const subject = `${grantedByName || 'Someone'} shared folder "${folderName}" with you on MSPK Cloud Storage`;
    const html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
        <div style="background:linear-gradient(135deg,#0284c7,#2563eb);color:#ffffff;padding:18px 24px;">
          <div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;opacity:0.85;">MSPK Cloud Storage</div>
          <h2 style="margin:4px 0 0;font-size:18px;font-weight:700;">Folder Shared With You</h2>
        </div>
        <div style="padding:24px;background:#ffffff;">
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px;margin-bottom:20px;">
            <div style="font-size:16px;font-weight:700;color:#0f172a;">&#128193; ${folderName}</div>
            ${workspaceName ? `<div style="font-size:12px;color:#64748b;margin-top:4px;">Workspace: ${workspaceName}</div>` : ''}
            <div style="margin-top:10px;">
              <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;background:${badge.bg};color:${badge.color};border:1px solid ${badge.border};">
                ${badge.label}
              </span>
            </div>
            ${expiryHtml}
            ${pwHtml}
          </div>
          <p style="font-size:14px;color:#334155;line-height:1.5;margin:0 0 20px;">
            <strong>${grantedByName || 'A teammate'}</strong> shared this folder with you.
          </p>
          <div style="text-align:center;margin:24px 0;">
            <a href="${shareUrl}" style="display:inline-block;padding:12px 28px;background:#0284c7;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
              Open Folder &rarr;
            </a>
          </div>
          <hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0;" />
          <p style="color:#94a3b8;font-size:12px;margin:0;word-break:break-all;">
            Can't click? Copy this link: ${shareUrl}
          </p>
        </div>
      </div>
    `;
    return this.send({
      to: toEmail,
      subject,
      html,
      fromName: 'MSPK Cloud Storage',
      smtpProfileName: 'default',
      metadata: { itemName: folderName, itemType: 'folder', accessLevel, event: 'share_access_notification' },
    });
  }

  async sendGroupShareNotification({ toEmail, groupName, itemName, itemType, workspaceName, accessLevel, shareUrl }) {
    const badge = this._accessBadge(accessLevel);
    const subject = `Group "${groupName}" was granted access to "${itemName}"`;
    const html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
        <div style="background:linear-gradient(135deg,#0284c7,#2563eb);color:#ffffff;padding:18px 24px;">
          <div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;opacity:0.85;">MSPK Cloud Storage</div>
          <h2 style="margin:4px 0 0;font-size:18px;font-weight:700;">Group Access Granted</h2>
        </div>
        <div style="padding:24px;background:#ffffff;">
          <p style="font-size:14px;color:#334155;">Your group <strong>${groupName}</strong> in <strong>${workspaceName || 'Workspace'}</strong> now has access to the ${itemType} <strong>"${itemName}"</strong>.</p>
          <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;background:${badge.bg};color:${badge.color};border:1px solid ${badge.border};">
            ${badge.label}
          </span>
          <div style="text-align:center;margin:24px 0;">
            <a href="${shareUrl}" style="display:inline-block;padding:12px 28px;background:#0284c7;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
              Open ${itemType} &rarr;
            </a>
          </div>
        </div>
      </div>
    `;
    return this.send({ to: toEmail, subject, html, fromName: 'MSPK Cloud Storage', smtpProfileName: 'default' });
  }

  async sendAccessRevokedNotification({ toEmail, itemName, itemType, workspaceName, revokedByName }) {
    const subject = `Access revoked for "${itemName}" on MSPK Cloud Storage`;
    const html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
        <div style="background:#334155;color:#ffffff;padding:18px 24px;">
          <h2 style="margin:0;font-size:18px;font-weight:700;">Access Revoked</h2>
        </div>
        <div style="padding:24px;background:#ffffff;">
          <p style="font-size:14px;color:#334155;">Your access to the ${itemType} <strong>"${itemName}"</strong>${workspaceName ? ` in <strong>${workspaceName}</strong>` : ''} was revoked by ${revokedByName || 'an administrator'}.</p>
        </div>
      </div>
    `;
    return this.send({ to: toEmail, subject, html, fromName: 'MSPK Cloud Storage', smtpProfileName: 'default' });
  }

  /**
   * Secondary Email OTP / Verification
   */
  async sendSecondaryEmailVerification({ toEmail, verificationLink }) {
    const subject = 'Verify your secondary email for MSPK Cloud Storage';
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 20px; color: #1e293b; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0284c7;">Verify Your Secondary Email</h2>
        <p style="font-size: 14px;">You recently added or updated your secondary email on MSPK Cloud Storage.</p>
        <p style="font-size: 14px;">Please click the button below to verify this email address:</p>
        <div style="margin: 28px 0;">
          <a href="${verificationLink}" style="background-color: #0284c7; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">
            Verify Email &rarr;
          </a>
        </div>
        <p style="color: #94a3b8; font-size: 12px;">Or copy and paste this link into your browser: ${verificationLink}</p>
      </div>
    `;

    return this.send({
      to: toEmail,
      subject,
      html,
      fromName: 'MSPK Cloud Storage',
      smtpProfileName: 'default',
      metadata: { event: 'secondary_email_verification' }
    });
  }

  /**
   * Secondary Email Verified Acknowledgment
   */
  async sendSecondaryEmailVerifiedAck({ toEmail }) {
    const subject = 'Secondary Email Verified Successfully — MSPK Cloud Storage';
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 20px; color: #1e293b; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #10b981;">Verification Successful!</h2>
        <p style="font-size: 14px;">Your secondary email (<strong>${toEmail}</strong>) has been successfully verified for your MSPK Cloud Storage account.</p>
        <p style="font-size: 14px;">You will now receive security notifications and verification codes at this address.</p>
      </div>
    `;

    return this.send({
      to: toEmail,
      subject,
      html,
      fromName: 'MSPK Cloud Storage',
      smtpProfileName: 'default',
      metadata: { event: 'secondary_email_verified' }
    });
  }

  /**
   * Profile Updated Security Notification
   */
  async sendProfileUpdatedNotification({ toEmail, changedFields = [] }) {
    const subject = 'Profile Details Updated — MyStor';
    const fieldsList = changedFields.length > 0
      ? changedFields.map((f) => `<li style="margin-bottom:4px;">${f}</li>`).join('')
      : '<li>Account profile details</li>';
    return this.send({
      to: toEmail,
      subject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #0284c7; margin-top: 0;">Profile Details Updated</h2>
          <p style="font-size: 14px; color: #334155;">The following profile information on your MyStor account was recently updated:</p>
          <ul style="font-size: 14px; color: #0f172a; padding-left: 20px;">
            ${fieldsList}
          </ul>
          <p style="font-size: 13px; color: #64748b;">If you did not make this change, please reset your password and review your 2FA settings immediately.</p>
        </div>
      `,
      metadata: { event: 'profile_updated' }
    });
  }
}

export const emailClient = new EmailClient();
export default emailClient;
