import path from 'path';
import fs from 'fs';
import SupportModel from '../models/SupportModel.js';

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
