import React, { useState, useEffect, useRef } from 'react';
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
  Badge,
  Avatar,
  BrandLogo,
  SegmentedToggle,
  Skeleton,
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
  const [threadError, setThreadError] = useState('');
  const [replyMessage, setReplyMessage] = useState('');
  const [threadAttachment, setThreadAttachment] = useState(null);
  const [sendingReply, setSendingReply] = useState(false);
  const [replyError, setReplyError] = useState('');

  const fileInputRef = useRef(null);
  const threadFileInputRef = useRef(null);
  const threadEndRef = useRef(null);

  useEffect(() => {
    if (selectedTicket && !loadingThread) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedTicket, threadMessages.length, loadingThread]);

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
    setThreadError('');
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
      setThreadError(err.response?.data?.message || 'Failed to load conversation history.');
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
    {
      id: 'BUG_REPORT',
      label: 'Bug Report',
      desc: 'Something is broken or behaving unexpectedly',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="m8 2 1.88 1.88" /><path d="M14.12 3.88 16 2" />
          <path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1" />
          <path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6" />
          <path d="M12 20v-9" /><path d="M6.53 9C4.6 8.8 3 7.1 3 5" /><path d="M6 13H2" />
          <path d="M3 21c0-2.1 1.7-3.9 3.8-4" /><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4" />
          <path d="M22 13h-4" /><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4" />
        </svg>
      ),
    },
    {
      id: 'CONNECTOR_ISSUE',
      label: 'Connector / Sync Issue',
      desc: 'Problems linking partitions or streaming files',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <rect width="20" height="8" x="2" y="2" rx="2" /><rect width="20" height="8" x="2" y="14" rx="2" />
          <line x1="6" x2="6.01" y1="6" y2="6" /><line x1="6" x2="6.01" y1="18" y2="18" />
        </svg>
      ),
    },
    {
      id: 'FEATURE_REQUEST',
      label: 'Feature Request',
      desc: 'Ideas and suggestions for new capabilities',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
          <path d="M9 18h6" /><path d="M10 22h4" />
        </svg>
      ),
    },
    {
      id: 'PERFORMANCE',
      label: 'Performance',
      desc: 'Slow transfers, high CPU, or UI latency',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      ),
    },
    {
      id: 'GENERAL',
      label: 'General Inquiry',
      desc: 'Questions about account, workspace, or billing',
      icon: <MessageSquareIcon />,
    },
  ];

  const getCategoryMeta = (id) => categories.find(c => c.id === id) || categories[4];

  return (
    <AppLayout
      active="/support"
      title="Support & Feedback"
      subtitle="Have an issue or idea? Submit directly to the MyStor engineering and support team."
      icon={<MessageSquareIcon />}
      maxWidth={900}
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
          <Card padding="none" className="overflow-hidden">
            <form onSubmit={handleSubmit}>
              <div className="divide-y divide-border-row">
                {(submitSuccess || submitError) && (
                  <div className="p-6 sm:p-7 space-y-3">
                    {submitSuccess && (
                      <div className="p-4 rounded-card bg-pill-success-bg border border-success flex items-start gap-3">
                        <CheckCircleIcon />
                        <div className="space-y-1 text-sm">
                          <div className="font-semibold text-pill-success-text">
                            Ticket #{submitSuccess.id} Submitted Successfully!
                          </div>
                          <p className="text-pill-success-text text-xs m-0 opacity-90">
                            Our team has received your ticket and attachment. We&apos;ll follow up directly to your registered email ({user?.email}).
                          </p>
                        </div>
                      </div>
                    )}
                    {submitError && (
                      <div className="p-3.5 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-[0.875rem] font-medium">
                        {submitError}
                      </div>
                    )}
                  </div>
                )}

                {/* Section 1: Category */}
                <div className="p-6 sm:p-7 space-y-4">
                  <div>
                    <h2 className="text-[1.0625rem] font-semibold text-primary m-0">1. Category</h2>
                    <p className="text-[0.8125rem] text-muted mt-0.5 m-0">Choose the topic that best matches your request.</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5" role="radiogroup" aria-label="Ticket Category">
                    {categories.map((cat, idx) => {
                      const selected = category === cat.id;
                      const isLastOddDesktop = categories.length % 3 === 2 && idx === categories.length - 1;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => setCategory(cat.id)}
                          className={`relative text-left p-4 rounded-[1rem] border ui-transition cursor-pointer flex flex-col justify-between gap-2.5 h-full ${
                            isLastOddDesktop ? 'lg:col-span-2' : ''
                          } ${
                            selected
                              ? 'border-accent bg-accent-soft/60 shadow-xs'
                              : 'border-border-default hover:border-accent/40 bg-surface'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className={`w-9 h-9 rounded-[0.625rem] flex items-center justify-center shrink-0 ${
                              selected ? 'bg-accent text-white' : 'bg-accent-soft text-accent-text'
                            }`}>
                              {cat.icon}
                            </div>
                            {selected && (
                              <span className="w-5 h-5 rounded-full bg-accent text-white flex items-center justify-center shrink-0">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                              </span>
                            )}
                          </div>
                          <div>
                            <div className="font-semibold text-[0.9375rem] text-primary">{cat.label}</div>
                            <div className="text-[0.8125rem] text-muted mt-0.5 leading-snug">{cat.desc}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Section 2: Priority & Workspace */}
                <div className="p-6 sm:p-7 space-y-4">
                  <div>
                    <h2 className="text-[1.0625rem] font-semibold text-primary m-0">2. Priority &amp; Context</h2>
                    <p className="text-[0.8125rem] text-muted mt-0.5 m-0">Set urgency and optionally link an affected workspace.</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <FormField label="Priority" required>
                      <SegmentedToggle
                        value={priority}
                        onChange={setPriority}
                        fullWidth
                        options={[
                          {
                            value: 'NORMAL',
                            label: (
                              <span className="inline-flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-accent" />
                                <span>Normal</span>
                              </span>
                            ),
                          },
                          {
                            value: 'HIGH',
                            label: (
                              <span className="inline-flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-warning" />
                                <span>High</span>
                              </span>
                            ),
                          },
                          {
                            value: 'URGENT',
                            label: (
                              <span className="inline-flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-danger" />
                                <span>Urgent</span>
                              </span>
                            ),
                          },
                        ]}
                      />
                    </FormField>

                    <FormField label="Related Workspace" hint="Optional — helps us trace workspace logs">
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
                </div>

                {/* Section 3: Subject, Description & Attachment */}
                <div className="p-6 sm:p-7 space-y-5">
                  <div>
                    <h2 className="text-[1.0625rem] font-semibold text-primary m-0">3. Details</h2>
                    <p className="text-[0.8125rem] text-muted mt-0.5 m-0">Describe what happened and attach any helpful screenshots or logs.</p>
                  </div>

                  <FormField label="Subject / Title" required hint={`${subject.length}/150 characters`}>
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
                    hint={`${description.length} characters`}
                  >
                    <Textarea
                      rows={5}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="What happened? What did you expect? Any error messages displayed?"
                      required
                    />
                  </FormField>

                  <FormField label="File Attachment (Screenshots, Logs, Documents)">
                    {attachment ? (
                      <div className="p-3.5 rounded-control bg-subtle border border-border-default flex items-center justify-between">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-control bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
                            <PaperclipIcon />
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-[0.875rem] text-primary truncate">{attachment.name}</div>
                            <div className="text-[0.75rem] text-muted">{formatBytes(attachment.size)} · {attachment.type || 'file'}</div>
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
                        <div className="text-[0.875rem] font-semibold text-primary">
                          Click to browse or drag and drop a file
                        </div>
                        <div className="text-[0.75rem] text-muted mt-0.5">
                          Images, Log files, ZIP or PDF (Max: 25 MB)
                        </div>
                      </div>
                    )}
                  </FormField>

                  <label className="flex items-center gap-2.5 text-[0.875rem] text-secondary cursor-pointer select-none">
                    <Checkbox
                      checked={includeDiagnostics}
                      onChange={(e) => setIncludeDiagnostics(e.target.checked)}
                    />
                    <span>Include anonymous browser, OS, and screen diagnostic data to speed up debugging</span>
                  </label>
                </div>
              </div>

              {/* Sticky Bottom Action Bar */}
              <div className="sticky bottom-0 z-10 px-6 sm:px-7 py-4 bg-surface/95 backdrop-blur-xs border-t border-border-default flex items-center justify-between gap-3">
                <span className="text-[0.8125rem] text-muted hidden sm:inline">
                  Fields marked with <span className="text-danger">*</span> are required
                </span>
                <div className="flex items-center gap-3 ml-auto">
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    onClick={() => {
                      setSubject('');
                      setDescription('');
                      setAttachment(null);
                      setSubmitError('');
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" size="md" loading={submitting}>
                    {submitting ? 'Submitting…' : 'Send Ticket →'}
                  </Button>
                </div>
              </div>
            </form>
          </Card>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            {loadingTickets ? (
              <div className="space-y-3">
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
              </div>
            ) : tickets.length === 0 ? (
              <Card padding="p-0">
                <EmptyState
                  icon={<MessageSquareIcon />}
                  title="No Tickets Submitted"
                  description="You haven't submitted any support requests or feedback yet."
                  action={
                    <Button size="md" onClick={() => setActiveTab('submit')}>
                      Submit Feedback
                    </Button>
                  }
                />
              </Card>
            ) : (
              <div className="space-y-4">
                {tickets.map(ticket => {
                  const catMeta = getCategoryMeta(ticket.category);
                  const prioVariant =
                    ticket.priority === 'URGENT'
                      ? 'danger'
                      : ticket.priority === 'HIGH'
                      ? 'warning'
                      : 'neutral';
                  return (
                    <Card key={ticket.id} hover className="space-y-3.5">
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-[0.75rem] bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
                            {catMeta.icon}
                          </div>
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-[0.8125rem] text-muted">#{ticket.id}</span>
                              <span className="font-semibold text-base text-primary">{ticket.subject}</span>
                              <Badge variant={prioVariant}>{ticket.priority || 'NORMAL'}</Badge>
                            </div>
                            <div className="text-[0.8125rem] text-muted tabular-nums">
                              Submitted {new Date(ticket.created_at).toLocaleDateString()} at {new Date(ticket.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              {ticket.workspace_name && ` · Workspace: ${ticket.workspace_name}`}
                            </div>
                          </div>
                        </div>

                        <StatusPill
                          dot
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

                      <p className="text-[0.875rem] text-secondary leading-relaxed bg-subtle p-3.5 rounded-control border border-border-default whitespace-pre-wrap m-0">
                        {ticket.description}
                      </p>

                      {ticket.attachment_name && (
                        <div className="flex items-center justify-between p-2.5 rounded-control bg-subtle border border-border-default text-[0.8125rem]">
                          <div className="flex items-center gap-2 text-secondary truncate">
                            <PaperclipIcon />
                            <span className="font-medium truncate">{ticket.attachment_name}</span>
                            {ticket.attachment_size && (
                              <span className="text-[0.75rem] text-muted tabular-nums">({formatBytes(ticket.attachment_size)})</span>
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
                            <Badge variant="info">{ticket.reply_count}</Badge>
                          )}
                      </Button>
                    </div>
                  </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Thread Conversation Modal */}
        <Modal
          isOpen={Boolean(selectedTicket)}
          onClose={() => setSelectedTicket(null)}
          icon={selectedTicket ? getCategoryMeta(selectedTicket.category).icon : <MessageSquareIcon />}
          title={selectedTicket ? `#${selectedTicket.id} ${selectedTicket.subject}` : ''}
          subtitle={
            selectedTicket ? (
              <span className="inline-flex items-center gap-2 flex-wrap mt-1">
                <StatusPill
                  dot
                  variant={
                    selectedTicket.status === 'RESOLVED'
                      ? 'success'
                      : selectedTicket.status === 'IN_PROGRESS'
                      ? 'warning'
                      : selectedTicket.status === 'CLOSED'
                      ? 'neutral'
                      : 'info'
                  }
                >
                  {selectedTicket.status || 'OPEN'}
                </StatusPill>
                <Badge
                  variant={
                    selectedTicket.priority === 'URGENT'
                      ? 'danger'
                      : selectedTicket.priority === 'HIGH'
                      ? 'warning'
                      : 'neutral'
                  }
                >
                  {selectedTicket.priority || 'NORMAL'}
                </Badge>
                <Badge variant="info">{selectedTicket.category?.replace('_', ' ')}</Badge>
                <span className="text-[0.8125rem] text-muted tabular-nums">
                  {new Date(selectedTicket.created_at).toLocaleString()}
                </span>
              </span>
            ) : undefined
          }
          size="lg"
          footer={
            selectedTicket && (
              selectedTicket.status === 'CLOSED' ? (
                <div className="w-full text-center py-1 text-[0.875rem] text-muted">
                  This ticket is closed and no longer accepts new replies.
                </div>
              ) : (
                <form onSubmit={handleSendUserReply} className="w-full space-y-2.5 min-w-0">
                  {replyError && (
                    <div className="text-[0.8125rem] text-pill-danger-text font-medium">{replyError}</div>
                  )}
                  {threadAttachment && (
                    <div className="flex items-center justify-between bg-accent-soft border border-accent/30 rounded-control px-3 py-1.5 text-[0.8125rem] text-accent-text min-w-0">
                      <div className="flex items-center gap-1.5 truncate min-w-0">
                        <PaperclipIcon />
                        <span className="font-medium truncate">{threadAttachment.name}</span>
                        <span className="text-[0.75rem] opacity-80 shrink-0 tabular-nums">
                          ({formatBytes(threadAttachment.size)})
                        </span>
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
                  <div className="flex gap-2.5 items-end min-w-0">
                    <div className="flex-1 relative min-w-0">
                      <Textarea
                        rows={2}
                        value={replyMessage}
                        onChange={(e) => {
                          setReplyMessage(e.target.value);
                          e.target.style.height = 'auto';
                          e.target.style.height = `${Math.min(140, e.target.scrollHeight)}px`;
                        }}
                        onKeyDown={(e) => {
                          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                            e.preventDefault();
                            handleSendUserReply(e);
                          }
                        }}
                        placeholder="Type a follow-up reply… (Ctrl+Enter to send)"
                        className="pr-11 resize-none min-h-[3.25rem] max-h-[8.75rem]"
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
                      size="md"
                      loading={sendingReply}
                      disabled={sendingReply || !replyMessage.trim()}
                      className="shrink-0"
                    >
                      {sendingReply ? 'Sending…' : 'Send'}
                    </Button>
                  </div>
                </form>
              )
            )
          }
        >
          {selectedTicket && (
            <div className="space-y-5 min-w-0">
              {/* Day separator for initial ticket */}
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-border-row" />
                <span className="text-[0.75rem] font-medium text-muted tabular-nums">
                  {new Date(selectedTicket.created_at).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                <div className="flex-1 h-px bg-border-row" />
              </div>

              {/* Customer Initial Request (right-aligned in accent tint) */}
              <div className="flex items-end justify-end gap-2.5 min-w-0">
                <div className="max-w-[82%] bg-accent-soft border border-accent/25 p-4 rounded-2xl rounded-br-xs space-y-2 min-w-0">
                  <div className="flex items-center justify-between gap-4 text-[0.75rem]">
                    <span className="font-semibold text-accent-text">You</span>
                    <span className="text-muted tabular-nums">
                      {new Date(selectedTicket.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-[0.9375rem] text-primary whitespace-pre-wrap break-words leading-relaxed m-0">
                    {selectedTicket.description}
                  </p>
                  {selectedTicket.attachment_name && (
                    <div className="mt-2 pt-2 border-t border-accent/20 flex items-center justify-between gap-2 text-[0.8125rem] min-w-0">
                      <div className="flex items-center gap-1.5 text-secondary truncate min-w-0">
                        <PaperclipIcon />
                        <span className="font-medium truncate">{selectedTicket.attachment_name}</span>
                        {selectedTicket.attachment_size && (
                          <span className="text-[0.75rem] text-muted shrink-0 tabular-nums">
                            ({formatBytes(selectedTicket.attachment_size)})
                          </span>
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
                <Avatar name={user?.name || user?.email || 'You'} size="sm" />
              </div>

              {loadingThread ? (
                <div className="space-y-3 pt-2">
                  <Skeleton className="h-20 w-3/4" />
                  <Skeleton className="h-20 w-3/4 ml-auto" />
                </div>
              ) : threadError ? (
                <div className="p-3.5 rounded-control bg-pill-danger-bg border border-danger text-[0.875rem] text-pill-danger-text">
                  {threadError}
                </div>
              ) : threadMessages.length === 0 ? (
                <EmptyState
                  className="min-h-[140px] py-6"
                  title="No replies yet"
                  description="Our support team is reviewing your ticket. Any updates or responses will appear here and in your email."
                />
              ) : (
                threadMessages.map((msg, idx) => {
                  const isAdmin = msg.sender_type === 'ADMIN';
                  const attachments = typeof msg.attachments === 'string' ? JSON.parse(msg.attachments) : (msg.attachments || []);
                  const msgDate = new Date(msg.created_at).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  });
                  const prevDate =
                    idx > 0
                      ? new Date(threadMessages[idx - 1].created_at).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : new Date(selectedTicket.created_at).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        });
                  const showDaySep = msgDate !== prevDate;

                  return (
                    <React.Fragment key={msg.id}>
                      {showDaySep && (
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-px bg-border-row" />
                          <span className="text-[0.75rem] font-medium text-muted tabular-nums">{msgDate}</span>
                          <div className="flex-1 h-px bg-border-row" />
                        </div>
                      )}
                      <div className={`flex items-end gap-2.5 min-w-0 ${isAdmin ? 'justify-start' : 'justify-end'}`}>
                        {isAdmin && (
                          <div className="w-8 h-8 rounded-full bg-surface border border-border-default flex items-center justify-center shrink-0">
                            <BrandLogo size="sm" iconOnly />
                          </div>
                        )}
                        <div
                          className={`max-w-[82%] p-4 rounded-2xl border text-[0.9375rem] leading-relaxed min-w-0 ${
                            isAdmin
                              ? 'bg-subtle text-primary border-border-default rounded-bl-xs'
                              : 'bg-accent-soft text-primary border-accent/25 rounded-br-xs'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-4 mb-1 text-[0.75rem] font-semibold">
                            <span className={isAdmin ? 'text-primary' : 'text-accent-text'}>
                              {isAdmin ? 'MyStor Support Team' : 'You'}
                            </span>
                            <span className="text-muted font-normal tabular-nums">
                              {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="whitespace-pre-wrap break-words m-0">{msg.message}</p>

                          {attachments.length > 0 && (
                            <div className="mt-2.5 pt-2 border-t border-border-row flex items-center justify-between gap-2 text-[0.8125rem] text-secondary min-w-0">
                              <div className="flex items-center gap-1.5 truncate min-w-0">
                                <PaperclipIcon />
                                <span className="font-medium truncate">{attachments[0].name || 'Attachment'}</span>
                                {attachments[0].size && (
                                  <span className="text-[0.75rem] text-muted shrink-0 tabular-nums">
                                    ({formatBytes(attachments[0].size)})
                                  </span>
                                )}
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDownloadMessageAttachment(msg.id, attachments[0].name)}
                              >
                                <DownloadIcon />
                                <span>Download</span>
                              </Button>
                            </div>
                          )}
                        </div>
                        {!isAdmin && <Avatar name={user?.name || user?.email || 'You'} size="sm" />}
                      </div>
                    </React.Fragment>
                  );
                })
              )}
              <div ref={threadEndRef} />
            </div>
          )}
        </Modal>
      </div>
    </AppLayout>
  );
}
