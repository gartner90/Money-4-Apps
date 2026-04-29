'use client';

import { useEffect, useState } from 'react';
import Button from '@/components/Button';
import ConfirmModal from '@/components/ConfirmModal';
import { axiosInstance } from '@/lib/axios';

interface Prize {
  position: number;
  pointsAwarded: number;
}

interface PreviewPrize {
  position: number;
  userId: number;
  earnedPoints: number;
  prizePoints: number;
}

interface PreviewResponse {
  prizes: PreviewPrize[];
  total: number;
}

export default function PrizesPage() {
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({ position: '', pointsAwarded: '' });
  const [submitting, setSubmitting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [prizeToDelete, setPrizeToDelete] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [alert, setAlert] = useState<{ isOpen: boolean; title: string; message: string; type: 'success' | 'error' | 'info' }>({
    isOpen: false,
    title: '',
    message: '',
    type: 'info',
  });

  useEffect(() => {
    fetchPrizes();
    fetchPreview();
  }, []);

  const fetchPrizes = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get<Prize[]>('/api/v1/admin/prizes');
      setPrizes(response.data);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching prizes:', err);
      setError(err.response?.data?.message || 'Failed to load prizes');
    } finally {
      setLoading(false);
    }
  };

  const fetchPreview = async () => {
    try {
      setPreviewLoading(true);
      const response = await axiosInstance.get<PreviewResponse>('/api/v1/admin/prizes/preview');
      setPreview(response.data);
    } catch (err: any) {
      console.error('Error fetching preview:', err);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.position || !formData.pointsAwarded) {
      setAlert({ isOpen: true, title: 'Error', message: 'Please fill in all fields', type: 'error' });
      return;
    }

    try {
      setSubmitting(true);
      await axiosInstance.post('/api/v1/admin/prizes', {
        position: parseInt(formData.position),
        pointsAwarded: parseInt(formData.pointsAwarded),
      });

      setFormData({ position: '', pointsAwarded: '' });
      setAlert({ isOpen: true, title: 'Success', message: 'Prize created successfully', type: 'success' });
      fetchPrizes();
      fetchPreview();
    } catch (err: any) {
      setAlert({ isOpen: true, title: 'Error', message: err.response?.data?.message || 'Failed to create prize', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (position: number) => {
    setPrizeToDelete(position);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (prizeToDelete === null) return;

    try {
      setDeleteLoading(true);
      await axiosInstance.delete(`/api/v1/admin/prizes/${prizeToDelete}`);
      setShowDeleteConfirm(false);
      setPrizeToDelete(null);
      setAlert({ isOpen: true, title: 'Success', message: 'Prize deleted successfully', type: 'success' });
      fetchPrizes();
      fetchPreview();
    } catch (err: any) {
      setAlert({ isOpen: true, title: 'Error', message: err.response?.data?.message || 'Failed to delete prize', type: 'error' });
    } finally {
      setDeleteLoading(false);
    }
  };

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

      {/* Delete Prize Confirm Modal */}
      <ConfirmModal
        isOpen={showDeleteConfirm}
        title="Delete Prize"
        message={`Are you sure you want to delete the prize at position ${prizeToDelete}?`}
        confirmText="Delete"
        cancelText="Cancel"
        isDangerous={true}
        isLoading={deleteLoading}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setShowDeleteConfirm(false);
          setPrizeToDelete(null);
        }}
      />

      <div>
        <h1 className="text-3xl font-bold text-text-primary mb-2">Weekly Prizes Configuration</h1>
        <p className="text-text-secondary">Set up prize positions and point rewards for top performers</p>
      </div>

      {error && (
        <div className="bg-red-900 bg-opacity-20 border border-red-700 rounded-lg p-4 text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Add Prize Form */}
        <div className="bg-bg-elevated rounded-lg p-6 border border-surface-accent">
          <h2 className="text-xl font-bold text-text-primary mb-4">Add Prize Position</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">Position</label>
              <input
                type="number"
                min="1"
                max="10"
                value={formData.position}
                onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                placeholder="1st place, 2nd place, etc."
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">Points to Award</label>
              <input
                type="number"
                min="1"
                value={formData.pointsAwarded}
                onChange={(e) => setFormData({ ...formData, pointsAwarded: e.target.value })}
                placeholder="e.g., 500"
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted"
              />
            </div>

            <Button variant="primary" type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Adding...' : 'Add Prize'}
            </Button>
          </form>
        </div>

        {/* Current Prizes */}
        <div className="bg-bg-elevated rounded-lg p-6 border border-surface-accent">
          <h2 className="text-xl font-bold text-text-primary mb-4">Current Configuration</h2>

          {loading ? (
            <div className="text-center py-4">
              <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-brand-500"></div>
            </div>
          ) : prizes.length === 0 ? (
            <p className="text-text-secondary text-sm">No prizes configured yet</p>
          ) : (
            <div className="space-y-2">
              {prizes.map((prize) => (
                <div key={prize.position} className="flex items-center justify-between p-3 bg-bg-base rounded border border-surface-accent">
                  <div>
                    <p className="font-semibold text-text-primary">
                      🏅 Position {prize.position}
                    </p>
                    <p className="text-sm text-text-secondary">{prize.pointsAwarded.toLocaleString()} points</p>
                  </div>
                  <button
                    onClick={() => handleDelete(prize.position)}
                    className="text-red-500 hover:text-red-400 text-sm font-semibold"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Weekly Preview */}
      {!previewLoading && preview && (
        <div className="bg-bg-elevated rounded-lg p-6 border border-surface-accent">
          <h2 className="text-xl font-bold text-text-primary mb-4">This Week's Preview</h2>
          <p className="text-text-secondary text-sm mb-4">If the week ended today, these would be the prizes awarded:</p>

          {preview.prizes.length === 0 ? (
            <p className="text-text-secondary text-sm">No top performers yet this week</p>
          ) : (
            <div className="space-y-2">
              {preview.prizes.map((prize) => (
                <div key={prize.position} className="flex items-center justify-between p-4 bg-bg-base rounded border border-surface-accent">
                  <div>
                    <p className="font-semibold text-text-primary">
                      {prize.position === 1 ? '🥇' : prize.position === 2 ? '🥈' : prize.position === 3 ? '🥉' : '🏅'} Position{' '}
                      {prize.position} | User {prize.userId}
                    </p>
                    <p className="text-xs text-text-secondary">Earned {prize.earnedPoints.toLocaleString()} points</p>
                  </div>
                  <p className="font-bold text-brand-500">{prize.prizePoints.toLocaleString()} pts</p>
                </div>
              ))}

              <div className="mt-4 p-4 bg-gradient-to-r from-brand-500 to-brand-600 rounded border border-brand-700 text-white">
                <p className="font-bold">Total Weekly Prize Pool: {preview.total.toLocaleString()} points</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Info Box */}
      <div className="bg-blue-900 bg-opacity-20 border border-blue-700 rounded-lg p-6">
        <p className="text-blue-300 text-sm">
          <strong>📝 Note:</strong> Prize positions are awarded to the top-performing users each week based on their earned
          points. Users must have completed their daily streak to be eligible.
        </p>
      </div>
    </div>
  );
}
