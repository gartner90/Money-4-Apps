'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Button from '@/components/Button';
import { axiosInstance } from '@/lib/axios';
import { AlertCircle, CheckCircle } from 'lucide-react';

interface WithdrawalMethod {
  id: number;
  name: string;
  label: string | null;
}

interface WithdrawalRequest {
  id: number;
  methodId: number;
  amountPoints: number;
  amountUsd: number;
  status: string;
  createdAt: string;
  processedAt?: string;
  rejectReason?: string;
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

interface BalanceData {
  earned: number;
  earnedUsd: number;
}

export default function WithdrawalsPage() {
  const router = useRouter();
  const [balance, setBalance] = useState<BalanceData | null>(null);
  const [methods, setMethods] = useState<WithdrawalMethod[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [minWithdrawalPoints, setMinWithdrawalPoints] = useState(100);
  const [formData, setFormData] = useState({
    methodId: '',
    amountPoints: '',
    payoutValue: '',
  });

  useEffect(() => {
    fetchData();
  }, [page]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [balanceRes, methodsRes, withdrawalsRes, settingsRes] = await Promise.all([
        axiosInstance.get<BalanceData>('/api/v1/points/balance'),
        axiosInstance.get<WithdrawalMethod[]>('/api/v1/withdrawals/methods'),
        axiosInstance.get<WithdrawalsResponse>('/api/v1/withdrawals', { params: { page, limit: 10 } }),
        axiosInstance.get<{ minWithdrawalPoints: number }>('/api/v1/points/settings'),
      ]);

      setBalance(balanceRes.data);
      setMethods(methodsRes.data);
      setWithdrawals(withdrawalsRes.data.withdrawals);
      setTotalPages(withdrawalsRes.data.pagination.pages);
      setMinWithdrawalPoints(settingsRes.data.minWithdrawalPoints);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching data:', err);
      setError(err.response?.data?.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const selectedMethod = methods.find((m) => m.id === parseInt(formData.methodId));
    const needsPayoutValue = selectedMethod?.label;

    if (!formData.methodId || !formData.amountPoints || (needsPayoutValue && !formData.payoutValue.trim())) {
      setError('Please fill in all fields');
      return;
    }

    const amountPoints = parseInt(formData.amountPoints);

    if (amountPoints <= 0) {
      setError('Amount must be greater than 0');
      return;
    }

    if (!balance || amountPoints > balance.earned) {
      setError('Insufficient points');
      return;
    }

    try {
      setSubmitting(true);

      await axiosInstance.post('/api/v1/withdrawals', {
        methodId: parseInt(formData.methodId),
        amountPoints,
        payoutValue: formData.payoutValue.trim(),
      });

      setSuccess('Withdrawal request created successfully!');
      setFormData({ methodId: '', amountPoints: '', payoutValue: '' });
      setShowModal(false);

      // Refetch
      setTimeout(() => {
        setSuccess(null);
        fetchData();
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create withdrawal');
    } finally {
      setSubmitting(false);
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
    <div>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-text-primary mb-2">Withdrawals</h1>
          <p className="text-text-secondary">Request or view your withdrawal history</p>
        </div>

        {/* Balance Info */}
        {balance && (
          <div className="bg-gradient-to-r from-brand-500 to-brand-600 rounded-lg p-6 text-white mb-6 shadow-lg">
            <p className="text-sm opacity-90 mb-1">Available Points</p>
            <p className="text-3xl font-bold">{balance.earned.toLocaleString()}</p>
            <p className="text-sm opacity-75 mt-2">${balance.earnedUsd.toFixed(2)} USD value</p>
          </div>
        )}

        {/* Minimum Withdrawal Info */}
        <div className="bg-blue-900 bg-opacity-20 border border-blue-700 rounded-lg p-4 mb-6 flex items-start gap-3">
          <AlertCircle size={20} className="text-blue-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-blue-300 font-semibold">Minimum Withdrawal</p>
            <p className="text-blue-300 text-sm mt-1">
              You need at least <span className="font-bold">{minWithdrawalPoints.toLocaleString()} points</span> to request a withdrawal.
              {balance && balance.earned < minWithdrawalPoints && (
                <span className="block mt-1 text-blue-400">
                  You need {(minWithdrawalPoints - balance.earned).toLocaleString()} more points to be eligible.
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Messages */}
        {error && (
          <div className="bg-red-900 bg-opacity-20 border border-red-700 rounded-lg p-4 mb-6 flex items-start gap-3">
            <AlertCircle size={20} className="text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-red-300 font-semibold">Error</p>
              <p className="text-red-300 text-sm mt-1">{error}</p>
            </div>
          </div>
        )}

        {success && (
          <div className="bg-emerald-900 bg-opacity-20 border border-emerald-700 rounded-lg p-4 mb-6 flex items-start gap-3">
            <CheckCircle size={20} className="text-emerald-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-emerald-300 font-semibold">Success</p>
              <p className="text-emerald-300 text-sm mt-1">{success}</p>
            </div>
          </div>
        )}

        {/* New Withdrawal Button */}
        {!showModal && (
          <div className="mb-6">
            <Button variant="primary" onClick={() => setShowModal(true)}>
              + New Withdrawal Request
            </Button>
          </div>
        )}

        {/* New Withdrawal Modal */}
        {showModal && (
          <div className="bg-bg-elevated rounded-lg p-8 border border-surface-accent mb-6">
            <h2 className="text-2xl font-bold text-text-primary mb-6">New Withdrawal Request</h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-text-primary mb-2">Withdrawal Method</label>
                <select
                  value={formData.methodId}
                  onChange={(e) => setFormData({ ...formData, methodId: e.target.value, payoutValue: '' })}
                  className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary"
                >
                  <option value="">Select a method...</option>
                  {methods.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              {(() => {
                const selected = methods.find((m) => m.id === parseInt(formData.methodId));
                if (!selected?.label) return null;
                return (
                  <div>
                    <label className="block text-sm font-semibold text-text-primary mb-2">{selected.label}</label>
                    <input
                      type="text"
                      value={formData.payoutValue}
                      onChange={(e) => setFormData({ ...formData, payoutValue: e.target.value })}
                      placeholder={selected.label}
                      className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted"
                    />
                  </div>
                );
              })()}

              <div>
                <label className="block text-sm font-semibold text-text-primary mb-2">Amount (Points)</label>
                <input
                  type="number"
                  value={formData.amountPoints}
                  onChange={(e) => {
                    setFormData({ ...formData, amountPoints: e.target.value });
                    setError(null);
                  }}
                  placeholder="Enter amount in points"
                  min="1"
                  max={balance?.earned || 0}
                  className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted"
                />
                {formData.amountPoints && balance && (
                  <p className="text-sm text-text-secondary mt-2">
                    ≈ ${((parseInt(formData.amountPoints) / balance.earned) * balance.earnedUsd).toFixed(2)} USD
                  </p>
                )}
              </div>

              <div className="flex gap-3">
                <Button variant="primary" type="submit" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Request'}
                </Button>
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setFormData({ methodId: '', amountPoints: '', payoutValue: '' });
                    setError(null);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Withdrawals List */}
        <div className="bg-bg-elevated rounded-lg border border-surface-accent overflow-hidden">
          <div className="px-6 py-4 border-b border-surface-accent bg-bg-base">
            <h3 className="font-semibold text-text-primary">Your Withdrawal Requests</h3>
          </div>

          {loading ? (
            <div className="p-8 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
              <p className="mt-4 text-text-secondary">Loading withdrawals...</p>
            </div>
          ) : withdrawals.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-text-secondary">No withdrawal requests yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-surface-accent">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Date</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Method</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Amount</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">USD Value</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {withdrawals.map((wr) => (
                    <tr key={wr.id} className="border-b border-surface-accent hover:bg-bg-base transition-colors">
                      <td className="px-6 py-4 text-sm text-text-secondary">
                        {new Date(wr.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-sm text-text-primary">{wr.method?.name || '—'}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-text-primary">
                        {wr.amountPoints.toLocaleString()} pts
                      </td>
                      <td className="px-6 py-4 text-sm text-text-primary">${parseFloat(String(wr.amountUsd)).toFixed(2)}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded text-sm font-semibold capitalize ${getStatusColor(wr.status)}`}>
                          {wr.status}
                        </span>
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
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((p) => (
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
