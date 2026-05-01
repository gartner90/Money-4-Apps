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
  sourceUser?: { fullName: string };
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
  const [todayPoints, setTodayPoints] = useState(0);
  const [dailyStreakMin, setDailyStreakMin] = useState(20);

  useEffect(() => {
    fetchDailyStats();
    fetchTransactions();
  }, [page, statusFilter, kindFilter]);

  const fetchDailyStats = async () => {
    try {
      const [balanceRes, settingsRes] = await Promise.all([
        axiosInstance.get('/api/v1/points/balance'),
        axiosInstance.get('/api/v1/points/settings'),
      ]);
      setTodayPoints(balanceRes.data.todayPoints || 0);
      setDailyStreakMin(settingsRes.data.dailyStreakMin || 20);
    } catch (err) {
      console.error('Error fetching daily stats:', err);
    }
  };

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
      app_reward: 'App Reward',
      referral_commission: 'Referral Commission',
      prize: 'Prize',
      bonus: 'Bonus',
      streak_penalty: 'Streak Penalty',
    };
    return labels[kind] || kind;
  };

  return (
    <div>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex items-start justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-text-primary mb-2">My Points</h1>
            <p className="text-text-secondary">View your transaction history</p>
          </div>
          <button
            onClick={() => {
              fetchDailyStats();
              fetchTransactions();
              window.dispatchEvent(new Event('refreshBalance'));
            }}
            disabled={loading}
            className="p-2 bg-bg-elevated border border-surface-accent rounded-lg text-text-secondary hover:text-brand-500 hover:border-brand-500 transition-colors disabled:opacity-50"
            title="Refresh"
          >
            <svg
              className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>

        {/* Daily Streak Progress */}
        <div className="bg-bg-elevated rounded-lg p-6 border border-surface-accent mb-6">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-text-primary">Daily Streak Progress</h2>
              <p className="text-xs text-text-secondary mt-0.5">
                {todayPoints >= dailyStreakMin
                  ? '✅ Daily goal reached!'
                  : `${dailyStreakMin - todayPoints} pts to go`}
              </p>
            </div>
            <div className="text-right">
              <span className="text-2xl font-bold text-text-primary">{todayPoints}</span>
              <span className="text-sm text-text-secondary"> / {dailyStreakMin} pts</span>
            </div>
          </div>
          <div className="w-full bg-bg-base rounded-full h-3 overflow-hidden">
            <div
              className={`h-3 rounded-full transition-all ${todayPoints >= dailyStreakMin ? 'bg-emerald-500' : 'bg-brand-500'}`}
              style={{ width: `${Math.min(100, Math.round((todayPoints / dailyStreakMin) * 100))}%` }}
            />
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-xs text-text-muted">0</span>
            <span className="text-xs text-text-muted">{Math.min(100, Math.round((todayPoints / dailyStreakMin) * 100))}%</span>
            <span className="text-xs text-text-muted">{dailyStreakMin}</span>
          </div>
          {todayPoints > dailyStreakMin && (
            <p className="text-xs text-emerald-400 mt-2">+{todayPoints - dailyStreakMin} pts above goal</p>
          )}
        </div>

        {/* Disclaimer */}
        <div className="border border-yellow-700 border-opacity-50 rounded-lg px-3 py-2 mb-6 flex items-center gap-2">
          <span className="text-yellow-500 text-xs flex-shrink-0">⚠️</span>
          <p className="text-xs text-yellow-600">
            Miss the daily {dailyStreakMin}pt goal? <strong className="text-yellow-500">−100pt penalty</strong> and <strong className="text-yellow-500">no affiliate commissions</strong> for that day.
          </p>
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
                <option value="streak_penalty">Streak Penalty</option>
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
                      <td className="px-6 py-4 text-sm text-text-secondary">
                        {tx.kind === 'referral_commission' ? tx.sourceUser?.fullName : tx.app?.name || '—'}
                      </td>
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
