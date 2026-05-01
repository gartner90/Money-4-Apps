'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import Button from '@/components/Button';
import ConfirmModal from '@/components/ConfirmModal';
import AlertModal from '@/components/AlertModal';
import { axiosInstance } from '@/lib/axios';
import { ArrowLeft } from 'lucide-react';

interface User {
  id: string;
  email: string;
  fullName: string;
  status: string;
  isAdmin: boolean;
  referredByUserId?: string;
  totalPaidUsd: string;
  totalPaidPoints: string;
  balance: string;
  createdAt: string;
  _count?: {
    pointTransactions: number;
    withdrawalRequests: number;
  };
}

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

export default function UserDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [adminLoading, setAdminLoading] = useState(false);
  const [showAdminConfirm, setShowAdminConfirm] = useState(false);
  const [referrerName, setReferrerName] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [transactionsLoading, setTransactionsLoading] = useState(true);
  const [transactionsPage, setTransactionsPage] = useState(1);
  const [transactionsTotalPages, setTransactionsTotalPages] = useState(1);
  const [showTransactions, setShowTransactions] = useState(false);
  const [todayPoints, setTodayPoints] = useState(0);
  const [dailyStreakMin, setDailyStreakMin] = useState(20);
  const [dailyStatsLoading, setDailyStatsLoading] = useState(true);
  const [alert, setAlert] = useState<{ isOpen: boolean; title: string; message: string; type: 'success' | 'error' | 'info' }>({
    isOpen: false,
    title: '',
    message: '',
    type: 'info',
  });

  useEffect(() => {
    const fetchUser = async () => {
      try {
        setLoading(true);
        const response = await axiosInstance.get(`/api/v1/admin/users/${params.id}`);
        setUser(response.data);
        setError(null);

        // Fetch referrer name if referredByUserId exists
        if (response.data.referredByUserId) {
          try {
            const referrerResponse = await axiosInstance.get(`/api/v1/admin/users/${response.data.referredByUserId}`);
            setReferrerName(referrerResponse.data.fullName);
          } catch (err) {
            console.error('Error fetching referrer:', err);
          }
        }

        // Fetch daily stats
        try {
          const [balanceRes, settingsRes] = await Promise.all([
            axiosInstance.get(`/api/v1/admin/users/${params.id}/today-points`),
            axiosInstance.get('/api/v1/points/settings'),
          ]);
          setTodayPoints(balanceRes.data.todayPoints || 0);
          setDailyStreakMin(settingsRes.data.dailyStreakMin || 20);
        } catch (err) {
          console.error('Error fetching daily stats:', err);
        } finally {
          setDailyStatsLoading(false);
        }
      } catch (err: any) {
        console.error('Error fetching user:', err);
        setError(err.response?.data?.message || 'Failed to load user');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [params.id]);

  const fetchTransactions = async (page: number) => {
    try {
      setTransactionsLoading(true);
      const response = await axiosInstance.get<TransactionsResponse>(
        `/api/v1/admin/users/${params.id}/transactions`,
        { params: { page, limit: 20 } }
      );
      setTransactions(response.data.transactions);
      setTransactionsTotalPages(response.data.pagination.pages);
    } catch (err) {
      console.error('Error fetching transactions:', err);
    } finally {
      setTransactionsLoading(false);
    }
  };

  useEffect(() => {
    if (showTransactions) {
      fetchTransactions(transactionsPage);
    }
  }, [transactionsPage, showTransactions, params.id]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newPassword || !confirmPassword) {
      setAlert({ isOpen: true, title: 'Error', message: 'Please fill in all password fields', type: 'error' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setAlert({ isOpen: true, title: 'Error', message: 'Passwords do not match', type: 'error' });
      return;
    }

    if (newPassword.length < 6) {
      setAlert({ isOpen: true, title: 'Error', message: 'Password must be at least 6 characters', type: 'error' });
      return;
    }

    try {
      setPasswordLoading(true);
      await axiosInstance.post(`/api/v1/admin/users/${params.id}/change-password`, {
        newPassword,
      });
      setAlert({ isOpen: true, title: 'Success', message: 'Password updated successfully', type: 'success' });
      setShowPasswordModal(false);
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setAlert({ isOpen: true, title: 'Error', message: err.response?.data?.message || 'Failed to update password', type: 'error' });
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleToggleAdmin = () => {
    setShowAdminConfirm(true);
  };

  const handleConfirmAdminChange = async () => {
    const newAdminStatus = !user.isAdmin;

    try {
      setAdminLoading(true);
      await axiosInstance.put(`/api/v1/admin/users/${params.id}/admin`, {
        isAdmin: newAdminStatus,
      });
      setUser({ ...user, isAdmin: newAdminStatus });
      setShowAdminConfirm(false);
      setAlert({ isOpen: true, title: 'Success', message: `User ${newAdminStatus ? 'promoted to' : 'removed from'} admin`, type: 'success' });
    } catch (err: any) {
      setAlert({ isOpen: true, title: 'Error', message: err.response?.data?.message || 'Failed to update admin status', type: 'error' });
    } finally {
      setAdminLoading(false);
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

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
        <p className="mt-4 text-text-secondary">Loading user...</p>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="bg-red-900 bg-opacity-20 border border-red-700 rounded-lg p-6 text-red-300">
        <p>{error || 'User not found'}</p>
        <Button variant="secondary" onClick={() => router.back()} className="mt-4">
          Go Back
        </Button>
      </div>
    );
  }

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

      {/* Admin Status Confirm Modal */}
      <ConfirmModal
        isOpen={showAdminConfirm}
        title={user.isAdmin ? 'Remove Admin' : 'Make Admin'}
        message={
          user.isAdmin
            ? `Are you sure you want to remove ${user.fullName} from admin?`
            : `Are you sure you want to make ${user.fullName} an admin?`
        }
        confirmText={user.isAdmin ? 'Remove Admin' : 'Make Admin'}
        cancelText="Cancel"
        isDangerous={user.isAdmin}
        isLoading={adminLoading}
        onConfirm={handleConfirmAdminChange}
        onCancel={() => setShowAdminConfirm(false)}
      />

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div className="bg-bg-elevated rounded-lg p-8 border border-surface-accent mb-6">
          <h2 className="text-2xl font-bold text-text-primary mb-6">Change Password</h2>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">Confirm Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted"
              />
            </div>
            <div className="flex gap-3">
              <Button variant="primary" type="submit" disabled={passwordLoading}>
                {passwordLoading ? 'Updating...' : 'Update Password'}
              </Button>
              <Button
                variant="secondary"
                type="button"
                onClick={() => {
                  setShowPasswordModal(false);
                  setNewPassword('');
                  setConfirmPassword('');
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}

      <div className="flex items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <Button
            variant="secondary"
            onClick={() => router.back()}
            className="flex items-center gap-2"
          >
            <ArrowLeft size={16} />
            Back
          </Button>
          <h1 className="text-3xl font-bold text-text-primary">{user.fullName}</h1>
        </div>
        <Button
          variant="primary"
          onClick={() => setShowPasswordModal(true)}
        >
          Change Password
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* User Info */}
        <div className="bg-bg-elevated rounded-lg p-6 border border-surface-accent">
          <h2 className="text-xl font-bold text-text-primary mb-4">User Information</h2>
          <div className="space-y-3">
            <div>
              <p className="text-xs text-text-muted mb-1">Email</p>
              <p className="text-sm text-text-primary">{user.email}</p>
            </div>
            <div>
              <p className="text-xs text-text-muted mb-1">Status</p>
              <p className={`text-sm font-semibold ${user.status === 'active' ? 'text-green-400' : 'text-yellow-400'}`}>
                {user.status.toUpperCase()}
              </p>
            </div>
            <div>
              <p className="text-xs text-text-muted mb-1">Role</p>
              <div className="flex items-center gap-3">
                <p className={`text-sm font-semibold ${user.isAdmin ? 'text-purple-400' : 'text-text-muted'}`}>
                  {user.isAdmin ? 'ADMIN' : 'USER'}
                </p>
                <Button
                  variant={user.isAdmin ? 'secondary' : 'primary'}
                  onClick={handleToggleAdmin}
                  disabled={adminLoading}
                  className="text-xs py-1 px-2"
                >
                  {adminLoading ? 'Updating...' : user.isAdmin ? 'Remove Admin' : 'Make Admin'}
                </Button>
              </div>
            </div>
            <div>
              <p className="text-xs text-text-muted mb-1">Joined</p>
              <p className="text-sm text-text-primary">{new Date(user.createdAt).toLocaleDateString()}</p>
            </div>
            {user.referredByUserId && (
              <div>
                <p className="text-xs text-text-muted mb-1">Referred By</p>
                <Link href={`/admin/users/${user.referredByUserId}`} className="text-sm text-brand-500 hover:text-brand-400 font-semibold">
                  {referrerName ? `${referrerName} (ID: ${user.referredByUserId})` : `ID: ${user.referredByUserId}`}
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Financial Info */}
        <div className="bg-bg-elevated rounded-lg p-6 border border-surface-accent">
          <h2 className="text-xl font-bold text-text-primary mb-4">Financial Summary</h2>
          <div className="space-y-3">
            <div>
              <p className="text-xs text-text-muted mb-1">Balance (Points)</p>
              <p className="text-sm font-semibold text-brand-500">{Number(user.balance).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-xs text-text-muted mb-1">Total Paid Points</p>
              <p className="text-sm text-text-primary">{Number(user.totalPaidPoints).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-xs text-text-muted mb-1">Total Paid (USD)</p>
              <p className="text-sm font-semibold text-green-400">${Number(user.totalPaidUsd).toFixed(2)}</p>
            </div>
          </div>
        </div>

        {/* Activity */}
        <div className="bg-bg-elevated rounded-lg p-6 border border-surface-accent">
          <h2 className="text-xl font-bold text-text-primary mb-4">Activity</h2>
          <div className="space-y-3">
            <div>
              <p className="text-xs text-text-muted mb-1">Point Transactions</p>
              <p className="text-sm font-semibold text-text-primary">{user._count?.pointTransactions || 0}</p>
            </div>
            <div>
              <p className="text-xs text-text-muted mb-1">Withdrawal Requests</p>
              <p className="text-sm font-semibold text-text-primary">{user._count?.withdrawalRequests || 0}</p>
            </div>
            <Button
              variant="primary"
              onClick={() => {
                setShowTransactions(!showTransactions);
                if (!showTransactions) {
                  setTransactionsPage(1);
                }
              }}
              className="w-full mt-4"
            >
              {showTransactions ? 'Hide Transactions' : 'View Transactions'}
            </Button>
          </div>
        </div>

        {/* Daily Streak Progress */}
        {!dailyStatsLoading && (
          <div className="bg-bg-elevated rounded-lg p-6 border border-surface-accent">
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
        )}
      </div>

      {/* Transactions Section */}
      {showTransactions && (
        <div className="bg-bg-elevated rounded-lg border border-surface-accent overflow-hidden">
          <div className="px-6 py-4 border-b border-surface-accent">
            <h2 className="text-lg font-bold text-text-primary">Transaction History</h2>
          </div>

          {transactionsLoading ? (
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

          {/* Pagination */}
          {!transactionsLoading && transactionsTotalPages > 1 && (
            <div className="px-6 py-4 border-t border-surface-accent flex justify-center gap-2">
              <Button
                variant="secondary"
                onClick={() => setTransactionsPage(Math.max(1, transactionsPage - 1))}
                disabled={transactionsPage === 1}
                className="text-xs"
              >
                Previous
              </Button>
              <div className="flex items-center gap-1">
                {Array.from({ length: transactionsTotalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => setTransactionsPage(p)}
                    className={`px-2 py-1 rounded text-xs ${
                      transactionsPage === p
                        ? 'bg-brand-500 text-white'
                        : 'bg-bg-base border border-surface-accent text-text-primary hover:border-brand-500'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <Button
                variant="secondary"
                onClick={() => setTransactionsPage(Math.min(transactionsTotalPages, transactionsPage + 1))}
                disabled={transactionsPage === transactionsTotalPages}
                className="text-xs"
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
