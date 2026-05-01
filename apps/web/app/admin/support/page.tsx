'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, Send, MessageSquare } from 'lucide-react';
import { axiosInstance } from '@/lib/axios';

interface Ticket {
  id: string;
  subject: string;
  status: string;
  email: string;
  createdAt: string;
  updatedAt?: string;
  user: { id: string; fullName: string } | null;
}

interface Reply {
  id: string;
  isAdmin: boolean;
  body: string;
  createdAt: string;
  authorName: string | null;
}

interface TicketDetail extends Ticket {
  body: string;
  replies: Reply[];
}

const STATUS_OPTIONS = ['open', 'in_progress', 'closed'];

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

export default function AdminSupportPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selected, setSelected] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'list' | 'detail'>('list');
  const [statusFilter, setStatusFilter] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [replying, setReplying] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => { fetchTickets(); }, [page, statusFilter]);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const params: any = { page, limit: 20 };
      if (statusFilter) params.status = statusFilter;
      const res = await axiosInstance.get<{ tickets: Ticket[]; pagination: any }>('/api/v1/admin/support', { params });
      setTickets(res.data.tickets);
      setTotalPages(res.data.pagination.pages);
    } finally {
      setLoading(false);
    }
  };

  const openTicket = async (id: string) => {
    const res = await axiosInstance.get<TicketDetail>(`/api/v1/admin/support/${id}`);
    setSelected(res.data);
    setReplyBody('');
    setView('detail');
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyBody.trim() || !selected) return;
    try {
      setReplying(true);
      await axiosInstance.post(`/api/v1/admin/support/${selected.id}/reply`, { body: replyBody });
      setReplyBody('');
      await openTicket(selected.id);
      fetchTickets();
    } finally {
      setReplying(false);
    }
  };

  const handleStatusChange = async (status: string) => {
    if (!selected) return;
    try {
      setUpdatingStatus(true);
      await axiosInstance.put(`/api/v1/admin/support/${selected.id}/status`, { status });
      setSelected({ ...selected, status });
      window.dispatchEvent(new CustomEvent('admin:badge-refresh'));
      fetchTickets();
    } finally {
      setUpdatingStatus(false);
    }
  };

  // ---- LIST ----
  if (view === 'list') return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-text-primary mb-1">Support Tickets</h1>
          <p className="text-text-secondary">Manage and respond to user tickets</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="bg-bg-base border border-surface-accent rounded-lg px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-500"
        >
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500" />
        </div>
      ) : tickets.length === 0 ? (
        <div className="bg-bg-elevated rounded-xl border border-surface-accent p-12 text-center">
          <MessageSquare size={40} className="mx-auto text-text-muted mb-4" />
          <p className="text-text-secondary">No tickets found.</p>
        </div>
      ) : (
        <div className="bg-bg-elevated rounded-xl border border-surface-accent overflow-hidden">
          <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-bg-base">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Subject</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">User</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Updated</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => openTicket(t.id)}
                  className="border-t border-surface-accent hover:bg-bg-base cursor-pointer transition-colors"
                >
                  <td className="px-6 py-4 text-sm font-medium text-text-primary">{t.subject}</td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-text-primary">{t.user?.fullName ?? '—'}</p>
                    <p className="text-xs text-text-muted">{t.email}</p>
                  </td>
                  <td className="px-6 py-4">{statusBadge(t.status)}</td>
                  <td className="px-6 py-4 text-xs text-text-muted">{new Date(t.updatedAt ?? t.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <button disabled={page === 1} onClick={() => setPage(page - 1)} className="px-3 py-1.5 text-sm bg-bg-elevated border border-surface-accent rounded disabled:opacity-40 hover:border-brand-500 transition-colors">Prev</button>
          <span className="px-3 py-1.5 text-sm text-text-secondary">{page} / {totalPages}</span>
          <button disabled={page === totalPages} onClick={() => setPage(page + 1)} className="px-3 py-1.5 text-sm bg-bg-elevated border border-surface-accent rounded disabled:opacity-40 hover:border-brand-500 transition-colors">Next</button>
        </div>
      )}
    </div>
  );

  // ---- DETAIL ----
  if (!selected) return null;
  return (
    <div className="space-y-6 max-w-3xl">
      <button onClick={() => { setView('list'); setSelected(null); }} className="flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary transition-colors">
        <ArrowLeft size={16} /> Back to tickets
      </button>

      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-text-primary mb-1">{selected.subject}</h1>
          <p className="text-xs text-text-muted">
            {selected.user?.fullName ?? selected.email} · Opened {new Date(selected.createdAt).toLocaleDateString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {statusBadge(selected.status)}
          <select
            value={selected.status}
            onChange={(e) => handleStatusChange(e.target.value)}
            disabled={updatingStatus}
            className="bg-bg-base border border-surface-accent rounded-lg px-3 py-1.5 text-sm text-text-primary outline-none focus:border-brand-500 disabled:opacity-50"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s === 'in_progress' ? 'In Progress' : s.charAt(0).toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Thread */}
      <div className="space-y-3">
        <div className="bg-bg-elevated rounded-xl border border-surface-accent p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary">{selected.user?.fullName ?? selected.email}</span>
            <span className="text-xs text-text-muted">{new Date(selected.createdAt).toLocaleString()}</span>
          </div>
          <p className="text-sm text-text-primary whitespace-pre-wrap">{selected.body}</p>
        </div>

        {selected.replies.map((r) => (
          <div key={r.id} className={`rounded-xl border p-5 ${r.isAdmin ? 'bg-brand-500 bg-opacity-5 border-brand-500 border-opacity-30' : 'bg-bg-elevated border-surface-accent'}`}>
            <div className="flex items-center justify-between mb-3">
              <span className={`text-xs font-semibold ${r.isAdmin ? 'text-brand-400' : 'text-text-secondary'}`}>
                {r.isAdmin ? `Support — ${r.authorName ?? 'Admin'}` : (selected.user?.fullName ?? selected.email)}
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
          <label className="text-sm font-semibold text-text-primary">Admin Reply</label>
          <textarea
            value={replyBody}
            onChange={(e) => setReplyBody(e.target.value)}
            placeholder="Write your response…"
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
