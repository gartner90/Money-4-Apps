'use client';

import { useEffect, useState } from 'react';
import Button from '@/components/Button';
import Toast from '@/components/Toast';
import { axiosInstance } from '@/lib/axios';

interface Settings {
  pointValueUsd: number;
  level1Percent: number;
  level2Percent: number;
  dailyStreakMin: number;
  minWithdrawalPoints: number;
  emailVerificationRequired: boolean;
  integrityStrictMode: boolean;
  pointsPerApp: number;
  cooldownHoursPerApp: number;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [globalApiKey, setGlobalApiKey] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<Settings>>({});
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get<Settings>('/api/v1/admin/settings');
      setSettings(response.data);
      setFormData(response.data);

      const keyResponse = await axiosInstance.get<{ globalApiKey: string }>('/api/v1/admin/settings/global-api-key');
      setGlobalApiKey(keyResponse.data.globalApiKey);

      setError(null);
    } catch (err: any) {
      console.error('Error fetching settings:', err);
      setError(err.response?.data?.message || 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSaving(true);
      await axiosInstance.post('/api/v1/admin/settings', formData);
      setToast({ message: 'Settings updated successfully!', type: 'success' });
      setError(null);
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || 'Failed to update settings';
      setToast({ message: errorMsg, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
        <p className="mt-4 text-text-secondary">Loading settings...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-text-primary mb-2">Platform Settings</h1>
        <p className="text-text-secondary">Configure global system parameters</p>
      </div>

      {error && (
        <div className="bg-red-900 bg-opacity-20 border border-red-700 rounded-lg p-4 text-red-300">
          {error}
        </div>
      )}

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* API Configuration */}
        <div className="bg-bg-elevated rounded-lg p-6 border border-surface-accent">
          <h2 className="text-xl font-bold text-text-primary mb-4">API Configuration</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">Global API Key</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={globalApiKey}
                  readOnly
                  className="flex-1 bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary font-mono text-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(globalApiKey);
                    setToast({ message: 'Global API Key copied!', type: 'success' });
                  }}
                  className="px-3 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded text-sm font-semibold transition-colors"
                >
                  Copy
                </button>
              </div>
              <p className="text-xs text-text-secondary mt-1">Use this key when calling the points registration API from external apps</p>
            </div>
          </div>
        </div>

        {/* Points Configuration */}
        <div className="bg-bg-elevated rounded-lg p-6 border border-surface-accent">
          <h2 className="text-xl font-bold text-text-primary mb-4">Points Configuration</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">Point Value (USD)</label>
              <input
                type="number"
                step="0.01"
                value={formData.pointValueUsd || ''}
                onChange={(e) => setFormData({ ...formData, pointValueUsd: parseFloat(e.target.value) })}
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary"
              />
              <p className="text-xs text-text-secondary mt-1">USD value of each point</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">Daily Streak Minimum</label>
              <input
                type="number"
                value={formData.dailyStreakMin || ''}
                onChange={(e) => setFormData({ ...formData, dailyStreakMin: parseInt(e.target.value) })}
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary"
              />
              <p className="text-xs text-text-secondary mt-1">Minimum points needed per day to maintain streak</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">Minimum Withdrawal Points</label>
              <input
                type="number"
                value={formData.minWithdrawalPoints || ''}
                onChange={(e) => setFormData({ ...formData, minWithdrawalPoints: parseInt(e.target.value) })}
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary"
              />
              <p className="text-xs text-text-secondary mt-1">Minimum points required to request withdrawal</p>
            </div>
          </div>
        </div>

        {/* App Points Configuration */}
        <div className="bg-bg-elevated rounded-lg p-6 border border-surface-accent">
          <h2 className="text-xl font-bold text-text-primary mb-4">App Points Configuration</h2>
          <p className="text-xs text-text-secondary mb-4">These settings apply to all apps when they are created</p>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">Points Per App</label>
              <input
                type="number"
                value={formData.pointsPerApp || ''}
                onChange={(e) => setFormData({ ...formData, pointsPerApp: parseInt(e.target.value) })}
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary"
              />
              <p className="text-xs text-text-secondary mt-1">Maximum points earned per app interaction</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">Cooldown Hours Per App</label>
              <input
                type="number"
                value={formData.cooldownHoursPerApp || ''}
                onChange={(e) => setFormData({ ...formData, cooldownHoursPerApp: parseInt(e.target.value) })}
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary"
              />
              <p className="text-xs text-text-secondary mt-1">Hours between earning from same app</p>
            </div>
          </div>
        </div>

        {/* Referral Commission */}
        <div className="bg-bg-elevated rounded-lg p-6 border border-surface-accent">
          <h2 className="text-xl font-bold text-text-primary mb-4">Referral Commissions</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">Level 1 Referrer %</label>
              <input
                type="number"
                step="1"
                min="0"
                max="100"
                value={formData.level1Percent || ''}
                onChange={(e) => setFormData({ ...formData, level1Percent: parseInt(e.target.value) })}
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary"
              />
              <p className="text-xs text-text-secondary mt-1">Commission for direct referrer</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">Level 2 Referrer %</label>
              <input
                type="number"
                step="1"
                min="0"
                max="100"
                value={formData.level2Percent || ''}
                onChange={(e) => setFormData({ ...formData, level2Percent: parseInt(e.target.value) })}
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary"
              />
              <p className="text-xs text-text-secondary mt-1">Commission for referrer's referrer</p>
            </div>
          </div>
        </div>

        {/* Features */}
        <div className="bg-bg-elevated rounded-lg p-6 border border-surface-accent">
          <h2 className="text-xl font-bold text-text-primary mb-4">Features</h2>
          <div className="space-y-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.emailVerificationRequired || false}
                onChange={(e) => setFormData({ ...formData, emailVerificationRequired: e.target.checked })}
                className="w-4 h-4"
              />
              <span className="text-text-primary font-semibold">Email Verification Required</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.integrityStrictMode || false}
                onChange={(e) => setFormData({ ...formData, integrityStrictMode: e.target.checked })}
                className="w-4 h-4"
              />
              <span className="text-text-primary font-semibold">Integrity Strict Mode</span>
            </label>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex gap-3">
          <Button variant="primary" type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Settings'}
          </Button>
          <Button variant="secondary" type="button" onClick={fetchSettings}>
            Revert
          </Button>
        </div>
      </form>
    </div>
  );
}
