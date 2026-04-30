'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Button from '@/components/Button';
import AlertModal from '@/components/AlertModal';
import { axiosInstance } from '@/lib/axios';
import { ChevronRight, X, Search as SearchIcon, List, GitBranch, ChevronDown, ChevronRight as ChevronRightIcon } from 'lucide-react';

interface User {
  id: string;
  email: string;
  fullName: string;
  status: string;
  isAdmin: boolean;
  createdAt: string;
  totalPaidUsd: number;
  totalPaidPoints: string;
  referredByUserId: string | null;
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

// ── Tree node component ──────────────────────────────────────────
function TreeNode({ user, children, depth }: { user: User; children: User[]; depth: number; allUsers: User[] }) {
  const [expanded, setExpanded] = useState(depth < 2);
  const hasChildren = children.length > 0;

  const statusColor = user.status === 'active' ? 'bg-emerald-500' : user.status === 'suspended' ? 'bg-red-500' : 'bg-yellow-500';

  return (
    <div className="relative">
      <div className={`flex items-center gap-2 py-1.5 px-2 rounded-lg hover:bg-bg-base transition-colors group ${depth === 0 ? 'border border-brand-500 border-opacity-30' : ''}`}>
        {hasChildren ? (
          <button onClick={() => setExpanded(!expanded)} className="text-text-muted hover:text-brand-500 flex-shrink-0">
            {expanded ? <ChevronDown size={14} /> : <ChevronRightIcon size={14} />}
          </button>
        ) : (
          <span className="w-3.5 flex-shrink-0" />
        )}

        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${statusColor}`} />

        <div className="flex-1 min-w-0">
          <span className="text-sm font-semibold text-text-primary truncate">{user.fullName}</span>
          <span className="text-xs text-text-muted ml-2">#{user.id}</span>
        </div>

        {hasChildren && (
          <span className="text-xs text-brand-500 font-semibold flex-shrink-0">{children.length} ref</span>
        )}

        <Link href={`/admin/users/${user.id}`} className="opacity-0 group-hover:opacity-100 text-text-muted hover:text-brand-500 flex-shrink-0 transition-opacity">
          <ChevronRight size={14} />
        </Link>
      </div>

      {expanded && hasChildren && (
        <div className="ml-4 mt-0.5 pl-3 border-l border-surface-accent space-y-0.5">
          {children.map(child => (
            <TreeNodeWrapper key={child.id} user={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

// Wrapper that reads allUsers from context via prop drilling avoided with closure
let _allUsers: User[] = [];

function TreeNodeWrapper({ user, depth }: { user: User; depth: number }) {
  const children = _allUsers.filter(u => u.referredByUserId === user.id);
  return <TreeNode user={user} children={children} depth={depth} allUsers={_allUsers} />;
}

// ── Main page ────────────────────────────────────────────────────
export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [mapLoading, setMapLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [emailFilter, setEmailFilter] = useState<string>('');
  const [idFilter, setIdFilter] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [viewMode, setViewMode] = useState<'table' | 'map'>('table');
  const [alert, setAlert] = useState<{ isOpen: boolean; title: string; message: string; type: 'success' | 'error' | 'info' }>({
    isOpen: false, title: '', message: '', type: 'info',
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
      setError(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const fetchAllUsersForMap = async () => {
    try {
      setMapLoading(true);
      const all: User[] = [];
      let p = 1;
      while (true) {
        const res = await axiosInstance.get<UsersResponse>('/api/v1/admin/users', { params: { page: p, limit: 100 } });
        all.push(...res.data.users);
        if (p >= res.data.pagination.pages) break;
        p++;
      }
      setAllUsers(all);
      _allUsers = all;
    } catch (err) {
      console.error('Error fetching all users:', err);
    } finally {
      setMapLoading(false);
    }
  };

  const handleSearch = async () => {
    setPage(1);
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
      setError(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleClearFilters = async () => {
    setStatusFilter(''); setEmailFilter(''); setIdFilter(''); setRoleFilter(''); setPage(1);
    try {
      setLoading(true);
      const response = await axiosInstance.get<UsersResponse>('/api/v1/admin/users', { params: { page: 1, limit: 20 } });
      setUsers(response.data.users);
      setTotalPages(response.data.pagination.pages);
      setTotalUsers(response.data.pagination.total);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (userId: string, newStatus: string) => {
    try {
      await axiosInstance.put(`/api/v1/admin/users/${userId}/status`, { status: newStatus });
      setUsers(users.map(u => u.id === userId ? { ...u, status: newStatus } : u));
    } catch (err: any) {
      setAlert({ isOpen: true, title: 'Error', message: err.response?.data?.message || 'Failed to update status', type: 'error' });
    }
  };

  const handleViewMode = (mode: 'table' | 'map') => {
    setViewMode(mode);
    if (mode === 'map' && allUsers.length === 0) {
      fetchAllUsersForMap();
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-emerald-400 bg-emerald-900 bg-opacity-20';
      case 'suspended': return 'text-red-400 bg-red-900 bg-opacity-20';
      default: return 'text-yellow-400 bg-yellow-900 bg-opacity-20';
    }
  };

  // Build tree: count referrals per level
  const rootUsers = allUsers.filter(u => !u.referredByUserId);
  const totalWithReferrer = allUsers.filter(u => !!u.referredByUserId).length;
  _allUsers = allUsers;

  return (
    <div className="space-y-6">
      <AlertModal isOpen={alert.isOpen} title={alert.title} message={alert.message} type={alert.type} onClose={() => setAlert({ ...alert, isOpen: false })} />

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-text-primary mb-2">Users Management</h1>
          <p className="text-text-secondary">Manage user accounts and permissions • {totalUsers} users</p>
        </div>

        {/* View toggle */}
        <div className="flex border border-surface-accent rounded-lg p-1 gap-1">
          <button
            onClick={() => handleViewMode('table')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded text-sm font-semibold transition-all ${viewMode === 'table' ? 'bg-brand-500 text-white' : 'text-text-secondary hover:text-brand-500'}`}
          >
            <List size={16} /> Table
          </button>
          <button
            onClick={() => handleViewMode('map')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded text-sm font-semibold transition-all ${viewMode === 'map' ? 'bg-brand-500 text-white' : 'text-text-secondary hover:text-brand-500'}`}
          >
            <GitBranch size={16} /> Map
          </button>
        </div>
      </div>

      {/* ── MAP VIEW ── */}
      {viewMode === 'map' && (
        <div className="bg-bg-elevated rounded-lg border border-surface-accent p-6">
          {mapLoading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500" />
              <p className="mt-4 text-text-secondary">Building referral map...</p>
            </div>
          ) : (
            <>
              {/* Legend + stats */}
              <div className="flex items-center gap-6 mb-6 pb-4 border-b border-surface-accent">
                <div className="flex items-center gap-4 text-xs text-text-secondary">
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> Active</span>
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500 inline-block" /> Suspended</span>
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-yellow-500 inline-block" /> Other</span>
                </div>
                <div className="ml-auto flex gap-4 text-xs">
                  <span className="text-text-secondary">Root users: <strong className="text-text-primary">{rootUsers.length}</strong></span>
                  <span className="text-text-secondary">With referrer: <strong className="text-text-primary">{totalWithReferrer}</strong></span>
                  <span className="text-text-secondary">Total: <strong className="text-text-primary">{allUsers.length}</strong></span>
                </div>
              </div>

              {/* Tree */}
              {allUsers.length === 0 ? (
                <p className="text-text-secondary text-center py-8">No users to display</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {rootUsers.map(user => (
                    <div key={user.id} className="bg-bg-base rounded-lg p-3">
                      <TreeNodeWrapper user={user} depth={0} />
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ── TABLE VIEW ── */}
      {viewMode === 'table' && (
        <>
          {/* Filters */}
          <div className="bg-bg-elevated rounded-lg p-6 border border-surface-accent">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
              <div>
                <label className="block text-sm font-semibold text-text-primary mb-2">Status</label>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary">
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-text-primary mb-2">Email</label>
                <input type="text" placeholder="Search email..." value={emailFilter} onChange={(e) => setEmailFilter(e.target.value)} className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-text-primary mb-2">User ID</label>
                <input type="number" placeholder="Search ID..." value={idFilter} onChange={(e) => setIdFilter(e.target.value)} className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary placeholder-text-muted" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-text-primary mb-2">Role</label>
                <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="w-full bg-bg-base border border-surface-accent rounded px-3 py-2 text-text-primary">
                  <option value="">All Roles</option>
                  <option value="admin">Admin</option>
                  <option value="user">User</option>
                </select>
              </div>
              <div className="flex gap-2">
                <Button variant="primary" onClick={handleSearch} className="flex-1 flex items-center justify-center gap-2">
                  <SearchIcon size={18} /> Search
                </Button>
                <button onClick={handleClearFilters} className="px-3 py-2 rounded bg-bg-base border border-surface-accent text-text-secondary hover:text-text-primary transition-colors" title="Clear filters">
                  <X size={18} />
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="bg-red-900 bg-opacity-20 border border-red-700 rounded-lg p-4 text-red-300">{error}</div>
          )}

          <div className="bg-bg-elevated rounded-lg border border-surface-accent overflow-hidden">
            {loading ? (
              <div className="p-8 text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500" />
                <p className="mt-4 text-text-secondary">Loading users...</p>
              </div>
            ) : users.length === 0 ? (
              <div className="p-8 text-center"><p className="text-text-secondary">No users found</p></div>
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
                          <select value={user.status} onChange={(e) => handleStatusChange(user.id, e.target.value)} className={`px-3 py-1 rounded text-sm font-semibold ${getStatusColor(user.status)} bg-opacity-0 border-0 cursor-pointer`}>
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

          {!loading && totalPages > 1 && (
            <div className="flex justify-center gap-2">
              <Button variant="secondary" onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1}>Previous</Button>
              <div className="flex items-center gap-2">
                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1).map((p) => (
                  <button key={p} onClick={() => setPage(p)} className={`px-3 py-2 rounded text-sm ${page === p ? 'bg-brand-500 text-white' : 'bg-bg-elevated border border-surface-accent text-text-primary hover:border-brand-500'}`}>{p}</button>
                ))}
              </div>
              <Button variant="secondary" onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page === totalPages}>Next</Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
