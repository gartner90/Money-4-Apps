'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Button from '@/components/Button';
import ConfirmModal from '@/components/ConfirmModal';
import AlertModal from '@/components/AlertModal';
import { axiosInstance, API_BASE_URL } from '@/lib/axios';
import { LayoutGrid, List } from 'lucide-react';

interface App {
  id: string;
  name: string;
  imageUrl?: string;
  description?: string;
  urlAndroid?: string;
  urlApple?: string;
  apiKey?: string;
  sortOrder?: number;
  _count?: { pointTransactions: number };
}

interface AppsResponse {
  apps: App[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

const getImageUrl = (imageUrl: string | undefined) => {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('http')) return imageUrl;
  return `${API_BASE_URL}${imageUrl}`;
};

export default function AppsPage() {
  const [apps, setApps] = useState<App[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [draggedApp, setDraggedApp] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [appToDelete, setAppToDelete] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [alert, setAlert] = useState<{ isOpen: boolean; title: string; message: string; type: 'success' | 'error' | 'info' }>({
    isOpen: false,
    title: '',
    message: '',
    type: 'info',
  });
  const [formData, setFormData] = useState({
    name: '',
    iconFile: null as File | null,
    description: '',
    androidUrl: '',
    appleUrl: ''
  });

  useEffect(() => {
    fetchApps();
  }, [page]);

  const fetchApps = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get<AppsResponse>('/api/v1/admin/apps', {
        params: { page, limit: 12 },
      });
      setApps(response.data.apps);
      setTotalPages(response.data.pagination.pages);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching apps:', err);
      setError(err.response?.data?.message || 'Failed to load apps');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || (!editingId && !formData.iconFile)) {
      setAlert({ isOpen: true, title: 'Error', message: 'Please fill in all required fields', type: 'error' });
      return;
    }

    try {
      setSubmitting(true);
      const data = new FormData();
      data.append('name', formData.name);
      if (formData.iconFile) data.append('icon', formData.iconFile);
      if (formData.description) data.append('description', formData.description);
      if (formData.androidUrl) data.append('androidUrl', formData.androidUrl);
      if (formData.appleUrl) data.append('appleUrl', formData.appleUrl);

      if (editingId) {
        await axiosInstance.put(`/api/v1/admin/apps/${editingId}`, data, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setFormData({ name: '', iconFile: null, description: '', androidUrl: '', appleUrl: '' });
        setEditingId(null);
        setShowModal(false);
        fetchApps();
      } else {
        const response = await axiosInstance.post('/api/v1/admin/apps', data, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setApiKey(response.data.apiKey);
        setShowApiKeyModal(true);
        setFormData({ name: '', iconFile: null, description: '', androidUrl: '', appleUrl: '' });
        setShowModal(false);
        fetchApps();
      }
    } catch (err: any) {
      setAlert({ isOpen: true, title: 'Error', message: err.response?.data?.message || 'Failed to save app', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (app: App) => {
    setEditingId(app.id);
    setApiKey(app.apiKey || null);
    setFormData({
      name: app.name,
      iconFile: null,
      description: app.description || '',
      androidUrl: app.urlAndroid || '',
      appleUrl: app.urlApple || ''
    });
    setShowModal(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = (appId: number) => {
    setAppToDelete(appId);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (appToDelete === null) return;

    try {
      setDeleteLoading(true);
      await axiosInstance.delete(`/api/v1/admin/apps/${appToDelete}`);
      setShowDeleteConfirm(false);
      setAppToDelete(null);
      setAlert({ isOpen: true, title: 'Success', message: 'App deleted successfully', type: 'success' });
      fetchApps();
    } catch (err: any) {
      setAlert({ isOpen: true, title: 'Error', message: err.response?.data?.message || 'Failed to delete app', type: 'error' });
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleDragStart = (appId: string) => {
    setDraggedApp(appId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (targetAppId: string) => {
    if (!draggedApp || draggedApp === targetAppId) {
      setDraggedApp(null);
      return;
    }

    const draggedIndex = apps.findIndex(app => app.id === draggedApp);
    const targetIndex = apps.findIndex(app => app.id === targetAppId);

    const newApps = [...apps];
    [newApps[draggedIndex], newApps[targetIndex]] = [newApps[targetIndex], newApps[draggedIndex]];
    setApps(newApps);

    try {
      await axiosInstance.post('/api/v1/admin/apps/reorder', {
        appIds: newApps.map(app => app.id)
      });
    } catch (err: any) {
      setAlert({ isOpen: true, title: 'Error', message: 'Failed to save order', type: 'error' });
      fetchApps();
    }
    setDraggedApp(null);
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

      {/* Delete App Confirm Modal */}
      <ConfirmModal
        isOpen={showDeleteConfirm}
        title="Delete App"
        message="Are you sure you want to delete this app? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        isDangerous={true}
        isLoading={deleteLoading}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setShowDeleteConfirm(false);
          setAppToDelete(null);
        }}
      />

      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-text-primary mb-2">Apps Management</h1>
          <p className="text-text-secondary">Add or manage applications on the platform</p>
        </div>
        <div className="flex gap-3">
          <div className="flex gap-2 border border-surface-accent rounded-lg p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded transition-all ${
                viewMode === 'grid'
                  ? 'bg-brand-500 text-white'
                  : 'text-text-secondary hover:text-brand-500'
              }`}
              title="Grid view"
            >
              <LayoutGrid size={20} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded transition-all ${
                viewMode === 'list'
                  ? 'bg-brand-500 text-white'
                  : 'text-text-secondary hover:text-brand-500'
              }`}
              title="List view"
            >
              <List size={20} />
            </button>
          </div>
          <Button variant="primary" onClick={() => setShowModal(true)}>
            + Add New App
          </Button>
        </div>
      </div>

      {/* API Key Modal */}
      {showApiKeyModal && apiKey && (
        <div className="bg-bg-elevated rounded-lg p-8 border border-surface-accent">
          <h2 className="text-2xl font-bold text-text-primary mb-4">🔑 API Key</h2>
          <div className="bg-bg-base p-4 rounded border border-surface-accent mb-6">
            <p className="text-xs text-text-muted mb-2">API Key:</p>
            <p className="text-sm font-mono text-brand-500 break-all">{apiKey}</p>
          </div>
          <div className="flex gap-3">
            <Button
              variant="primary"
              onClick={() => {
                navigator.clipboard.writeText(apiKey);
                setAlert({ isOpen: true, title: 'Success', message: 'API Key copied to clipboard', type: 'success' });
              }}
            >
              Copy to Clipboard
            </Button>
            <Button
              variant="secondary"
              onClick={() => setShowApiKeyModal(false)}
            >
              Close
            </Button>
          </div>
        </div>
      )}

      {/* New/Edit App Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-bg-elevated rounded-lg p-8 border border-surface-accent w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-text-primary mb-6">
              {editingId ? 'Edit App' : 'Add New App'}
            </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">App Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., My Awesome App"
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted"
              />
            </div>

            {editingId && apiKey && (
              <div>
                <label className="block text-sm font-semibold text-text-primary mb-2">API Key</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={apiKey}
                    readOnly
                    className="flex-1 bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary font-mono text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(apiKey);
                      setAlert({ isOpen: true, title: 'Success', message: 'API Key copied!', type: 'success' });
                    }}
                    className="px-3 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded text-sm font-semibold transition-colors"
                  >
                    Copy
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">Icon Image *</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setFormData({ ...formData, iconFile: e.target.files?.[0] || null })}
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary"
              />
              {formData.iconFile && <p className="text-xs text-brand-500 mt-1">Selected: {formData.iconFile.name}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">Android App URL</label>
              <input
                type="url"
                value={formData.androidUrl}
                onChange={(e) => setFormData({ ...formData, androidUrl: e.target.value })}
                placeholder="https://play.google.com/store/apps/details?id=..."
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">Apple App URL</label>
              <input
                type="url"
                value={formData.appleUrl}
                onChange={(e) => setFormData({ ...formData, appleUrl: e.target.value })}
                placeholder="https://apps.apple.com/app/..."
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-text-primary mb-2">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe what this app does"
                rows={3}
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted"
              />
            </div>

            <div className="flex gap-3">
              <Button variant="primary" type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : editingId ? 'Update App' : 'Create App'}
              </Button>
              <Button
                variant="secondary"
                type="button"
                onClick={() => {
                  setShowModal(false);
                  setEditingId(null);
                  setApiKey(null);
                  setFormData({ name: '', iconFile: null, description: '', androidUrl: '', appleUrl: '' });
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-900 bg-opacity-20 border border-red-700 rounded-lg p-4 text-red-300">
          {error}
        </div>
      )}

      {/* Apps View */}
      {loading ? (
        <div className={viewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" : "space-y-2"}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className={viewMode === 'grid' ? "bg-bg-elevated rounded-lg border border-surface-accent p-6 animate-pulse h-64" : "bg-bg-elevated rounded-lg border border-surface-accent p-4 animate-pulse h-12"}></div>
          ))}
        </div>
      ) : apps.length === 0 ? (
        <div className="bg-bg-elevated rounded-lg border border-surface-accent p-12 text-center">
          <p className="text-text-secondary text-lg">No apps yet. Create your first one!</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {apps.map((app) => (
            <div
              key={app.id}
              className="bg-bg-elevated rounded-lg border border-surface-accent overflow-hidden hover:border-brand-500 transition-all group"
            >
              <div className="relative h-32 bg-gradient-to-r from-brand-500 to-brand-600 flex items-center justify-center overflow-hidden">
                {app.imageUrl && getImageUrl(app.imageUrl) ? (
                  <div className="relative w-24 h-24">
                    <Image
                      src={getImageUrl(app.imageUrl)!}
                      alt={app.name}
                      fill
                      unoptimized
                      className="object-contain group-hover:scale-110 transition-transform"
                    />
                  </div>
                ) : (
                  <div className="text-6xl">📱</div>
                )}
              </div>

              <div className="p-4">
                <h3 className="font-bold text-text-primary mb-1">{app.name}</h3>
                {app.description && <p className="text-xs text-text-secondary mb-3 line-clamp-2">{app.description}</p>}
                <p className="text-xs text-text-muted mb-4">
                  {app._count?.pointTransactions || 0} transactions
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    className="flex-1 text-xs"
                    onClick={() => handleEdit(app)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="secondary"
                    className="flex-1 text-xs"
                    onClick={() => handleDelete(parseInt(app.id))}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {apps.map((app) => (
            <div
              key={app.id}
              draggable
              onDragStart={() => handleDragStart(app.id)}
              onDragOver={handleDragOver}
              onDrop={() => handleDrop(app.id)}
              className={`bg-bg-elevated rounded-lg border border-surface-accent p-4 flex items-center justify-between hover:border-brand-500 transition-all cursor-move ${
                draggedApp === app.id ? 'opacity-50 border-brand-500' : ''
              }`}
            >
              <div className="flex items-center gap-4 flex-1">
                {app.imageUrl && getImageUrl(app.imageUrl) ? (
                  <div className="relative w-12 h-12 flex-shrink-0">
                    <Image
                      src={getImageUrl(app.imageUrl)!}
                      alt={app.name}
                      fill
                      unoptimized
                      className="object-contain rounded"
                    />
                  </div>
                ) : (
                  <div className="text-2xl flex-shrink-0">📱</div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-text-primary">{app.name}</h3>
                  {app.description && <p className="text-xs text-text-secondary truncate">{app.description}</p>}
                  <p className="text-xs text-text-muted">{app._count?.pointTransactions || 0} transactions</p>
                </div>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <Button
                  variant="secondary"
                  className="text-xs"
                  onClick={() => handleEdit(app)}
                >
                  Edit
                </Button>
                <Button
                  variant="secondary"
                  className="text-xs"
                  onClick={() => handleDelete(parseInt(app.id))}
                >
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="flex justify-center gap-2">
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
                className={`px-3 py-2 rounded text-sm ${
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
  );
}
