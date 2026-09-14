import { useState, useEffect, useRef } from 'react';
import AppLayout from '../components/layout/AppLayout.jsx';
import api from '../api/auth.js';
import { workspacesApi } from '../api/workspaces.js';
import { useAuth } from '../context/AuthContext.jsx';

function formatBytes(bytes) {
  if (!+bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

const MessageSquareIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
);

const PaperclipIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
  </svg>
);

const TrashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
  </svg>
);

const DownloadIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);

const CheckCircleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
  </svg>
);

export default function FeedbackPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('submit'); // 'submit' | 'history'
  const [workspaces, setWorkspaces] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  // Form State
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

  // Thread Modal State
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
        headers: { 'Content-Type': 'multipart/form-data' }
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
        responseType: 'blob'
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
        responseType: 'blob'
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
          submittedAt: new Date().toISOString()
        }));
      }

      if (attachment) {
        formData.append('attachment', attachment);
      }

      const res = await api.post('/support/feedback', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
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
    { id: 'NORMAL', label: 'Normal', color: 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800' },
    { id: 'HIGH', label: 'High', color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20' },
    { id: 'URGENT', label: 'Urgent', color: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20' },
  ];

  return (
    <AppLayout
      active="/support"
      title="Support & Feedback"
      subtitle="Have an issue or idea? Submit directly to the MyStor engineering and support team."
    >
      <div className="space-y-6 max-w-4xl mx-auto">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-1">
          <button
            type="button"
            onClick={() => setActiveTab('submit')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all cursor-pointer ${
              activeTab === 'submit'
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/50'
            }`}
          >
            <MessageSquareIcon />
            <span>Submit Feedback / Ticket</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/50'
            }`}
          >
            <span>My Tickets</span>
            {tickets.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-white/20 text-white">
                {tickets.length}
              </span>
            )}
          </button>
        </div>

        {/* ── Submit Tab ── */}
        {activeTab === 'submit' && (
          <form onSubmit={handleSubmit} className="space-y-6">
            {submitSuccess && (
              <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-3.5">
                <CheckCircleIcon />
                <div className="space-y-1 text-sm">
                  <div className="font-bold text-emerald-700 dark:text-emerald-300">
                    Ticket #{submitSuccess.id} Submitted Successfully!
                  </div>
                  <p className="text-emerald-600/90 dark:text-emerald-400/90 text-xs">
                    Our team has received your ticket and attachment. We'll follow up directly to your registered email ({user?.email}).
                  </p>
                </div>
              </div>
            )}

            {submitError && (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-sm">
                {submitError}
              </div>
            )}

            {/* Category Selector Cards */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Category
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      category === cat.id
                        ? 'border-blue-500 bg-blue-500/10 dark:bg-blue-500/15 shadow-sm shadow-blue-500/10'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-[#0c1322]'
                    }`}
                  >
                    <div className="font-semibold text-xs text-slate-900 dark:text-slate-100">{cat.label}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">{cat.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Row: Priority & Workspace */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Priority
                </label>
                <div className="flex items-center gap-2">
                  {priorities.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPriority(p.id)}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        priority === p.id
                          ? 'border-blue-500 bg-blue-600 text-white shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1322] text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Related Workspace (Optional)
                </label>
                <select
                  value={workspaceId}
                  onChange={(e) => setWorkspaceId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-xs font-medium bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                >
                  <option value="">None / General Issue</option>
                  {workspaces.map(ws => (
                    <option key={ws.id} value={ws.id}>{ws.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Subject */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Subject / Title *
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary of the issue or idea..."
                maxLength={150}
                required
                className="w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 shadow-sm"
              />
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Description / Reproduction Steps *
                </label>
                <span className="text-[11px] text-slate-400">{description.length} chars</span>
              </div>
              <textarea
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What happened? What did you expect? Any error messages displayed?"
                required
                className="w-full px-4 py-3 rounded-xl text-sm bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 shadow-sm leading-relaxed"
              />
            </div>

            {/* File Attachment Drag & Drop */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                File Attachment (Screenshots, Logs, Documents)
              </label>

              {attachment ? (
                <div className="p-4 rounded-xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 flex items-center justify-between shadow-sm">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                      <PaperclipIcon />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-xs text-slate-900 dark:text-slate-100 truncate">{attachment.name}</div>
                      <div className="text-[11px] text-slate-400">{formatBytes(attachment.size)} • {attachment.type || 'file'}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachment(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    title="Remove attachment"
                  >
                    <TrashIcon />
                  </button>
                </div>
              ) : (
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`p-6 rounded-2xl border-2 border-dashed text-center transition-all cursor-pointer ${
                    isDragging
                      ? 'border-blue-500 bg-blue-500/5'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white/50 dark:bg-[#0c1322]/50'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={handleFileChange}
                    className="hidden"
                    accept="image/*,.log,.txt,.pdf,.zip,.tar,.gz,.json"
                  />
                  <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-2">
                    <PaperclipIcon />
                  </div>
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Click to browse or drag and drop a file
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Images, Log files, ZIP or PDF (Max: 25 MB)
                  </div>
                </div>
              )}
            </div>

            {/* Diagnostics toggle */}
            <label className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeDiagnostics}
                onChange={(e) => setIncludeDiagnostics(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Include anonymous browser, OS, and screen diagnostic data to speed up debugging</span>
            </label>

            {/* Submit CTA */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-semibold text-sm bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 transition-all cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Submitting…' : 'Send Ticket →'}
              </button>
            </div>
          </form>
        )}

        {/* ── History Tab ── */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            {loadingTickets ? (
              <div className="text-center py-16 text-slate-400">Loading your tickets…</div>
            ) : tickets.length === 0 ? (
              <div className="text-center py-16 px-4 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center mx-auto">
                  <MessageSquareIcon />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">No Tickets Submitted</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  You haven't submitted any support requests or feedback yet.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {tickets.map(ticket => (
                  <div
                    key={ticket.id}
                    className="p-5 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-3 transition hover:border-slate-300 dark:hover:border-slate-700"
                  >
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs text-slate-400">#{ticket.id}</span>
                          <span className="font-bold text-sm text-slate-900 dark:text-slate-100">{ticket.subject}</span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                            {ticket.category?.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400">
                          Submitted on {new Date(ticket.created_at).toLocaleDateString()} at {new Date(ticket.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          {ticket.workspace_name && ` • Workspace: ${ticket.workspace_name}`}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          ticket.status === 'RESOLVED'
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                            : ticket.status === 'IN_PROGRESS'
                              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                              : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                        }`}>
                          {ticket.status || 'OPEN'}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-900/50 p-3.5 rounded-xl whitespace-pre-wrap">
                      {ticket.description}
                    </p>

                    {ticket.attachment_name && (
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-100/50 dark:bg-slate-800/40 border border-slate-200/50 dark:border-slate-800/50 text-xs">
                        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 truncate">
                          <PaperclipIcon />
                          <span className="font-medium truncate">{ticket.attachment_name}</span>
                          {ticket.attachment_size && (
                            <span className="text-[11px] text-slate-400">({formatBytes(ticket.attachment_size)})</span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownloadAttachment(ticket.id, ticket.attachment_name)}
                          className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline font-semibold cursor-pointer"
                        >
                          <DownloadIcon />
                          <span>Download</span>
                        </button>
                      </div>
                    )}

                    {/* Action button: View Conversation Thread */}
                    <div className="flex items-center justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => openThreadModal(ticket)}
                        className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl text-xs font-semibold bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/50 transition cursor-pointer"
                      >
                        <MessageSquareIcon />
                        <span>View Conversation Thread &rarr;</span>
                        {ticket.reply_count > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-blue-600 text-white font-bold">
                            {ticket.reply_count}
                          </span>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Thread Conversation Modal ── */}
        {selectedTicket && (
          <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden text-slate-900 dark:text-white animate-in fade-in">
              {/* Modal Header */}
              <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-900/60">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs text-slate-400">#{selectedTicket.id}</span>
                    <h3 className="font-bold text-slate-900 dark:text-white text-base">
                      {selectedTicket.subject}
                    </h3>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                      {selectedTicket.category?.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Submitted on {new Date(selectedTicket.created_at).toLocaleString()}
                    {selectedTicket.ref_id && ` • Ref: ${selectedTicket.ref_id}`}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedTicket(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-lg leading-none cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Modal Body: Conversation History */}
              <div className="p-5 overflow-y-auto space-y-4 flex-1">
                {/* Initial Ticket Card */}
                <div className="bg-slate-50 dark:bg-slate-900/80 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Your Initial Request</span>
                    <span className="text-xs text-slate-400">{new Date(selectedTicket.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {selectedTicket.description}
                  </p>

                  {selectedTicket.attachment_name && (
                    <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                        <PaperclipIcon />
                        <span className="font-medium">{selectedTicket.attachment_name}</span>
                        {selectedTicket.attachment_size && (
                          <span className="text-[11px] opacity-70">({formatBytes(selectedTicket.attachment_size)})</span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDownloadAttachment(selectedTicket.id, selectedTicket.attachment_name)}
                        className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline font-semibold cursor-pointer"
                      >
                        <DownloadIcon />
                        <span>Download</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Messages Stream */}
                {loadingThread ? (
                  <div className="text-center py-6 text-xs text-slate-400">Loading conversation history…</div>
                ) : threadMessages.length === 0 ? (
                  <div className="text-center py-6 text-xs text-slate-400 dark:text-slate-500 italic">
                    Our support team is reviewing your ticket. Any updates or responses will appear here and in your email.
                  </div>
                ) : (
                  threadMessages.map((msg) => {
                    const isAdmin = msg.sender_type === 'ADMIN';
                    const attachments = typeof msg.attachments === 'string' ? JSON.parse(msg.attachments) : (msg.attachments || []);
                    return (
                      <div key={msg.id} className={`flex flex-col ${isAdmin ? 'items-start' : 'items-end'}`}>
                        <div className={`max-w-lg p-4 rounded-2xl border text-sm leading-relaxed ${
                          isAdmin
                            ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-950 dark:text-blue-100 border-blue-200 dark:border-blue-900/50 shadow-xs'
                            : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700 shadow-xs'
                        }`}>
                          <div className="flex items-center justify-between gap-4 mb-1 text-[11px] font-semibold opacity-80">
                            <span className={isAdmin ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-500 dark:text-slate-400'}>
                              {isAdmin ? '🛡️ MyStor Support Team' : 'You'}
                            </span>
                            <span>{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <p className="whitespace-pre-wrap">{msg.message}</p>

                          {attachments.length > 0 && (
                            <div className={`mt-2.5 pt-2 border-t flex items-center justify-between gap-2 text-xs ${
                              isAdmin ? 'border-blue-200 dark:border-blue-900/40 text-blue-900 dark:text-blue-200' : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            }`}>
                              <div className="flex items-center gap-1.5 truncate">
                                <PaperclipIcon />
                                <span className="font-medium truncate">{attachments[0].name || 'Attachment'}</span>
                                {attachments[0].size && (
                                  <span className="text-[11px] opacity-70">({formatBytes(attachments[0].size)})</span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDownloadMessageAttachment(msg.id, attachments[0].name)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500 transition cursor-pointer shrink-0"
                              >
                                <DownloadIcon />
                                <span>Download</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Reply Box */}
              <form onSubmit={handleSendUserReply} className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1322] space-y-2">
                {replyError && (
                  <div className="text-xs text-rose-500 px-1">{replyError}</div>
                )}
                {threadAttachment && (
                  <div className="flex items-center justify-between bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/50 rounded-xl px-3 py-1.5 text-xs text-blue-700 dark:text-blue-300">
                    <div className="flex items-center gap-1.5 truncate">
                      <PaperclipIcon />
                      <span className="font-medium truncate">{threadAttachment.name}</span>
                      <span className="text-[10px] opacity-70">({formatBytes(threadAttachment.size)})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setThreadAttachment(null);
                        if (threadFileInputRef.current) threadFileInputRef.current.value = '';
                      }}
                      className="text-blue-500 hover:text-blue-700 font-bold ml-2 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                )}
                <div className="flex gap-2 items-end">
                  <div className="flex-1 relative">
                    <textarea
                      rows="2"
                      value={replyMessage}
                      onChange={(e) => setReplyMessage(e.target.value)}
                      placeholder="Type a follow-up reply to support..."
                      className="w-full text-sm border border-slate-200 dark:border-slate-700 rounded-xl p-3 pr-10 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none resize-none"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => threadFileInputRef.current?.click()}
                      title="Attach file to reply"
                      className="absolute right-3 bottom-3 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer p-1"
                    >
                      <PaperclipIcon />
                    </button>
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
                  <div className="flex flex-col justify-end">
                    <button
                      type="submit"
                      disabled={sendingReply || !replyMessage.trim()}
                      className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition shadow-sm cursor-pointer"
                    >
                      {sendingReply ? 'Sending…' : 'Send Reply'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
