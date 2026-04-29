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
      } catch (err: any) {
        console.error('Error fetching user:', err);
        setError(err.response?.data?.message || 'Failed to load user');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [params.id]);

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
          </div>
        </div>
      </div>
    </div>
  );
}
