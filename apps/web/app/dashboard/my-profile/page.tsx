'use client';

import { useAuth } from '@/lib/auth';
import { useState, useEffect } from 'react';
import Button from '@/components/Button';
import { axiosInstance } from '@/lib/axios';
import { User, Lock, Mail, Users } from 'lucide-react';

interface Referrer {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
}

export default function SettingsPage() {
  const { user, updateUserData } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [referrer, setReferrer] = useState<Referrer | null>(null);
  const [referrerLoading, setReferrerLoading] = useState(true);

  const [formData, setFormData] = useState({
    fullName: user?.fullName || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [activeTab, setActiveTab] = useState<'profile' | 'password'>('profile');

  // Fetch referrer information
  useEffect(() => {
    const fetchReferrer = async () => {
      try {
        setReferrerLoading(true);
        const response = await axiosInstance.get('/api/v1/referrals/referrer');
        setReferrer(response.data);
      } catch (err) {
        // No referrer is ok
        setReferrer(null);
      } finally {
        setReferrerLoading(false);
      }
    };

    fetchReferrer();
  }, []);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!formData.fullName.trim()) {
      setError('Full name is required');
      return;
    }

    try {
      setLoading(true);
      const response = await axiosInstance.put('/api/v1/auth/profile', {
        fullName: formData.fullName,
      });

      setSuccess('Profile updated successfully!');

      // Update user in context with the response data
      if (response.data.user) {
        updateUserData({
          fullName: response.data.user.fullName,
        });
      }

      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!formData.currentPassword || !formData.newPassword || !formData.confirmPassword) {
      setError('All password fields are required');
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    if (formData.newPassword.length < 8) {
      setError('New password must be at least 8 characters');
      return;
    }

    try {
      setLoading(true);
      const response = await axiosInstance.put('/api/v1/auth/profile', {
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
      });

      setSuccess('Password changed successfully!');

      // Update user in context with the response data
      if (response.data.user) {
        updateUserData({
          fullName: response.data.user.fullName,
        });
      }

      setFormData({
        ...formData,
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });

      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-text-primary mb-2">Settings</h1>
        <p className="text-text-secondary">Manage your account and preferences</p>
      </div>

      {/* Alerts */}
      {error && (
        <div className="bg-red-900 bg-opacity-20 border border-red-700 rounded-lg p-4 text-red-300">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-emerald-900 bg-opacity-20 border border-emerald-700 rounded-lg p-4 text-emerald-300">
          {success}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-4 border-b border-surface-accent">
        <button
          onClick={() => {
            setActiveTab('profile');
            setError(null);
            setSuccess(null);
          }}
          className={`px-4 py-3 font-semibold border-b-2 transition-colors ${
            activeTab === 'profile'
              ? 'text-brand-500 border-brand-500'
              : 'text-text-secondary border-transparent hover:text-text-primary'
          }`}
        >
          <div className="flex items-center gap-2">
            <User size={18} />
            Profile
          </div>
        </button>
        <button
          onClick={() => {
            setActiveTab('password');
            setError(null);
            setSuccess(null);
          }}
          className={`px-4 py-3 font-semibold border-b-2 transition-colors ${
            activeTab === 'password'
              ? 'text-brand-500 border-brand-500'
              : 'text-text-secondary border-transparent hover:text-text-primary'
          }`}
        >
          <div className="flex items-center gap-2">
            <Lock size={18} />
            Password
          </div>
        </button>
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <div className="space-y-6">
          {/* Profile Information */}
          <div className="bg-bg-elevated rounded-lg border border-surface-accent p-6 max-w-2xl">
            <h2 className="text-xl font-bold text-text-primary mb-6">Profile Information</h2>

            <form onSubmit={handleProfileSubmit} className="space-y-4">
              {/* Full Name */}
              <div>
                <label className="block text-sm font-semibold text-text-primary mb-2">
                  Full Name
                </label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted focus:border-brand-500 outline-none"
                  placeholder="Your full name"
                />
              </div>

              {/* Email (Read-only) */}
              <div>
                <label className="block text-sm font-semibold text-text-primary mb-2">
                  <div className="flex items-center gap-2">
                    <Mail size={16} />
                    Email Address
                  </div>
                </label>
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="w-full bg-surface-accent border border-surface-accent rounded px-3 py-2 text-text-muted cursor-not-allowed"
                />
                <p className="text-xs text-text-muted mt-1">
                  Email cannot be changed
                </p>
              </div>

              {/* Submit Button */}
              <div className="flex gap-3 pt-4">
                <Button
                  type="submit"
                  variant="primary"
                  disabled={loading || formData.fullName === user?.fullName}
                >
                  {loading ? 'Saving...' : 'Save Changes'}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setFormData({
                      fullName: user?.fullName || '',
                      currentPassword: '',
                      newPassword: '',
                      confirmPassword: '',
                    });
                    setError(null);
                    setSuccess(null);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>

          {/* Referrer Information */}
          <div className="bg-bg-elevated rounded-lg border border-surface-accent p-6 max-w-2xl">
            <h2 className="text-xl font-bold text-text-primary mb-6 flex items-center gap-2">
              <Users size={20} />
              Your Referrer
            </h2>

            {referrerLoading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-brand-500" />
              </div>
            ) : referrer ? (
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-text-secondary mb-1">Name</p>
                  <p className="text-sm font-semibold text-text-primary">{referrer.fullName}</p>
                </div>
                <div>
                  <p className="text-xs text-text-secondary mb-1">Email</p>
                  <p className="text-sm text-text-primary">{referrer.email}</p>
                </div>
                <div>
                  <p className="text-xs text-text-secondary mb-1">Member Since</p>
                  <p className="text-sm text-text-primary">
                    {new Date(referrer.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-text-secondary">No referrer</p>
                <p className="text-xs text-text-muted mt-2">
                  You registered without a referral code
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Password Tab */}
      {activeTab === 'password' && (
        <div className="bg-bg-elevated rounded-lg border border-surface-accent p-6 max-w-2xl">
          <h2 className="text-xl font-bold text-text-primary mb-6">Change Password</h2>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            {/* Current Password */}
            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">
                Current Password
              </label>
              <input
                type="password"
                value={formData.currentPassword}
                onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })}
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted focus:border-brand-500 outline-none"
                placeholder="••••••••"
              />
            </div>

            {/* New Password */}
            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">
                New Password
              </label>
              <input
                type="password"
                value={formData.newPassword}
                onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted focus:border-brand-500 outline-none"
                placeholder="••••••••"
              />
              <p className="text-xs text-text-muted mt-1">
                Password must be at least 8 characters
              </p>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">
                Confirm New Password
              </label>
              <input
                type="password"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted focus:border-brand-500 outline-none"
                placeholder="••••••••"
              />
            </div>

            {/* Password Requirements */}
            <div className="bg-bg-base rounded p-4 text-xs text-text-secondary space-y-1">
              <p className="font-semibold">Password requirements:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>At least 8 characters</li>
                <li>Mix of uppercase and lowercase letters</li>
                <li>At least one number</li>
                <li>At least one special character (!@#$%^&*)</li>
              </ul>
            </div>

            {/* Submit Button */}
            <div className="flex gap-3 pt-4">
              <Button type="submit" variant="primary" disabled={loading}>
                {loading ? 'Updating...' : 'Change Password'}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setFormData({
                    ...formData,
                    currentPassword: '',
                    newPassword: '',
                    confirmPassword: '',
                  });
                  setError(null);
                  setSuccess(null);
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Additional Info */}
      <div className="bg-blue-900 bg-opacity-20 border border-blue-700 rounded-lg p-4">
        <p className="text-sm text-blue-300">
          <strong>💡 Tip:</strong> Keep your account secure by using a strong, unique password and updating it regularly.
        </p>
      </div>
    </div>
  );
}
