'use client';

import { useAuth } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Button from '@/components/Button';
import { axiosInstance } from '@/lib/axios';
import { TrendingUp, Hourglass, CheckCircle, X, BarChart3, CreditCard, Smartphone, Crown } from 'lucide-react';

interface BalanceData {
  pending: number;
  earned: number;
  lost: number;
  paid: number;
  earnedUsd: number;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [balance, setBalance] = useState<BalanceData | null>(null);
  const [balanceLoading, setBalanceLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchBalance();
  }, []);

  const fetchBalance = async () => {
    try {
      setBalanceLoading(true);
      const response = await axiosInstance.get('/api/v1/points/balance');
      setBalance(response.data);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching balance:', err);
      setError(err.response?.data?.message || 'Failed to load balance');
    } finally {
      setBalanceLoading(false);
    }
  };

  return (
    <div>
      <div className="max-w-6xl mx-auto">

        {user && (
          <div className="space-y-8">
            {/* Welcome Section */}
            <div>
              <h1 className="text-2xl md:text-4xl font-bold text-text-primary mb-2">Welcome, {user.fullName}!</h1>
              <p className="text-text-secondary">{user.email}</p>
            </div>

            {/* Balance Cards */}
            {error && (
              <div className="bg-red-900 bg-opacity-20 border border-red-700 rounded-lg p-4 text-red-300">
                {error}
              </div>
            )}

            {balanceLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="bg-bg-elevated rounded-lg p-6 border border-surface-accent animate-pulse h-32"></div>
                ))}
              </div>
            ) : balance ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Earned Points Card */}
                <div className="bg-gradient-to-br from-brand-500 to-brand-600 rounded-lg p-6 text-white shadow-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp size={20} />
                    <p className="text-sm font-semibold opacity-90">Points Earned</p>
                  </div>
                  <p className="text-3xl font-bold">{balance.earned.toLocaleString()}</p>
                  <p className="text-xs opacity-75 mt-2">${balance.earnedUsd.toFixed(2)} USD</p>
                </div>

                {/* Pending Points Card */}
                <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-lg p-6 text-white shadow-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Hourglass size={20} />
                    <p className="text-sm font-semibold opacity-90">Pending Points</p>
                  </div>
                  <p className="text-3xl font-bold">{balance.pending.toLocaleString()}</p>
                  <p className="text-xs opacity-75 mt-2">Awaiting verification</p>
                </div>

                {/* Paid Points Card */}
                <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-lg p-6 text-white shadow-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle size={20} />
                    <p className="text-sm font-semibold opacity-90">Points Withdrawn</p>
                  </div>
                  <p className="text-3xl font-bold">{balance.paid.toLocaleString()}</p>
                  <p className="text-xs opacity-75 mt-2">Successfully redeemed</p>
                </div>

                {/* Lost Points Card */}
                <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-lg p-6 text-white shadow-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <X size={20} />
                    <p className="text-sm font-semibold opacity-90">Lost Points</p>
                  </div>
                  <p className="text-3xl font-bold">{balance.lost.toLocaleString()}</p>
                  <p className="text-xs opacity-75 mt-2">Missed streaks</p>
                </div>
              </div>
            ) : null}

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={() => router.push('/dashboard/points')}
                className="bg-bg-elevated border border-surface-accent rounded-lg p-6 hover:border-brand-500 hover:bg-bg-overlay transition-all text-left"
              >
                <div className="flex items-center gap-2 mb-2">
                  <BarChart3 size={20} />
                  <p className="text-lg font-semibold text-text-primary">My Points</p>
                </div>
                <p className="text-text-secondary text-sm">View transaction history and stats</p>
              </button>

              <button
                onClick={() => router.push('/dashboard/withdrawals')}
                className="bg-bg-elevated border border-surface-accent rounded-lg p-6 hover:border-brand-500 hover:bg-bg-overlay transition-all text-left"
              >
                <div className="flex items-center gap-2 mb-2">
                  <CreditCard size={20} />
                  <p className="text-lg font-semibold text-text-primary">Withdrawals</p>
                </div>
                <p className="text-text-secondary text-sm">Request or view your withdrawals</p>
              </button>

              <button
                onClick={() => router.push('/dashboard/apps')}
                className="bg-bg-elevated border border-surface-accent rounded-lg p-6 hover:border-brand-500 hover:bg-bg-overlay transition-all text-left"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Smartphone size={20} />
                  <p className="text-lg font-semibold text-text-primary">Apps</p>
                </div>
                <p className="text-text-secondary text-sm">Browse available earning opportunities</p>
              </button>
            </div>

            {user.isAdmin && (
              <div className="mt-8 p-6 bg-[#10a0b9] bg-opacity-20 border border-admin-blue rounded-lg">
                <div className="flex items-center gap-2 mb-4">
                  <Crown size={20} className="text-admin-blue" />
                  <p className="text-admin-blue font-semibold">Admin Access</p>
                </div>
                <Button variant="primary" onClick={() => router.push('/admin')}>Go to Admin Panel</Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
