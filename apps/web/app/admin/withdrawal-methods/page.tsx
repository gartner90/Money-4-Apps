'use client';

import { useEffect, useState } from 'react';
import AlertModal from '@/components/AlertModal';
import ConfirmModal from '@/components/ConfirmModal';
import { axiosInstance } from '@/lib/axios';

interface Method {
  id: number;
  name: string;
  label: string | null;
  isActive: boolean | number;
}

export default function WithdrawalMethodsPage() {
  const [methods, setMethods] = useState<Method[]>([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({ name: '', label: '' });
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editData, setEditData] = useState({ name: '', label: '' });
  const [editSaving, setEditSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [alert, setAlert] = useState<{ isOpen: boolean; title: string; message: string; type: 'success' | 'error' | 'info' }>({
    isOpen: false, title: '', message: '', type: 'info',
  });

  useEffect(() => { fetchMethods(); }, []);

  const fetchMethods = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get<Method[]>('/api/v1/admin/withdrawal-methods');
      setMethods(res.data);
    } catch {
      showAlert('Error', 'Failed to load withdrawal methods', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showAlert = (title: string, message: string, type: 'success' | 'error' | 'info') =>
    setAlert({ isOpen: true, title, message, type });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return showAlert('Error', 'Name is required', 'error');
    try {
      setSubmitting(true);
      await axiosInstance.post('/api/v1/admin/withdrawal-methods', formData);
      setFormData({ name: '', label: '' });
      showAlert('Success', 'Method created', 'success');
      fetchMethods();
    } catch (err: any) {
      showAlert('Error', err.response?.data?.message || 'Failed to create method', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (m: Method) => {
    setEditingId(m.id);
    setEditData({ name: m.name, label: m.label || '' });
  };

  const handleSaveEdit = async (id: number) => {
    if (!editData.name.trim()) return;
    try {
      setEditSaving(true);
      await axiosInstance.put(`/api/v1/admin/withdrawal-methods/${id}`, editData);
      setEditingId(null);
      fetchMethods();
    } catch (err: any) {
      showAlert('Error', err.response?.data?.message || 'Failed to update method', 'error');
    } finally {
      setEditSaving(false);
    }
  };

  const handleToggleActive = async (m: Method) => {
    try {
      await axiosInstance.put(`/api/v1/admin/withdrawal-methods/${m.id}`, { isActive: !m.isActive });
      fetchMethods();
    } catch {
      showAlert('Error', 'Failed to update status', 'error');
    }
  };

  const handleDelete = async () => {
    if (deleteId === null) return;
    try {
      setDeleteLoading(true);
      await axiosInstance.delete(`/api/v1/admin/withdrawal-methods/${deleteId}`);
      setDeleteId(null);
      showAlert('Success', 'Method deleted', 'success');
      fetchMethods();
    } catch (err: any) {
      showAlert('Error', err.response?.data?.message || 'Failed to delete method', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <AlertModal
        isOpen={alert.isOpen}
        title={alert.title}
        message={alert.message}
        type={alert.type}
        onClose={() => setAlert({ ...alert, isOpen: false })}
      />

      <ConfirmModal
        isOpen={deleteId !== null}
        title="Delete Method"
        message="Are you sure you want to delete this withdrawal method?"
        confirmText="Delete"
        cancelText="Cancel"
        isDangerous
        isLoading={deleteLoading}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />

      <div>
        <h1 className="text-3xl font-bold text-text-primary mb-2">Withdrawal Methods</h1>
        <p className="text-text-secondary">Manage the payment methods available for user withdrawals</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add Form */}
        <div className="bg-bg-elevated rounded-lg p-6 border border-surface-accent">
          <h2 className="text-lg font-bold text-text-primary mb-4">Add Method</h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-text-primary mb-1">Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. PayPal"
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-text-primary mb-1">Label</label>
              <input
                type="text"
                value={formData.label}
                onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                placeholder="e.g. PayPal email"
                className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 bg-brand-500 hover:bg-brand-600 text-white rounded font-semibold text-sm transition-colors disabled:opacity-50"
            >
              {submitting ? 'Adding…' : 'Add Method'}
            </button>
          </form>
        </div>

        {/* Methods List */}
        <div className="lg:col-span-2 bg-bg-elevated rounded-lg border border-surface-accent overflow-hidden">
          <div className="px-6 py-4 border-b border-surface-accent">
            <h2 className="text-lg font-bold text-text-primary">Current Methods</h2>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-brand-500" />
            </div>
          ) : methods.length === 0 ? (
            <p className="text-text-secondary text-sm p-6">No methods configured yet</p>
          ) : (
            <table className="w-full">
              <thead className="bg-bg-base">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Name</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Label</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Status</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Actions</th>
                </tr>
              </thead>
              <tbody>
                {methods.map((m) => (
                  <tr key={m.id} className="border-t border-surface-accent hover:bg-bg-base transition-colors">
                    <td className="px-6 py-4">
                      {editingId === m.id ? (
                        <input
                          type="text"
                          value={editData.name}
                          onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                          className="w-full bg-bg-base border border-brand-500 rounded px-2 py-1 text-text-primary text-sm"
                          autoFocus
                        />
                      ) : (
                        <span className="text-sm font-semibold text-text-primary">{m.name}</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {editingId === m.id ? (
                        <input
                          type="text"
                          value={editData.label}
                          onChange={(e) => setEditData({ ...editData, label: e.target.value })}
                          className="w-full bg-bg-base border border-brand-500 rounded px-2 py-1 text-text-primary text-sm"
                          placeholder="e.g. PayPal email"
                        />
                      ) : (
                        <span className="text-sm text-text-secondary">{m.label || '—'}</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleToggleActive(m)}
                        className={`px-2 py-1 rounded text-xs font-semibold transition-colors ${
                          m.isActive ? 'bg-emerald-900 bg-opacity-30 text-emerald-400 hover:bg-opacity-50' : 'bg-surface-accent text-text-muted hover:bg-opacity-70'
                        }`}
                      >
                        {m.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      {editingId === m.id ? (
                        <div className="flex gap-3">
                          <button
                            onClick={() => handleSaveEdit(m.id)}
                            disabled={editSaving}
                            className="text-xs font-semibold text-emerald-500 hover:text-emerald-400 disabled:opacity-50"
                          >
                            {editSaving ? 'Saving…' : 'Save'}
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="text-xs font-semibold text-text-muted hover:text-text-secondary"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex gap-3">
                          <button
                            onClick={() => startEdit(m)}
                            className="text-xs font-semibold text-brand-400 hover:text-brand-300"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => setDeleteId(m.id)}
                            className="text-xs font-semibold text-red-500 hover:text-red-400"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
