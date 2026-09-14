import path from 'path';
import fs from 'fs';
import SupportModel from '../models/SupportModel.js';
import emailClient from '../services/emailClient.js';

function getAuthUserId(req) {
  const u = req.user;
  if (!u) return null;
  return u.userId
      || u.auth_user_id
      || u.id
      || u.user_id
      || u.sub
      || u.user?.id
      || u.user?.userId
      || u.user?.sub;
}

function getUserEmail(req) {
  const u = req.user;
  if (!u) return null;
  return u.email || u.user?.email || null;
}

function getUserName(req) {
  const u = req.user;
  if (!u) return null;
  return u.name || u.user?.name || u.username || u.user?.username || null;
}

export const submitFeedback = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    if (!authUserId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const {
      category = 'GENERAL',
      priority = 'NORMAL',
      subject,
      description,
      workspaceId,
      systemInfo,
    } = req.body;

    if (!subject || !subject.trim()) {
      return res.status(400).json({ success: false, message: 'Subject is required' });
    }
    if (!description || !description.trim()) {
      return res.status(400).json({ success: false, message: 'Description is required' });
    }

    let attachmentPath = null;
    let attachmentName = null;
    let attachmentSize = null;
    let attachmentMime = null;

    if (req.file) {
      attachmentPath = req.file.path;
      attachmentName = req.file.originalname;
      attachmentSize = req.file.size;
      attachmentMime = req.file.mimetype;
    }

    let parsedSystemInfo = null;
    if (systemInfo) {
      try {
        parsedSystemInfo = typeof systemInfo === 'string' ? JSON.parse(systemInfo) : systemInfo;
      } catch {
        parsedSystemInfo = { raw: systemInfo };
      }
    }

    // 1. Create ticket in DB
    const ticket = await SupportModel.createTicket({
      authUserId,
      userEmail: getUserEmail(req),
      userName: getUserName(req),
      category: category.trim(),
      priority: priority.trim(),
      subject: subject.trim(),
      description: description.trim(),
      workspaceId: workspaceId ? parseInt(workspaceId) : null,
      attachmentPath,
      attachmentName,
      attachmentSize,
      attachmentMime,
      systemInfo: parsedSystemInfo,
    });

    // 2. Dispatch email notification to Product Support Email via Central Email Service
    try {
      const emailResult = await emailClient.notifyAdminNewTicket(ticket);
      if (emailResult && emailResult.refId) {
        // Send user acknowledgment receipt with Ref ID
        await emailClient.sendUserTicketAck(ticket, emailResult.refId, emailResult.threadId);
        
        // Save ref_id & thread_id in DB
        ticket.ref_id = emailResult.refId;
        ticket.thread_id = emailResult.threadId;
        await SupportModel.updateTicketStatus(ticket.id, ticket.status || 'OPEN');
      }
    } catch (mailErr) {
      console.warn('[SupportController] Email dispatch warning:', mailErr.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Your feedback / ticket has been submitted successfully.',
      data: ticket,
    });
  } catch (err) {
    console.error('[SupportController] submitFeedback error:', err);
    return res.status(500).json({ success: false, message: 'Failed to submit feedback.' });
  }
};

export const getUserTickets = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    if (!authUserId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const tickets = await SupportModel.getTicketsByUser(authUserId);
    return res.json({ success: true, data: tickets });
  } catch (err) {
    console.error('[SupportController] getUserTickets error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch tickets.' });
  }
};

export const getTicketThread = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    if (!authUserId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const ticket = await SupportModel.getTicketById(req.params.ticketId);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    if (ticket.auth_user_id !== authUserId) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const messages = await SupportModel.getTicketMessages(ticket.id);
    return res.json({
      success: true,
      data: {
        ticket,
        messages
      }
    });
  } catch (err) {
    console.error('[SupportController] getTicketThread error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch ticket thread' });
  }
};

