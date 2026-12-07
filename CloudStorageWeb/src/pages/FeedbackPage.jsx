import { useState, useEffect, useRef } from 'react';
import AppLayout from '../components/layout/AppLayout.jsx';
import api from '../api/auth.js';
import { workspacesApi } from '../api/workspaces.js';
import { useAuth } from '../context/AuthContext.jsx';
import {
  Tabs,
  Card,
  Button,
  IconButton,
  FormField,
  Input,
  Select,
  Textarea,
  Checkbox,
  StatusPill,
  EmptyState,
  Modal,
} from '../components/ui/index.js';

function formatBytes(bytes) {
  if (!+bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

const MessageSquareIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
);

const PaperclipIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
  </svg>
);

const TrashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
  </svg>
);

const DownloadIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);

const CheckCircleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="text-pill-success-text shrink-0">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
  </svg>
);

export default function FeedbackPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('submit');
  const [workspaces, setWorkspaces] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  const [category, setCategory] = useState('BUG_REPORT');
  const [priority, setPriority] = useState('NORMAL');
  const [workspaceId, setWorkspaceId] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [includeDiagnostics, setIncludeDiagnostics] = useState(true);
  const [attachment, setAttachment] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(null);
  const [submitError, setSubmitError] = useState('');

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [threadMessages, setThreadMessages] = useState([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [replyMessage, setReplyMessage] = useState('');
  const [threadAttachment, setThreadAttachment] = useState(null);
  const [sendingReply, setSendingReply] = useState(false);
  const [replyError, setReplyError] = useState('');

  const fileInputRef = useRef(null);
  const threadFileInputRef = useRef(null);

  useEffect(() => {
    workspacesApi.getAll()
      .then(res => setWorkspaces(res.data?.data || []))
      .catch(() => setWorkspaces([]));
  }, []);

  useEffect(() => {
    if (activeTab === 'history') {
      fetchTickets();
    }
  }, [activeTab]);

  const fetchTickets = async () => {
    setLoadingTickets(true);
    try {
      const res = await api.get('/support/feedback');
      setTickets(res.data?.data || []);
    } catch {
      setTickets([]);
    } finally {
      setLoadingTickets(false);
    }
  };

  const openThreadModal = async (ticket) => {
    setSelectedTicket(ticket);
    setThreadMessages([]);
    setReplyMessage('');
    setThreadAttachment(null);
    if (threadFileInputRef.current) threadFileInputRef.current.value = '';
    setReplyError('');
    setLoadingThread(true);
    try {
      const res = await api.get(`/support/feedback/${ticket.id}/thread`);
      if (res.data?.success) {
        setThreadMessages(res.data.data?.messages || []);
        if (res.data.data?.ticket) {
          setSelectedTicket(res.data.data.ticket);
        }
      }
    } catch (err) {
      console.error('Failed to load ticket thread:', err);
    } finally {
      setLoadingThread(false);
    }
  };

  const handleSendUserReply = async (e) => {
    e.preventDefault();
    if (!replyMessage.trim() || !selectedTicket) return;

    setSendingReply(true);
    setReplyError('');
    try {
      const formData = new FormData();
      formData.append('message', replyMessage.trim());
      if (threadAttachment) {
        formData.append('attachment', threadAttachment);
      }

      const res = await api.post(`/support/feedback/${selectedTicket.id}/reply`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.success) {
        setThreadMessages(prev => [...prev, res.data.data]);
        setReplyMessage('');
        setThreadAttachment(null);
        if (threadFileInputRef.current) threadFileInputRef.current.value = '';
      } else {
        setReplyError(res.data?.message || 'Failed to send reply');
      }
    } catch (err) {
      setReplyError(err.response?.data?.message || 'Failed to send reply');
    } finally {
      setSendingReply(false);
    }
  };

  const handleDownloadAttachment = async (ticketId, filename) => {
    try {
      const res = await api.get(`/support/feedback/${ticketId}/attachment`, {
        responseType: 'blob',
      });
      const blob = new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'attachment';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Failed to download attachment: ' + (err.message || 'File not found'));
    }
  };

  const handleDownloadMessageAttachment = async (messageId, filename) => {
    try {
      const res = await api.get(`/support/feedback/message/${messageId}/attachment`, {
        responseType: 'blob',
      });
      const blob = new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'attachment';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Failed to download attachment: ' + (err.message || 'File not found'));
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      alert('File exceeds 25 MB limit.');
      return;
    }
    setAttachment(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      alert('File exceeds 25 MB limit.');
      return;
    }
    setAttachment(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subject.trim()) {
      setSubmitError('Please provide a subject / title.');
      return;
    }
    if (!description.trim()) {
      setSubmitError('Please describe your issue or feedback in detail.');
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    setSubmitSuccess(null);

    try {
      const formData = new FormData();
      formData.append('category', category);
      formData.append('priority', priority);
      formData.append('subject', subject.trim());
      formData.append('description', description.trim());
      if (workspaceId) formData.append('workspaceId', workspaceId);

      if (includeDiagnostics) {
        formData.append('systemInfo', JSON.stringify({
          userAgent: navigator.userAgent,
          platform: navigator.platform,
          language: navigator.language,
          screenResolution: `${window.screen.width}x${window.screen.height}`,
          viewport: `${window.innerWidth}x${window.innerHeight}`,
          submittedAt: new Date().toISOString(),
        }));
      }

      if (attachment) {
        formData.append('attachment', attachment);
      }

      const res = await api.post('/support/feedback', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setSubmitSuccess(res.data?.data || { id: 'NEW' });
      setSubject('');
      setDescription('');
      setAttachment(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Failed to submit feedback. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const categories = [
    { id: 'BUG_REPORT', label: 'Bug Report', desc: 'Something is broken or behaving unexpectedly' },
    { id: 'CONNECTOR_ISSUE', label: 'Connector / Sync Issue', desc: 'Problems linking partitions or streaming files' },
    { id: 'FEATURE_REQUEST', label: 'Feature Request', desc: 'Ideas and suggestions for new capabilities' },
    { id: 'PERFORMANCE', label: 'Performance', desc: 'Slow transfers, high CPU, or UI latency' },
    { id: 'GENERAL', label: 'General Inquiry', desc: 'Questions about account, workspace, or billing' },
  ];

  const priorities = [
    { id: 'NORMAL', label: 'Normal' },
    { id: 'HIGH', label: 'High' },
    { id: 'URGENT', label: 'Urgent' },
  ];

  return (
    <AppLayout
      active="/support"
      title="Support & Feedback"
      subtitle="Have an issue or idea? Submit directly to the MyStor engineering and support team."
      maxWidth={960}
    >
      <div className="space-y-6">
        <Tabs
          value={activeTab}
          onChange={setActiveTab}
          items={[
            { value: 'submit', label: 'Submit Feedback / Ticket' },
            { value: 'history', label: 'My Tickets', count: tickets.length > 0 ? tickets.length : undefined },
          ]}
        />

        {/* Submit Tab */}
        {activeTab === 'submit' && (
          <Card>
            <form onSubmit={handleSubmit} className="space-y-6">
              {submitSuccess && (
                <div className="p-4 rounded-card bg-pill-success-bg border border-success flex items-start gap-3">
                  <CheckCircleIcon />
                  <div className="space-y-1 text-sm">
                    <div className="font-semibold text-pill-success-text">
                      Ticket #{submitSuccess.id} Submitted Successfully!
                    </div>
                    <p className="text-pill-success-text text-xs m-0 opacity-90">
                      Our team has received your ticket and attachment. We'll follow up directly to your registered email ({user?.email}).
                    </p>
                  </div>
                </div>
              )}

              {submitError && (
                <div className="p-3.5 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-xs font-medium">
                  {submitError}
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-secondary uppercase tracking-wider">
                  Category
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {categories.map(cat => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`text-left p-3.5 rounded-card border ui-transition cursor-pointer ${
                        category === cat.id
                          ? 'border-border-focus bg-accent-soft'
                          : 'border-border-default hover:border-border-focus bg-surface'
                      }`}
                    >
                      <div className="font-semibold text-xs text-primary">{cat.label}</div>
                      <div className="text-[11px] text-secondary mt-0.5 leading-snug">{cat.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Priority">
                  <div className="flex items-center gap-2">
                    {priorities.map(p => (
                      <Button
                        key={p.id}
                        type="button"
                        variant={priority === p.id ? 'primary' : 'secondary'}
                        size="sm"
                        className="flex-1"
                        onClick={() => setPriority(p.id)}
                      >
                        {p.label}
                      </Button>
                    ))}
                  </div>
                </FormField>

                <FormField label="Related Workspace (Optional)">
                  <Select
                    value={workspaceId}
                    onChange={(e) => setWorkspaceId(e.target.value)}
                  >
                    <option value="">None / General Issue</option>
                    {workspaces.map(ws => (
                      <option key={ws.id} value={ws.id}>{ws.name}</option>
                    ))}
                  </Select>
                </FormField>
              </div>

              <FormField label="Subject / Title" required>
                <Input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary of the issue or idea..."
                  maxLength={150}
                  required
                />
              </FormField>

              <FormField
                label="Description / Reproduction Steps"
                required
                hint={`${description.length} chars`}
              >
                <Textarea
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What happened? What did you expect? Any error messages displayed?"
                  required
                />
              </FormField>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-secondary">
                  File Attachment (Screenshots, Logs, Documents)
                </label>

                {attachment ? (
                  <div className="p-3.5 rounded-card bg-subtle border border-border-default flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-control bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
                        <PaperclipIcon />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-xs text-primary truncate">{attachment.name}</div>
                        <div className="text-[11px] text-muted">{formatBytes(attachment.size)} • {attachment.type || 'file'}</div>
                      </div>
                    </div>
                    <IconButton
                      label="Remove attachment"
                      size="sm"
                      onClick={() => {
                        setAttachment(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="text-muted hover:text-pill-danger-text hover:bg-pill-danger-bg"
                    >
                      <TrashIcon />
                    </IconButton>
                  </div>
                ) : (
                  <div
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`p-6 rounded-card border border-dashed text-center ui-transition cursor-pointer ${
                      isDragging
                        ? 'border-border-focus bg-accent-soft'
                        : 'border-border-default hover:border-border-focus bg-subtle'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      onChange={handleFileChange}
                      className="hidden"
                      accept="image/*,.log,.txt,.pdf,.zip,.tar,.gz,.json"
                    />
                    <div className="w-10 h-10 rounded-control bg-surface border border-border-default text-muted flex items-center justify-center mx-auto mb-2">
                      <PaperclipIcon />
                    </div>
                    <div className="text-xs font-semibold text-primary">
                      Click to browse or drag and drop a file
                    </div>
                    <div className="text-[11px] text-muted mt-0.5">
                      Images, Log files, ZIP or PDF (Max: 25 MB)
                    </div>
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2.5 text-xs text-secondary cursor-pointer select-none">
                <Checkbox
                  checked={includeDiagnostics}
                  onChange={(e) => setIncludeDiagnostics(e.target.checked)}
                />
                <span>Include anonymous browser, OS, and screen diagnostic data to speed up debugging</span>
              </label>

              <div className="flex items-center justify-end pt-2">
                <Button type="submit" loading={submitting}>
                  {submitting ? 'Submitting…' : 'Send Ticket →'}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            {loadingTickets ? (
              <div className="text-center py-16 text-muted text-sm">Loading your tickets…</div>
            ) : tickets.length === 0 ? (
              <EmptyState
                icon={<MessageSquareIcon />}
                title="No Tickets Submitted"
                description="You haven't submitted any support requests or feedback yet."
              />
            ) : (
              <div className="space-y-3">
                {tickets.map(ticket => (
                  <Card key={ticket.id} hoverable className="space-y-3">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs text-muted">#{ticket.id}</span>
                          <span className="font-semibold text-sm text-primary">{ticket.subject}</span>
                          <StatusPill variant="info">{ticket.category?.replace('_', ' ')}</StatusPill>
                        </div>
                        <div className="text-xs text-muted">
                          Submitted on {new Date(ticket.created_at).toLocaleDateString()} at {new Date(ticket.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          {ticket.workspace_name && ` • Workspace: ${ticket.workspace_name}`}
                        </div>
                      </div>

                      <StatusPill
                        variant={
                          ticket.status === 'RESOLVED'
                            ? 'success'
                            : ticket.status === 'IN_PROGRESS'
                            ? 'warning'
                            : 'info'
                        }
                      >
                        {ticket.status || 'OPEN'}
                      </StatusPill>
                    </div>

                    <p className="text-xs text-secondary leading-relaxed bg-subtle p-3.5 rounded-control border border-border-default whitespace-pre-wrap m-0">
                      {ticket.description}
                    </p>

                    {ticket.attachment_name && (
                      <div className="flex items-center justify-between p-2.5 rounded-control bg-subtle border border-border-default text-xs">
                        <div className="flex items-center gap-2 text-secondary truncate">
                          <PaperclipIcon />
                          <span className="font-medium truncate">{ticket.attachment_name}</span>
                          {ticket.attachment_size && (
                            <span className="text-[11px] text-muted">({formatBytes(ticket.attachment_size)})</span>
                          )}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDownloadAttachment(ticket.id, ticket.attachment_name)}
                        >
                          <DownloadIcon />
                          <span>Download</span>
                        </Button>
                      </div>
                    )}

                    <div className="flex items-center justify-end pt-1">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => openThreadModal(ticket)}
                      >
                        <MessageSquareIcon />
                        <span>View Conversation Thread →</span>
                        {ticket.reply_count > 0 && (
                          <StatusPill variant="info">{ticket.reply_count}</StatusPill>
                        )}
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Thread Conversation Modal */}
        <Modal
          isOpen={Boolean(selectedTicket)}
          onClose={() => setSelectedTicket(null)}
          title={selectedTicket ? `#${selectedTicket.id} ${selectedTicket.subject}` : ''}
          size="lg"
        >
          {selectedTicket && (
            <div className="flex flex-col max-h-[72vh] space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-border-default">
                <p className="text-xs text-secondary m-0">
                  Submitted on {new Date(selectedTicket.created_at).toLocaleString()}
                  {selectedTicket.ref_id && ` • Ref: ${selectedTicket.ref_id}`}
                </p>
                <StatusPill variant="info">{selectedTicket.category?.replace('_', ' ')}</StatusPill>
              </div>

              <div className="overflow-y-auto space-y-4 flex-1 pr-1">
                <div className="bg-subtle p-4 rounded-card border border-border-default space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-primary">Your Initial Request</span>
                    <span className="text-xs text-muted">{new Date(selectedTicket.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <p className="text-sm text-primary whitespace-pre-wrap leading-relaxed m-0">
                    {selectedTicket.description}
                  </p>

                  {selectedTicket.attachment_name && (
                    <div className="mt-3 pt-3 border-t border-border-default flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 text-secondary">
                        <PaperclipIcon />
                        <span className="font-medium">{selectedTicket.attachment_name}</span>
                        {selectedTicket.attachment_size && (
                          <span className="text-[11px] text-muted">({formatBytes(selectedTicket.attachment_size)})</span>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDownloadAttachment(selectedTicket.id, selectedTicket.attachment_name)}
                      >
                        <DownloadIcon />
                        <span>Download</span>
                      </Button>
                    </div>
                  )}
                </div>

                {loadingThread ? (
                  <div className="text-center py-6 text-xs text-muted">Loading conversation history…</div>
                ) : threadMessages.length === 0 ? (
                  <div className="text-center py-6 text-xs text-muted italic">
                    Our support team is reviewing your ticket. Any updates or responses will appear here and in your email.
                  </div>
                ) : (
                  threadMessages.map((msg) => {
                    const isAdmin = msg.sender_type === 'ADMIN';
                    const attachments = typeof msg.attachments === 'string' ? JSON.parse(msg.attachments) : (msg.attachments || []);
                    return (
                      <div key={msg.id} className={`flex flex-col ${isAdmin ? 'items-start' : 'items-end'}`}>
                        <div className={`max-w-lg p-4 rounded-card border text-sm leading-relaxed ${
                          isAdmin
                            ? 'bg-accent-soft text-primary border-border-focus'
                            : 'bg-surface text-primary border-border-default'
                        }`}>
                          <div className="flex items-center justify-between gap-4 mb-1 text-[11px] font-semibold">
                            <span className={isAdmin ? 'text-accent-text' : 'text-secondary'}>
                              {isAdmin ? '🛡️ MyStor Support Team' : 'You'}
                            </span>
                            <span className="text-muted">{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <p className="whitespace-pre-wrap m-0">{msg.message}</p>

                          {attachments.length > 0 && (
                            <div className="mt-2.5 pt-2 border-t border-border-default flex items-center justify-between gap-2 text-xs text-secondary">
                              <div className="flex items-center gap-1.5 truncate">
                                <PaperclipIcon />
                                <span className="font-medium truncate">{attachments[0].name || 'Attachment'}</span>
                                {attachments[0].size && (
                                  <span className="text-[11px] text-muted">({formatBytes(attachments[0].size)})</span>
                                )}
                              </div>
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => handleDownloadMessageAttachment(msg.id, attachments[0].name)}
                              >
                                <DownloadIcon />
                                <span>Download</span>
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSendUserReply} className="pt-3 border-t border-border-default space-y-2">
                {replyError && (
                  <div className="text-xs text-pill-danger-text px-1">{replyError}</div>
                )}
                {threadAttachment && (
                  <div className="flex items-center justify-between bg-accent-soft border border-border-focus rounded-control px-3 py-1.5 text-xs text-accent-text">
                    <div className="flex items-center gap-1.5 truncate">
                      <PaperclipIcon />
                      <span className="font-medium truncate">{threadAttachment.name}</span>
                      <span className="text-[10px] opacity-80">({formatBytes(threadAttachment.size)})</span>
                    </div>
                    <IconButton
                      label="Remove attachment"
                      size="sm"
                      onClick={() => {
                        setThreadAttachment(null);
                        if (threadFileInputRef.current) threadFileInputRef.current.value = '';
                      }}
                    >
                      ✕
                    </IconButton>
                  </div>
                )}
                <div className="flex gap-2 items-end">
                  <div className="flex-1 relative">
                    <Textarea
                      rows={2}
                      value={replyMessage}
                      onChange={(e) => setReplyMessage(e.target.value)}
                      placeholder="Type a follow-up reply to support..."
                      className="pr-10 resize-none"
                      required
                    />
                    <IconButton
                      label="Attach file to reply"
                      size="sm"
                      onClick={() => threadFileInputRef.current?.click()}
                      className="absolute right-2 bottom-2"
                    >
                      <PaperclipIcon />
                    </IconButton>
                    <input
                      type="file"
                      ref={threadFileInputRef}
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          if (e.target.files[0].size > 25 * 1024 * 1024) {
                            alert('File exceeds 25 MB limit.');
                            return;
                          }
                          setThreadAttachment(e.target.files[0]);
                        }
                      }}
                      className="hidden"
                    />
                  </div>
                  <Button
                    type="submit"
                    loading={sendingReply}
                    disabled={sendingReply || !replyMessage.trim()}
                  >
                    {sendingReply ? 'Sending…' : 'Send Reply'}
                  </Button>
                </div>
              </form>
            </div>
          )}
        </Modal>
      </div>
    </AppLayout>
  );
}
