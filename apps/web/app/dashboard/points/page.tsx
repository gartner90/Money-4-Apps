'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Button from '@/components/Button';
import { axiosInstance } from '@/lib/axios';

interface Transaction {
  id: number;
  amount: number;
  status: string;
  kind: string;
  appId: number | null;
  app?: { name: string };
  createdAt: string;
}

interface TransactionsResponse {
  transactions: Transaction[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export default function PointsPage() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [kindFilter, setKindFilter] = useState<string>('');

  useEffect(() => {
    fetchTransactions();
  }, [page, statusFilter, kindFilter]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const params: any = { page, limit: 20 };
      if (statusFilter) params.status = statusFilter;
      if (kindFilter) params.kind = kindFilter;

      const response = await axiosInstance.get<TransactionsResponse>('/api/v1/points/transactions', { params });
      setTransactions(response.data.transactions);
      setTotalPages(response.data.pagination.pages);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching transactions:', err);
      setError(err.response?.data?.message || 'Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'earned':
        return 'text-emerald-400';
      case 'pending':
        return 'text-yellow-400';
      case 'lost':
        return 'text-red-400';
      case 'paid':
        return 'text-blue-400';
      default:
        return 'text-text-secondary';
    }
  };

  const getKindLabel = (kind: string) => {
    const labels: Record<string, string> = {
      app_reward: '📱 App Reward',
      referral_commission: '🤝 Referral Commission',
      prize: '🏆 Prize',
      bonus: '🎁 Bonus',
    };
    return labels[kind] || kind;
  };

  return (
    <div>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-text-primary mb-2">My Points</h1>
          <p className="text-text-secondary">View your transaction history</p>
        </div>

        {/* Filters */}
        <div className="bg-bg-elevated rounded-lg p-6 border border-surface-accent mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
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
                <option value="earned">Earned</option>
                <option value="lost">Lost</option>
                <option value="paid">Paid</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">Type</label>
              <select
                value={kindFilter}
                onChange={(e) => {
                  setKindFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary"
              >
                <option value="">All Types</option>
                <option value="app_reward">App Reward</option>
                <option value="referral_commission">Referral Commission</option>
                <option value="prize">Prize</option>
                <option value="bonus">Bonus</option>
              </select>
            </div>

            <div className="flex items-end">
              <Button
                variant="secondary"
                onClick={() => {
                  setStatusFilter('');
                  setKindFilter('');
                  setPage(1);
                }}
                className="w-full"
              >
                Clear Filters
              </Button>
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-900 bg-opacity-20 border border-red-700 rounded-lg p-4 text-red-300 mb-6">
            {error}
          </div>
        )}

        {/* Transactions Table */}
        <div className="bg-bg-elevated rounded-lg border border-surface-accent overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
              <p className="mt-4 text-text-secondary">Loading transactions...</p>
            </div>
          ) : transactions.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-text-secondary">No transactions found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-surface-accent bg-bg-base">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Date</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Type</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Amount</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">App</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="border-b border-surface-accent hover:bg-bg-base transition-colors">
                      <td className="px-6 py-4 text-sm text-text-secondary">
                        {new Date(tx.createdAt).toLocaleDateString()} {new Date(tx.createdAt).toLocaleTimeString()}
                      </td>
                      <td className="px-6 py-4 text-sm text-text-primary">{getKindLabel(tx.kind)}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-text-primary">{tx.amount.toLocaleString()}</td>
                      <td className="px-6 py-4 text-sm text-text-secondary">{tx.app?.name || '—'}</td>
                      <td className={`px-6 py-4 text-sm font-semibold capitalize ${getStatusColor(tx.status)}`}>
                        {tx.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="mt-6 flex justify-center gap-2">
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
                  className={`px-3 py-2 rounded ${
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
    </div>
  );
}
