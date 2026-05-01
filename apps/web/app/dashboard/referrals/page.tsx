'use client';

import { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, X, Users, TrendingUp, Calendar, Layers, Link as LinkIcon, Copy, Check } from 'lucide-react';
import { axiosInstance } from '@/lib/axios';
import { useAuth } from '@/lib/auth';

interface ReferralNode {
  id: string;
  fullName: string;
  status: string;
  joinedAt: string;
  streakMet?: boolean;
  children?: ReferralNode[];
}

interface TreeData {
  tree: ReferralNode[];
  stats: { totalL1: number; totalL2: number; total: number };
}

interface ReferralStats {
  user: { id: string; fullName: string; status: string; joinedAt: string; level: number; streakMet?: boolean };
  points: { lifetime: number; today: number; thisWeek: number; thisMonth: number; transactions: number };
}

function statusDot(status: string, streakMet: boolean = true) {
  const color =
    status === 'banned' ? 'bg-red-500' :
    status === 'active' && !streakMet ? 'bg-red-500' :
    status === 'active' && streakMet ? 'bg-emerald-500' : 'bg-yellow-500';
  return <span className={`inline-block w-2 h-2 rounded-full ${color} flex-shrink-0`} />;
}

function TreeNode({
  node,
  depth,
  selectedId,
  onSelect,
}: {
  node: ReferralNode;
  depth: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const hasChildren = (node.children?.length ?? 0) > 0;
  const isSelected = selectedId === node.id;

  return (
    <div className="select-none">
      <div
        className={`flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-colors group ${
          isSelected
            ? 'bg-brand-500 bg-opacity-15 border border-brand-500 border-opacity-40'
            : 'hover:bg-bg-base'
        }`}
        style={{ paddingLeft: `${12 + depth * 24}px` }}
        onClick={() => onSelect(node.id)}
      >
        {/* Expand toggle */}
        <button
          className={`w-4 h-4 flex items-center justify-center text-text-muted hover:text-text-primary transition-colors ${!hasChildren ? 'invisible' : ''}`}
          onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }}
        >
          {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        </button>

        {statusDot(node.status, node.streakMet ?? true)}

        <span className={`text-sm font-medium flex-1 ${isSelected ? 'text-brand-400' : 'text-text-primary'}`}>
          {node.fullName}
        </span>

        <span className="text-xs text-text-muted">#{node.id}</span>

        {hasChildren && (
          <span className="text-xs text-text-muted bg-surface-accent px-1.5 py-0.5 rounded">
            {node.children!.length}
          </span>
        )}

        <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
          depth === 0 ? 'text-brand-400 bg-brand-500 bg-opacity-10' : 'text-white bg-purple-500 bg-opacity-10'
        }`}>
          L{depth + 1}
        </span>
      </div>

      {expanded && hasChildren && (
        <div className="relative">
          {/* Vertical connecting line */}
          <div
            className="absolute border-l border-surface-accent"
            style={{ left: `${20 + depth * 24}px`, top: 0, bottom: 8 }}
          />
          {node.children!.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function StatsPanel({ referralId, onClose }: { referralId: string; onClose: () => void }) {
  const [stats, setStats] = useState<ReferralStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    axiosInstance
      .get<ReferralStats>(`/api/v1/referrals/${referralId}/stats`)
      .then((r) => setStats(r.data))
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, [referralId]);

  return (
    <div className="w-full lg:w-72 flex-shrink-0 bg-bg-elevated rounded-xl border border-surface-accent overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-surface-accent">
        <span className="text-sm font-bold text-text-primary">Referral Report</span>
        <button onClick={onClose} className="text-text-muted hover:text-text-primary transition-colors">
          <X size={16} />
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-brand-500" />
        </div>
      ) : !stats ? (
        <p className="text-text-secondary text-sm p-5">Failed to load stats.</p>
      ) : (
        <div className="p-5 space-y-5">
          {/* User info */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              {statusDot(stats.user.status, stats.user.streakMet ?? true)}
              <p className="font-bold text-text-primary text-sm">{stats.user.fullName}</p>
            </div>
            <div className="flex gap-2">
              <span className={`text-xs px-2 py-0.5 rounded font-medium ${
                stats.user.level === 1
                  ? 'text-brand-400 bg-brand-500 bg-opacity-10'
                  : 'text-white bg-purple-500 bg-opacity-10'
              }`}>
                Level {stats.user.level}
              </span>
              <span className={`text-xs px-2 py-0.5 rounded font-medium capitalize ${
                stats.user.status === 'active'
                  ? 'text-emerald-400 bg-emerald-900 bg-opacity-20'
                  : 'text-yellow-400 bg-yellow-900 bg-opacity-20'
              }`}>
                {stats.user.status}
              </span>
            </div>
            <p className="text-xs text-text-muted flex items-center gap-1">
              <Calendar size={11} />
              Joined {new Date(stats.user.joinedAt).toLocaleDateString()}
            </p>
          </div>

          <div className="border-t border-surface-accent" />

          {/* Points */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Points</p>

            <div className="grid grid-cols-2 gap-2">
              <div className="bg-bg-base rounded-lg p-3">
                <p className="text-xs text-text-muted mb-1 flex items-center gap-1">
                  <TrendingUp size={10} /> Lifetime
                </p>
                <p className="text-lg font-bold text-text-primary">{stats.points.lifetime.toLocaleString()}</p>
              </div>
              <div className="bg-bg-base rounded-lg p-3">
                <p className="text-xs text-text-muted mb-1 flex items-center gap-1">
                  <Layers size={10} /> Today
                </p>
                <p className="text-lg font-bold text-brand-500">{stats.points.today.toLocaleString()}</p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center py-2 border-b border-surface-accent">
                <span className="text-xs text-text-secondary">This week</span>
                <span className="text-sm font-semibold text-text-primary">{stats.points.thisWeek.toLocaleString()} pts</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-xs text-text-secondary">This month</span>
                <span className="text-sm font-semibold text-text-primary">{stats.points.thisMonth.toLocaleString()} pts</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-xs text-text-secondary">Transactions</span>
                <span className="text-sm font-semibold text-text-primary">{stats.points.transactions.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ReferralsPage() {
  const { user } = useAuth();
  const [data, setData] = useState<TreeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    axiosInstance
      .get<TreeData>('/api/v1/referrals/tree')
      .then((r) => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const referralLink = user ? `${typeof window !== 'undefined' ? window.location.origin : ''}/register?id=${user.id}` : '';

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy link:', err);
    }
  };

  const filtered = data?.tree.filter((n) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      n.fullName.toLowerCase().includes(q) ||
      n.id.includes(q) ||
      n.children?.some((c) => c.fullName.toLowerCase().includes(q) || c.id.includes(q))
    );
  }) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-text-primary mb-2">Referrals</h1>
          <p className="text-text-secondary">Your referral network — click any user to see their report</p>
        </div>
        <button
          onClick={() => {
            setLoading(true);
            axiosInstance
              .get<TreeData>('/api/v1/referrals/tree')
              .then((r) => setData(r.data))
              .catch(() => {})
              .finally(() => setLoading(false));
          }}
          disabled={loading}
          className="p-2 bg-bg-elevated border border-surface-accent rounded-lg text-text-secondary hover:text-brand-500 hover:border-brand-500 transition-colors disabled:opacity-50"
          title="Refresh"
        >
          <svg
            className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>

      {/* Referral Link Card */}
      {user && (
        <div className="bg-bg-elevated rounded-xl border border-surface-accent p-6">
          <div className="flex items-center gap-3 mb-3">
            <LinkIcon size={20} className="text-brand-500" />
            <h2 className="text-lg font-bold text-text-primary">Share Your Referral Link</h2>
          </div>
          <p className="text-text-secondary text-sm mb-4">Share this link with others to earn commissions when they sign up:</p>

          <div className="flex gap-2">
            <div className="flex-1 bg-bg-base border border-surface-accent rounded-lg px-4 py-3 flex items-center gap-2">
              <span className="text-sm text-text-primary truncate font-mono">{referralLink}</span>
            </div>
            <button
              onClick={copyToClipboard}
              className="bg-brand-500 hover:bg-brand-600 text-white px-4 py-3 rounded-lg transition-colors flex items-center gap-2 font-semibold whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check size={16} />
                  Copied!
                </>
              ) : (
                <>
                  <Copy size={16} />
                  Copy
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Stats bar */}
      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: 'Total Referrals', value: data.stats.total, icon: Users },
            { label: 'Level 1', value: data.stats.totalL1, color: 'text-brand-400' },
            { label: 'Level 2', value: data.stats.totalL2, color: 'text-white' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-bg-elevated rounded-xl border border-surface-accent px-5 py-4">
              <p className="text-xs text-text-secondary mb-1">{label}</p>
              <p className={`text-2xl font-bold ${color ?? 'text-text-primary'}`}>{value}</p>
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500" />
        </div>
      ) : !data || data.tree.length === 0 ? (
        <div className="bg-bg-elevated rounded-xl border border-surface-accent p-12 text-center">
          <Users size={40} className="mx-auto text-text-muted mb-4" />
          <p className="text-text-secondary">You have no referrals yet.</p>
          <p className="text-text-muted text-sm mt-1">Share your referral link to start earning commissions.</p>
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row gap-4 items-start">
          {/* Tree panel */}
          <div className="flex-1 bg-bg-elevated rounded-xl border border-surface-accent overflow-hidden">
            <div className="px-5 py-4 border-b border-surface-accent flex items-center gap-3">
              <input
                type="text"
                placeholder="Search by name or ID…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="flex-1 bg-bg-base border border-surface-accent rounded-lg px-3 py-2 text-sm text-text-primary placeholder-text-muted outline-none focus:border-brand-500"
              />
              {search && (
                <button onClick={() => setSearch('')} className="text-text-muted hover:text-text-primary">
                  <X size={16} />
                </button>
              )}
            </div>

            <div className="p-3 max-h-[600px] overflow-y-auto space-y-0.5">
              {filtered.length === 0 ? (
                <p className="text-text-muted text-sm text-center py-8">No results</p>
              ) : (
                filtered.map((node) => (
                  <TreeNode
                    key={node.id}
                    node={node}
                    depth={0}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                  />
                ))
              )}
            </div>
          </div>

          {/* Stats panel */}
          {selectedId && (
            <StatsPanel
              referralId={selectedId}
              onClose={() => setSelectedId(null)}
            />
          )}
        </div>
      )}
    </div>
  );
}
