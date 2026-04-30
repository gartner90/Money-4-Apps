'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, Send, Plus, MessageSquare } from 'lucide-react';
import { axiosInstance } from '@/lib/axios';

interface Ticket {
  id: string;
  subject: string;
  body: string;
  status: string;
  createdAt: string;
  updatedAt?: string;
  replyCount: number;
}

interface Reply {
  id: string;
  isAdmin: boolean;
  body: string;
  createdAt: string;
  authorName: string | null;
}

interface TicketDetail extends Ticket {
  replies: Reply[];
}

function statusBadge(status: string) {
  const map: Record<string, string> = {
    open: 'bg-yellow-900 bg-opacity-30 text-yellow-400',
    in_progress: 'bg-blue-900 bg-opacity-30 text-blue-400',
    closed: 'bg-surface-accent text-text-muted',
  };
  const label: Record<string, string> = { open: 'Open', in_progress: 'In Progress', closed: 'Closed' };
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${map[status] ?? map.open}`}>
      {label[status] ?? status}
    </span>
  );
}

export default function SupportPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selected, setSelected] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'list' | 'detail' | 'new'>('list');
  const [replyBody, setReplyBody] = useState('');
  const [replying, setReplying] = useState(false);
  const [newForm, setNewForm] = useState({ subject: '', body: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { fetchTickets(); }, []);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get<Ticket[]>('/api/v1/support');
      setTickets(res.data);
    } finally {
      setLoading(false);
    }
  };

  const openTicket = async (id: string) => {
    const res = await axiosInstance.get<TicketDetail>(`/api/v1/support/${id}`);
    setSelected(res.data);
    setView('detail');
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyBody.trim() || !selected) return;
    try {
      setReplying(true);
      await axiosInstance.post(`/api/v1/support/${selected.id}/reply`, { body: replyBody });
      setReplyBody('');
      await openTicket(selected.id);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send reply');
    } finally {
      setReplying(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.subject.trim() || !newForm.body.trim()) return;
    try {
      setSubmitting(true);
      await axiosInstance.post('/api/v1/support', newForm);
      setNewForm({ subject: '', body: '' });
      await fetchTickets();
      setView('list');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create ticket');
    } finally {
      setSubmitting(false);
    }
  };

  // ---- LIST ----
  if (view === 'list') return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-text-primary mb-1">Support</h1>
          <p className="text-text-secondary">Submit a ticket and we'll get back to you</p>
        </div>
        <button
          onClick={() => { setView('new'); setError(null); }}
          className="flex items-center gap-2 px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-lg font-semibold text-sm transition-colors"
        >
          <Plus size={16} /> New Ticket
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500" />
        </div>
      ) : tickets.length === 0 ? (
        <div className="bg-bg-elevated rounded-xl border border-surface-accent p-12 text-center">
          <MessageSquare size={40} className="mx-auto text-text-muted mb-4" />
          <p className="text-text-secondary">No tickets yet.</p>
        </div>
      ) : (
        <div className="bg-bg-elevated rounded-xl border border-surface-accent overflow-hidden">
          {tickets.map((t, i) => (
            <button
              key={t.id}
              onClick={() => openTicket(t.id)}
              className={`w-full text-left px-6 py-4 hover:bg-bg-base transition-colors flex items-center gap-4 ${i > 0 ? 'border-t border-surface-accent' : ''}`}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  {statusBadge(t.status)}
                  <span className="text-sm font-semibold text-text-primary truncate">{t.subject}</span>
                </div>
                <p className="text-xs text-text-muted">{new Date(t.updatedAt ?? t.createdAt).toLocaleDateString()}</p>
              </div>
              {t.replyCount > 0 && (
                <span className="text-xs text-text-secondary flex items-center gap-1">
                  <MessageSquare size={12} /> {t.replyCount}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  // ---- NEW ----
  if (view === 'new') return (
    <div className="space-y-6 max-w-2xl">
      <button onClick={() => setView('list')} className="flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary transition-colors">
        <ArrowLeft size={16} /> Back
      </button>
      <div>
        <h1 className="text-3xl font-bold text-text-primary mb-1">New Ticket</h1>
        <p className="text-text-secondary">Describe your issue and we'll respond as soon as possible</p>
      </div>

      {error && <div className="bg-red-900 bg-opacity-20 border border-red-700 rounded-lg p-4 text-red-300 text-sm">{error}</div>}

      <form onSubmit={handleCreate} className="bg-bg-elevated rounded-xl border border-surface-accent p-6 space-y-4">
        <div>
          <label className="block text-sm font-semibold text-text-primary mb-1">Subject</label>
          <input
            type="text"
            value={newForm.subject}
            onChange={(e) => setNewForm({ ...newForm, subject: e.target.value })}
            placeholder="Brief description of your issue"
            className="w-full bg-bg-base border border-surface-accent rounded-lg px-3 py-2 text-text-primary placeholder-text-muted text-sm focus:border-brand-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-text-primary mb-1">Message</label>
          <textarea
            value={newForm.body}
            onChange={(e) => setNewForm({ ...newForm, body: e.target.value })}
            placeholder="Explain your issue in detail…"
            rows={6}
            className="w-full bg-bg-base border border-surface-accent rounded-lg px-3 py-2 text-text-primary placeholder-text-muted text-sm focus:border-brand-500 outline-none resize-none"
          />
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={submitting} className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-lg font-semibold text-sm disabled:opacity-50 transition-colors">
            {submitting ? 'Sending…' : 'Submit Ticket'}
          </button>
          <button type="button" onClick={() => setView('list')} className="px-5 py-2 bg-bg-base border border-surface-accent text-text-secondary rounded-lg font-semibold text-sm hover:border-brand-500 transition-colors">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );

  // ---- DETAIL ----
  if (!selected) return null;
  return (
    <div className="space-y-6 max-w-2xl">
      <button onClick={() => { setView('list'); setSelected(null); }} className="flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary transition-colors">
        <ArrowLeft size={16} /> Back to tickets
      </button>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary mb-1">{selected.subject}</h1>
          <p className="text-xs text-text-muted">Opened {new Date(selected.createdAt).toLocaleDateString()}</p>
        </div>
        {statusBadge(selected.status)}
      </div>

      {error && <div className="bg-red-900 bg-opacity-20 border border-red-700 rounded-lg p-4 text-red-300 text-sm">{error}</div>}

      {/* Thread */}
      <div className="space-y-3">
        {/* Original message */}
        <div className="bg-bg-elevated rounded-xl border border-surface-accent p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-brand-400">You</span>
            <span className="text-xs text-text-muted">{new Date(selected.createdAt).toLocaleString()}</span>
          </div>
          <p className="text-sm text-text-primary whitespace-pre-wrap">{selected.body}</p>
        </div>

        {/* Replies */}
        {selected.replies.map((r) => (
          <div key={r.id} className={`rounded-xl border p-5 ${r.isAdmin ? 'bg-brand-500 bg-opacity-5 border-brand-500 border-opacity-30' : 'bg-bg-elevated border-surface-accent'}`}>
            <div className="flex items-center justify-between mb-3">
              <span className={`text-xs font-semibold ${r.isAdmin ? 'text-brand-400' : 'text-text-secondary'}`}>
                {r.isAdmin ? `Support — ${r.authorName ?? 'Admin'}` : 'You'}
              </span>
              <span className="text-xs text-text-muted">{new Date(r.createdAt).toLocaleString()}</span>
            </div>
            <p className="text-sm text-text-primary whitespace-pre-wrap">{r.body}</p>
          </div>
        ))}
      </div>

      {/* Reply box */}
      {selected.status !== 'closed' ? (
        <form onSubmit={handleReply} className="bg-bg-elevated rounded-xl border border-surface-accent p-5 space-y-3">
          <textarea
            value={replyBody}
            onChange={(e) => setReplyBody(e.target.value)}
            placeholder="Write a reply…"
            rows={4}
            className="w-full bg-bg-base border border-surface-accent rounded-lg px-3 py-2 text-text-primary placeholder-text-muted text-sm focus:border-brand-500 outline-none resize-none"
          />
          <div className="flex justify-end">
            <button type="submit" disabled={replying || !replyBody.trim()} className="flex items-center gap-2 px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-lg font-semibold text-sm disabled:opacity-50 transition-colors">
              <Send size={14} /> {replying ? 'Sending…' : 'Send Reply'}
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-bg-elevated rounded-xl border border-surface-accent p-4 text-center text-sm text-text-muted">
          This ticket is closed.
        </div>
      )}
    </div>
  );
}
