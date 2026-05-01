'use client';

import { useEffect, useState } from 'react';
import Button from '@/components/Button';
import AlertModal from '@/components/AlertModal';
import { axiosInstance } from '@/lib/axios';

interface WithdrawalRequest {
  id: number;
  userId: number;
  methodId: number;
  amountPoints: number;
  amountUsd: number;
  status: string;
  createdAt: string;
  user?: { id: number; email: string; fullName: string };
  method?: { name: string };
}

interface WithdrawalsResponse {
  withdrawals: WithdrawalRequest[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export default function WithdrawalsPage() {
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [alert, setAlert] = useState<{ isOpen: boolean; title: string; message: string; type: 'success' | 'error' | 'info' }>({
    isOpen: false,
    title: '',
    message: '',
    type: 'info',
  });

  useEffect(() => {
    fetchWithdrawals();
  }, [page, statusFilter]);

  const fetchWithdrawals = async () => {
    try {
      setLoading(true);
      const params: any = { page, limit: 15 };
      if (statusFilter) params.status = statusFilter;

      const response = await axiosInstance.get<WithdrawalsResponse>('/api/v1/admin/withdrawals', { params });
      setWithdrawals(response.data.withdrawals);
      setTotalPages(response.data.pagination.pages);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching withdrawals:', err);
      setError(err.response?.data?.message || 'Failed to load withdrawals');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (withdrawalId: number) => {
    try {
      await axiosInstance.post(`/api/v1/admin/withdrawals/${withdrawalId}/approve`);
      setWithdrawals(withdrawals.map((w) => (w.id === withdrawalId ? { ...w, status: 'approved' } : w)));
      window.dispatchEvent(new CustomEvent('admin:badge-refresh'));
      setAlert({ isOpen: true, title: 'Success', message: 'Withdrawal approved successfully', type: 'success' });
    } catch (err: any) {
      setAlert({ isOpen: true, title: 'Error', message: err.response?.data?.message || 'Failed to approve withdrawal', type: 'error' });
    }
  };

  const handleReject = async (withdrawalId: number) => {
    if (!rejectReason.trim()) {
      setAlert({ isOpen: true, title: 'Error', message: 'Please provide a rejection reason', type: 'error' });
      return;
    }

    try {
      await axiosInstance.post(`/api/v1/admin/withdrawals/${withdrawalId}/reject`, {
        reason: rejectReason,
      });
      setWithdrawals(withdrawals.map((w) => (w.id === withdrawalId ? { ...w, status: 'rejected' } : w)));
      setSelectedId(null);
      setRejectReason('');
      window.dispatchEvent(new CustomEvent('admin:badge-refresh'));
      setAlert({ isOpen: true, title: 'Success', message: 'Withdrawal rejected successfully', type: 'success' });
    } catch (err: any) {
      setAlert({ isOpen: true, title: 'Error', message: err.response?.data?.message || 'Failed to reject withdrawal', type: 'error' });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'text-yellow-400 bg-yellow-900 bg-opacity-20';
      case 'approved':
        return 'text-emerald-400 bg-emerald-900 bg-opacity-20';
      case 'rejected':
        return 'text-red-400 bg-red-900 bg-opacity-20';
      default:
        return 'text-text-secondary';
    }
  };

  return (
    <div className="space-y-6">
      {/* Alert Modal */}
      <AlertModal
        isOpen={alert.isOpen}
        title={alert.title}
        message={alert.message}
        type={alert.type}
        onClose={() => setAlert({ ...alert, isOpen: false })}
      />

      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-text-primary mb-2">Withdrawal Requests</h1>
        <p className="text-text-secondary">Review and approve user withdrawal requests</p>
      </div>

      {/* Status Filter */}
      <div className="bg-bg-elevated rounded-lg p-6 border border-surface-accent">
        <div className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="block text-sm font-semibold text-text-primary mb-2">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary"
            >
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          <Button
            variant="secondary"
            onClick={() => {
              setStatusFilter('pending');
              setPage(1);
            }}
          >
            Clear Filters
          </Button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-900 bg-opacity-20 border border-red-700 rounded-lg p-4 text-red-300">
          {error}
        </div>
      )}

      {/* Withdrawals Table */}
      <div className="bg-bg-elevated rounded-lg border border-surface-accent overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
            <p className="mt-4 text-text-secondary">Loading withdrawals...</p>
          </div>
        ) : withdrawals.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-text-secondary">No withdrawal requests found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-surface-accent bg-bg-base">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">User</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Amount</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Method</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Date</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Status</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Actions</th>
                </tr>
              </thead>
              <tbody>
                {withdrawals.map((wr) => (
                  <tr key={wr.id} className="border-b border-surface-accent hover:bg-bg-base transition-colors">
                    <td className="px-6 py-4">
                      <div className="text-sm font-semibold text-text-primary">{wr.user?.fullName}</div>
                      <div className="text-xs text-text-secondary">{wr.user?.email}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-semibold text-text-primary">${parseFloat(wr.amountUsd).toFixed(2)}</div>
                      <div className="text-xs text-text-secondary">{wr.amountPoints.toLocaleString()} pts</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-text-secondary">{wr.method?.name || '—'}</td>
                    <td className="px-6 py-4 text-sm text-text-secondary">
                      {new Date(wr.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded text-sm font-semibold capitalize ${getStatusColor(wr.status)}`}>
                        {wr.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {wr.status === 'pending' ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleApprove(wr.id)}
                            className="text-xs font-semibold text-emerald-500 hover:text-emerald-400"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => setSelectedId(wr.id)}
                            className="text-xs font-semibold text-red-500 hover:text-red-400"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-text-secondary">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {selectedId && (
        <div className="bg-bg-elevated rounded-lg p-6 border border-surface-accent">
          <h3 className="text-xl font-bold text-text-primary mb-4">Reject Withdrawal</h3>
          <p className="text-text-secondary mb-4">Provide a reason for rejecting this withdrawal request:</p>

          <textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g., Invalid payment method details"
            rows={3}
            className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted mb-4"
          />

          <div className="flex gap-3">
            <Button
              variant="danger"
              onClick={() => handleReject(selectedId)}
              disabled={!rejectReason.trim()}
            >
              Confirm Rejection
            </Button>
            <Button variant="secondary" onClick={() => setSelectedId(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1}
          >
            Previous
          </Button>
          <div className="flex items-center gap-2">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`px-3 py-2 rounded text-sm ${
                  page === p
                    ? 'bg-brand-500 text-white'
                    : 'bg-bg-elevated border border-surface-accent text-text-primary hover:border-brand-500'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <Button
            variant="secondary"
            onClick={() => setPage(Math.min(totalPages, page + 1))}
            disabled={page === totalPages}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
