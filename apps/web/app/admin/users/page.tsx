'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Button from '@/components/Button';
import AlertModal from '@/components/AlertModal';
import { axiosInstance } from '@/lib/axios';
import { ChevronRight, X, Search as SearchIcon } from 'lucide-react';

interface User {
  id: number;
  email: string;
  fullName: string;
  status: string;
  isAdmin: boolean;
  createdAt: string;
  totalPaidUsd: number;
  totalPaidPoints: number;
}

interface UsersResponse {
  users: User[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [emailFilter, setEmailFilter] = useState<string>('');
  const [idFilter, setIdFilter] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [alert, setAlert] = useState<{ isOpen: boolean; title: string; message: string; type: 'success' | 'error' | 'info' }>({
    isOpen: false,
    title: '',
    message: '',
    type: 'info',
  });

  useEffect(() => {
    fetchUsers();
  }, [page]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params: any = { page, limit: 20 };
      if (statusFilter) params.status = statusFilter;
      if (emailFilter) params.email = emailFilter;
      if (idFilter) params.id = idFilter;
      if (roleFilter) params.isAdmin = roleFilter === 'admin' ? 'true' : 'false';

      const response = await axiosInstance.get<UsersResponse>('/api/v1/admin/users', { params });
      setUsers(response.data.users);
      setTotalPages(response.data.pagination.pages);
      setTotalUsers(response.data.pagination.total);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching users:', err);
      setError(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    setPage(1);
    // Call fetchUsers with current filters
    try {
      setLoading(true);
      const params: any = { page: 1, limit: 20 };
      if (statusFilter) params.status = statusFilter;
      if (emailFilter) params.email = emailFilter;
      if (idFilter) params.id = idFilter;
      if (roleFilter) params.isAdmin = roleFilter === 'admin' ? 'true' : 'false';

      const response = await axiosInstance.get<UsersResponse>('/api/v1/admin/users', { params });
      setUsers(response.data.users);
      setTotalPages(response.data.pagination.pages);
      setTotalUsers(response.data.pagination.total);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching users:', err);
      setError(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleClearFilters = async () => {
    setStatusFilter('');
    setEmailFilter('');
    setIdFilter('');
    setRoleFilter('');
    setPage(1);

    // Call fetchUsers without filters
    try {
      setLoading(true);
      const response = await axiosInstance.get<UsersResponse>('/api/v1/admin/users', {
        params: { page: 1, limit: 20 }
      });
      setUsers(response.data.users);
      setTotalPages(response.data.pagination.pages);
      setTotalUsers(response.data.pagination.total);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching users:', err);
      setError(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (userId: number, newStatus: string) => {
    try {
      await axiosInstance.put(`/api/v1/admin/users/${userId}/status`, { status: newStatus });
      setUsers(users.map((u) => (u.id === userId ? { ...u, status: newStatus } : u)));
    } catch (err: any) {
      console.error('Error updating user status:', err);
      setAlert({ isOpen: true, title: 'Error', message: err.response?.data?.message || 'Failed to update user status', type: 'error' });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-emerald-400 bg-emerald-900 bg-opacity-20';
      case 'suspended':
        return 'text-red-400 bg-red-900 bg-opacity-20';
      case 'inactive':
        return 'text-yellow-400 bg-yellow-900 bg-opacity-20';
      default:
        return 'text-text-secondary';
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

      <div>
        <h1 className="text-3xl font-bold text-text-primary mb-2">Users Management</h1>
        <p className="text-text-secondary">Manage user accounts and permissions • Total Users: {totalUsers}</p>
      </div>

      {/* Filters */}
      <div className="bg-bg-elevated rounded-lg p-6 border border-surface-accent">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <label className="block text-sm font-semibold text-text-primary mb-2">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-text-primary mb-2">Email</label>
            <input
              type="text"
              placeholder="Search email..."
              value={emailFilter}
              onChange={(e) => setEmailFilter(e.target.value)}
              className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-text-primary mb-2">User ID</label>
            <input
              type="number"
              placeholder="Search ID..."
              value={idFilter}
              onChange={(e) => setIdFilter(e.target.value)}
              className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-text-primary mb-2">Role</label>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary"
            >
              <option value="">All Roles</option>
              <option value="admin">Admin</option>
              <option value="user">User</option>
            </select>
          </div>

          <div className="flex gap-2">
            <Button
              variant="primary"
              onClick={handleSearch}
              className="flex-1 flex items-center justify-center gap-2"
            >
              <SearchIcon size={18} />
              Search
            </Button>
            <button
              onClick={handleClearFilters}
              className="px-3 py-2 rounded bg-bg-base border border-surface-accent text-text-secondary hover:text-text-primary transition-colors"
              title="Clear filters"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-900 bg-opacity-20 border border-red-700 rounded-lg p-4 text-red-300">
          {error}
        </div>
      )}

      {/* Users Table */}
      <div className="bg-bg-elevated rounded-lg border border-surface-accent overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
            <p className="mt-4 text-text-secondary">Loading users...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-text-secondary">No users found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-surface-accent bg-bg-base">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">User</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Email</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Role</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-text-primary">Status</th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-text-primary">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b border-surface-accent hover:bg-bg-base transition-colors">
                    <td className="px-6 py-4">
                      <div className="text-sm font-semibold text-text-primary">{user.fullName}</div>
                      <div className="text-xs text-text-secondary">ID: {user.id}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-text-secondary">{user.email}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded text-sm font-semibold ${user.isAdmin ? 'text-purple-400 bg-purple-900 bg-opacity-20' : 'text-text-secondary'}`}>
                        {user.isAdmin ? 'ADMIN' : 'USER'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <select
                        value={user.status}
                        onChange={(e) => handleStatusChange(user.id, e.target.value)}
                        className={`px-3 py-1 rounded text-sm font-semibold ${getStatusColor(user.status)} bg-opacity-0 border-0 cursor-pointer`}
                      >
                        <option value="active">Active</option>
                        <option value="suspended">Suspended</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <Link href={`/admin/users/${user.id}`} className="text-brand-500 hover:text-brand-400 inline-flex items-center justify-center">
                        <ChevronRight size={18} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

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