export const replyToTicket = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    if (!authUserId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Message cannot be empty' });
    }

    const ticket = await SupportModel.getTicketById(req.params.ticketId);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    if (ticket.auth_user_id !== authUserId) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    let attachments = [];
    if (req.file) {
      attachments.push({
        path: req.file.path,
        name: req.file.originalname,
        size: req.file.size,
        mime: req.file.mimetype
      });
    }

    // 1. Insert message
    const newMsg = await SupportModel.addTicketMessage({
      ticketId: ticket.id,
      senderType: 'USER',
      senderId: authUserId,
      senderName: getUserName(req),
      senderEmail: getUserEmail(req),
      message: message.trim(),
      attachments
    });

    // 2. Notify Support Team via Email Service
    try {
      const emailSubject = `Re: [Ticket #${ticket.id}] ${ticket.subject}`;
      const emailHtml = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b;">
          <h3 style="color: #0284c7;">New User Reply on Ticket #${ticket.id}</h3>
          <p style="font-size: 14px;"><strong>From:</strong> ${getUserName(req)} (${getUserEmail(req)})</p>
          <div style="background-color: #f8fafc; border-left: 4px solid #0284c7; padding: 14px; margin: 16px 0;">
            <p style="font-size: 14px; white-space: pre-wrap; margin: 0;">${message.trim()}</p>
          </div>
          ${attachments.length > 0 ? `<p style="font-size: 13px; color: #0284c7;">📎 Attached: <strong>${attachments[0].name}</strong></p>` : ''}
        </div>
      `;

      await emailClient.send({
        to: emailClient.supportEmail,
        subject: emailSubject,
        html: emailHtml,
        smtpProfileName: 'support',
        parentRefId: ticket.ref_id,
        threadId: ticket.thread_id,
        metadata: { ticketId: ticket.id, authUserId, event: 'user_reply' }
      });
    } catch (mailErr) {
      console.warn('[SupportController] Reply email dispatch warning:', mailErr.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Reply sent successfully',
      data: newMsg
    });
  } catch (err) {
    console.error('[SupportController] replyToTicket error:', err);
    return res.status(500).json({ success: false, message: 'Failed to post reply' });
  }
};

export const downloadAttachment = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    if (!authUserId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const ticket = await SupportModel.getTicketById(req.params.ticketId);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    // Only allow owner of ticket to download attachment
    if (ticket.auth_user_id !== authUserId) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    if (!ticket.attachment_path || !fs.existsSync(ticket.attachment_path)) {
      return res.status(404).json({ success: false, message: 'Attachment file not found' });
    }

    res.setHeader('Content-Type', ticket.attachment_mime || 'application/octet-stream');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
    return res.download(ticket.attachment_path, ticket.attachment_name || 'attachment');
  } catch (err) {
    console.error('[SupportController] downloadAttachment error:', err);
    return res.status(500).json({ success: false, message: 'Failed to download attachment.' });
  }
};

export const downloadMessageAttachment = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    if (!authUserId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const { messageId } = req.params;
    const pool = (await import('../config/db.js')).default;
    const { rows } = await pool.query(
      `SELECT m.*, t.auth_user_id FROM feedback_ticket_messages m
       JOIN feedback_tickets t ON t.id = m.ticket_id
       WHERE m.id = $1`,
      [messageId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }

    const msg = rows[0];
    if (msg.auth_user_id !== authUserId) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const attachments = typeof msg.attachments === 'string' ? JSON.parse(msg.attachments) : (msg.attachments || []);
    if (!attachments || attachments.length === 0 || !attachments[0].path || !fs.existsSync(attachments[0].path)) {
      return res.status(404).json({ success: false, message: 'Attachment file not found' });
    }

    const att = attachments[0];
    res.setHeader('Content-Type', att.mime || 'application/octet-stream');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
    return res.download(att.path, att.name || 'attachment');
  } catch (err) {
    console.error('[SupportController] downloadMessageAttachment error:', err);
    return res.status(500).json({ success: false, message: 'Failed to download attachment' });
  }
};

