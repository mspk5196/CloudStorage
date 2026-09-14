import crypto from 'crypto';

/**
 * MSPK Email Client for Cloud Storage
 * Dispatches emails via Central Email Service with HMAC-SHA256 signing.
 * No external email libraries or direct DB couplings required.
 */
class EmailClient {
  constructor(config = {}) {
    this.baseUrl = config.baseUrl || process.env.MSPK_EMAIL_SERVICE_URL || 'http://localhost:8000/api/email-service';
    this.serviceKeyId = config.serviceKeyId || process.env.MSPK_EMAIL_SERVICE_KEY_ID || '';
    this.serviceKeySecret = config.serviceKeySecret || process.env.MSPK_EMAIL_SERVICE_KEY_SECRET || '';
    this.supportEmail = config.supportEmail || process.env.PRODUCT_SUPPORT_EMAIL || 'support.cloudstorage@mspkapps.in';
  }

  /**
   * Generates HMAC-SHA256 signature and sends authenticated request
   */
  async send({
    to,
    subject,
    html,
    fromName = 'MSPK Cloud Storage',
    smtpProfileName = 'support',
    parentRefId = null,
    threadId = null,
    metadata = {}
  }) {
    if (!this.serviceKeyId || !this.serviceKeySecret) {
      console.warn('[EmailClient] MSPK_EMAIL_SERVICE_KEY_ID or SECRET not set in environment.');
      return { success: false, message: 'Email Service credentials not configured' };
    }

    try {
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const payload = {
        to,
        subject,
        html,
        fromName,
        smtpProfileName,
        parentRefId,
        threadId,
        metadata
      };

      const bodyStr = JSON.stringify(payload);
      const bodyHash = crypto.createHash('sha256').update(bodyStr).digest('hex');
      const pathname = '/api/email-service/send';
      const message = `POST:${pathname}:${timestamp}:${bodyHash}`;
      const signature = crypto.createHmac('sha256', this.serviceKeySecret).update(message).digest('hex');

      const endpoint = `${this.baseUrl.replace(/\/+$/, '')}/send`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Service-Key': this.serviceKeyId,
          'X-Timestamp': timestamp,
          'X-Signature': signature
        },
        body: bodyStr
      });

      const data = await res.json();
      return data;
    } catch (err) {
      console.error('[EmailClient] Send email error:', err);
      return { success: false, message: err.message };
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
      smtpProfileName: 'support',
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
          You can reply to this email or check your dashboard at any time for updates.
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
      smtpProfileName: 'support',
      parentRefId: refId,
      threadId: threadId,
      metadata: { ticketId: ticket.id, authUserId: ticket.auth_user_id, event: 'user_ticket_ack' }
    });
  }

  /**
   * Workspace Member Invitation
   */
  async sendWorkspaceInvitation({ to, inviterName, workspaceName, inviteLink }) {
    const subject = `${inviterName} invited you to collaborate on "${workspaceName}"`;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b;">
        <h2 style="color: #0284c7;">Workspace Invitation</h2>
        <p style="font-size: 15px;"><strong>${inviterName}</strong> has invited you to join the workspace <strong>"${workspaceName}"</strong> on MSPK Cloud Storage.</p>
        <div style="margin: 28px 0;">
          <a href="${inviteLink}" style="background-color: #0284c7; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">
            Accept Invitation &rarr;
          </a>
        </div>
      </div>
    `;

    return this.send({
      to,
      subject,
      html,
      smtpProfileName: 'support',
      metadata: { workspaceName, event: 'workspace_invite' }
    });
  }
}

export const emailClient = new EmailClient();
export default emailClient;

