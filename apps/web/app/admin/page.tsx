'use client';

import { useEffect, useState } from 'react';
import Button from '@/components/Button';
import { axiosInstance } from '@/lib/axios';
import { Users, Smartphone, CreditCard, Trophy, Settings, BarChart3, FileText, Play, Trash2 } from 'lucide-react';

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
  const [processingStreak, setProcessingStreak] = useState(false);
  const [cleaningData, setCleaningData] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isLocalhost, setIsLocalhost] = useState(false);
  const [seedUserId, setSeedUserId] = useState('257');
  const [seedAmount, setSeedAmount] = useState('1000');
  const [seedingData, setSeedingData] = useState(false);

  useEffect(() => {
    fetchDashboard();
    // Check if running on localhost
    setIsLocalhost(typeof window !== 'undefined' && window.location.hostname === 'localhost');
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

  const handleProcessDailyStreak = async () => {
    try {
      setProcessingStreak(true);
      await axiosInstance.post('/api/v1/admin/process-daily-streak');
      setSuccessMessage('✅ Daily streak processing completed successfully!');
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      console.error('Error processing daily streak:', err);
      setError(err.response?.data?.message || 'Failed to process daily streak');
    } finally {
      setProcessingStreak(false);
    }
  };

  const handleCleanPointsData = async () => {
    if (!confirm('Are you sure? This will delete all point transactions and daily streak records.')) {
      return;
    }

    try {
      setCleaningData(true);
      const response = await axiosInstance.post('/api/v1/admin/clean-points-data');
      setSuccessMessage(`✅ Cleaned ${response.data.deletedTransactions} transactions and ${response.data.deletedStreaks} streak records`);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      console.error('Error cleaning data:', err);
      setError(err.response?.data?.message || 'Failed to clean data');
    } finally {
      setCleaningData(false);
    }
  };

  const handleSeedTestData = async () => {
    if (!seedUserId || !seedAmount) {
      setError('Please enter both user ID and amount');
      return;
    }

    try {
      setSeedingData(true);
      await axiosInstance.post(`/api/v1/admin/seed-test-data/${seedUserId}/${seedAmount}`);
      setSuccessMessage(`✅ Created ${seedAmount} earned points for user ${seedUserId}`);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      console.error('Error seeding test data:', err);
      setError(err.response?.data?.message || 'Failed to create test data');
    } finally {
      setSeedingData(false);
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
        <h1 className="text-2xl md:text-4xl font-bold text-text-primary mb-2">Admin Dashboard</h1>
        <p className="text-text-secondary">Platform overview and key metrics</p>
      </div>

      {/* KPI Cards */}
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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

      {/* Success Message */}
      {successMessage && (
        <div className="bg-emerald-900 bg-opacity-20 border border-emerald-700 rounded-lg p-4 text-emerald-300">
          {successMessage}
        </div>
      )}

      {/* Testing Tools - Only show on localhost */}
      {isLocalhost && (
        <div className="bg-bg-elevated border border-surface-accent rounded-lg p-6">
          <h2 className="text-lg font-bold text-text-primary mb-4 flex items-center gap-2">
            <Play size={20} />
            Testing Tools
          </h2>
          <p className="text-text-secondary text-sm mb-4">
            Utilities for testing streak processing and data management without waiting for scheduled jobs.
          </p>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Button
                variant="primary"
                onClick={handleProcessDailyStreak}
                disabled={processingStreak}
                className="w-full flex items-center justify-center gap-2"
              >
                <Play size={16} />
                {processingStreak ? 'Processing...' : 'Process Daily Streak'}
              </Button>

              <Button
                variant="secondary"
                onClick={handleCleanPointsData}
                disabled={cleaningData}
                className="w-full flex items-center justify-center gap-2"
              >
                <Trash2 size={16} />
                {cleaningData ? 'Cleaning...' : 'Clean Points Data'}
              </Button>
            </div>

            {/* Create Test Data */}
            <div className="border-t border-surface-accent pt-4">
              <p className="text-text-secondary text-sm mb-3">Create test earned points for a user</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="text-xs text-text-secondary mb-1 block">User ID</label>
                  <input
                    type="number"
                    value={seedUserId}
                    onChange={(e) => setSeedUserId(e.target.value)}
                    className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary text-sm"
                    placeholder="User ID"
                  />
                </div>
                <div>
                  <label className="text-xs text-text-secondary mb-1 block">Amount</label>
                  <input
                    type="number"
                    value={seedAmount}
                    onChange={(e) => setSeedAmount(e.target.value)}
                    className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary text-sm"
                    placeholder="Amount"
                  />
                </div>
                <Button
                  variant="secondary"
                  onClick={handleSeedTestData}
                  disabled={seedingData}
                  className="w-full text-sm"
                >
                  {seedingData ? 'Creating...' : 'Create Points'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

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
