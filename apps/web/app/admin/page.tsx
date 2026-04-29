'use client';

import { useEffect, useState } from 'react';
import Button from '@/components/Button';
import { axiosInstance } from '@/lib/axios';
import { Users, Smartphone, CreditCard, Trophy, Settings, BarChart3, FileText } from 'lucide-react';

interface DashboardSummary {
  totalUsers: number;
  activeUsers: number;
  totalPointsEarned: number;
  totalPaidUsd: number;
  pendingWithdrawalUsd: number;
}

export default function AdminDashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get<DashboardSummary>('/api/v1/admin/dashboard');
      setSummary(response.data);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching dashboard:', err);
      setError(err.response?.data?.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
        <p className="mt-4 text-text-secondary">Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900 bg-opacity-20 border border-red-700 rounded-lg p-6 text-red-300">
        <p>{error}</p>
        <Button variant="secondary" onClick={fetchDashboard} className="mt-4">
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold text-text-primary mb-2">Admin Dashboard</h1>
        <p className="text-text-secondary">Platform overview and key metrics</p>
      </div>

      {/* KPI Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Total Users */}
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-6 text-white shadow-lg">
            <p className="text-sm opacity-90 mb-1">Total Users</p>
            <p className="text-3xl font-bold">{summary.totalUsers.toLocaleString()}</p>
            <p className="text-xs opacity-75 mt-2">{summary.activeUsers} active</p>
          </div>

          {/* Total Points Earned */}
          <div className="bg-gradient-to-br from-brand-500 to-brand-600 rounded-lg p-6 text-white shadow-lg">
            <p className="text-sm opacity-90 mb-1">Total Points Earned</p>
            <p className="text-3xl font-bold">{summary.totalPointsEarned.toLocaleString()}</p>
            <p className="text-xs opacity-75 mt-2">All time</p>
          </div>

          {/* Total Paid USD */}
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-lg p-6 text-white shadow-lg">
            <p className="text-sm opacity-90 mb-1">Total Paid (USD)</p>
            <p className="text-3xl font-bold">${Number(summary.totalPaidUsd || 0).toFixed(2)}</p>
            <p className="text-xs opacity-75 mt-2">Withdrawn</p>
          </div>

          {/* Pending Withdrawals */}
          <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-lg p-6 text-white shadow-lg">
            <p className="text-sm opacity-90 mb-1">Pending Withdrawals</p>
            <p className="text-3xl font-bold">${Number(summary.pendingWithdrawalUsd || 0).toFixed(2)}</p>
            <p className="text-xs opacity-75 mt-2">Awaiting approval</p>
          </div>

          {/* Active Rate */}
          <div className="bg-gradient-to-br from-admin-blue to-admin-blue-dark rounded-lg p-6 text-white shadow-lg">
            <p className="text-sm opacity-90 mb-1">Active Users %</p>
            <p className="text-3xl font-bold">
              {summary.totalUsers > 0 ? ((summary.activeUsers / summary.totalUsers) * 100).toFixed(1) : '0'}%
            </p>
            <p className="text-xs opacity-75 mt-2">Engagement</p>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <a href="/admin/users" className="bg-bg-elevated border border-surface-accent rounded-lg p-6 hover:border-brand-500 hover:bg-bg-overlay transition-all text-left group">
          <div className="flex items-center gap-2 mb-2">
            <Users size={20} className="text-text-primary group-hover:text-brand-500 transition-colors" />
            <p className="text-lg font-semibold text-text-primary group-hover:text-brand-500 transition-colors">
              Manage Users
            </p>
          </div>
          <p className="text-text-secondary text-sm">View and manage user accounts</p>
        </a>

        <a href="/admin/apps" className="bg-bg-elevated border border-surface-accent rounded-lg p-6 hover:border-brand-500 hover:bg-bg-overlay transition-all text-left group">
          <div className="flex items-center gap-2 mb-2">
            <Smartphone size={20} className="text-text-primary group-hover:text-brand-500 transition-colors" />
            <p className="text-lg font-semibold text-text-primary group-hover:text-brand-500 transition-colors">
              Manage Apps
            </p>
          </div>
          <p className="text-text-secondary text-sm">Add, edit, or remove apps</p>
        </a>

        <a href="/admin/withdrawals" className="bg-bg-elevated border border-surface-accent rounded-lg p-6 hover:border-brand-500 hover:bg-bg-overlay transition-all text-left group">
          <div className="flex items-center gap-2 mb-2">
            <CreditCard size={20} className="text-text-primary group-hover:text-brand-500 transition-colors" />
            <p className="text-lg font-semibold text-text-primary group-hover:text-brand-500 transition-colors">
              Approve Withdrawals
            </p>
          </div>
          <p className="text-text-secondary text-sm">Review pending withdrawal requests</p>
        </a>

        <a href="/admin/prizes" className="bg-bg-elevated border border-surface-accent rounded-lg p-6 hover:border-brand-500 hover:bg-bg-overlay transition-all text-left group">
          <div className="flex items-center gap-2 mb-2">
            <Trophy size={20} className="text-text-primary group-hover:text-brand-500 transition-colors" />
            <p className="text-lg font-semibold text-text-primary group-hover:text-brand-500 transition-colors">
              Configure Prizes
            </p>
          </div>
          <p className="text-text-secondary text-sm">Set up weekly prize positions</p>
        </a>

        <a href="/admin/settings" className="bg-bg-elevated border border-surface-accent rounded-lg p-6 hover:border-brand-500 hover:bg-bg-overlay transition-all text-left group">
          <div className="flex items-center gap-2 mb-2">
            <Settings size={20} className="text-text-primary group-hover:text-brand-500 transition-colors" />
            <p className="text-lg font-semibold text-text-primary group-hover:text-brand-500 transition-colors">
              Platform Settings
            </p>
          </div>
          <p className="text-text-secondary text-sm">Configure system parameters</p>
        </a>

        <div className="bg-bg-elevated border border-surface-accent rounded-lg p-6 opacity-50">
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 size={20} className="text-text-primary" />
            <p className="text-lg font-semibold text-text-primary">Reports</p>
          </div>
          <p className="text-text-secondary text-sm">Coming soon...</p>
        </div>
      </div>

      {/* Info Box */}
      <div className="bg-blue-900 bg-opacity-20 border border-blue-700 rounded-lg p-6">
        <div className="flex items-start gap-3">
          <FileText size={20} className="text-blue-300 mt-1 flex-shrink-0" />
          <p className="text-blue-300">
            <strong>Note:</strong> This admin panel allows you to manage all aspects of the Money4Apps platform.
            Use the sidebar navigation to access different management screens.
          </p>
        </div>
      </div>
    </div>
  );
}
