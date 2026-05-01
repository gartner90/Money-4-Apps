'use client';

import { useAuth } from '@/lib/auth';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { axiosInstance } from '@/lib/axios';
import { Home, TrendingUp, Wallet, Smartphone, Users, MessageSquare, LogOut, ChevronLeft, ChevronRight, Menu, X, User, AlertCircle } from 'lucide-react';

interface PointBalance {
  pending: number;
  earned: number;
  lost: number;
  paid: number;
  earnedUsd: number;
  todayPoints: number;
}

interface StreakStatus {
  streakMet: boolean;
  todayPoints: number;
  dailyStreakMin: number;
  pointsNeeded: number;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarMobileOpen, setSidebarMobileOpen] = useState(false);
  const [balance, setBalance] = useState<PointBalance | null>(null);
  const [streakStatus, setStreakStatus] = useState<StreakStatus | null>(null);

  useEffect(() => {
    setSidebarMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, isLoading, router]);

  useEffect(() => {
    const fetchBalance = async () => {
      try {
        const [balanceRes, streakRes] = await Promise.all([
          axiosInstance.get<PointBalance>('/api/v1/points/balance'),
          axiosInstance.get<StreakStatus>('/api/v1/points/streak-status'),
        ]);
        setBalance(balanceRes.data);
        setStreakStatus(streakRes.data);
      } catch (err) {
        console.error('Error fetching balance:', err);
      }
    };

    if (isAuthenticated) {
      fetchBalance();
      const handler = () => fetchBalance();
      window.addEventListener('refreshBalance', handler);
      return () => window.removeEventListener('refreshBalance', handler);
    }
  }, [isAuthenticated]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-base">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
          <p className="mt-4 text-text-secondary">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const menuItems = [
    { href: '/dashboard', label: 'Dashboard', icon: Home },
    { href: '/dashboard/apps', label: 'Apps', icon: Smartphone },
    { href: '/dashboard/points', label: 'My Points', icon: TrendingUp },
    { href: '/dashboard/withdrawals', label: 'Withdrawals', icon: Wallet },
    { href: '/dashboard/referrals', label: 'Referrals', icon: Users },
    { href: '/dashboard/my-profile', label: 'My Profile', icon: User },
    ...(!user?.isAdmin ? [{ href: '/dashboard/support', label: 'Support', icon: MessageSquare }] : []),
    { href: '#logout', label: 'Logout', icon: LogOut, onClick: logout },
  ];

  const isActive = (href: string) => pathname === href;

  return (
    <div className="min-h-screen bg-bg-base flex">
      {/* Mobile backdrop */}
      {sidebarMobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`bg-bg-elevated border-r border-surface-accent transition-all duration-300 fixed h-screen overflow-y-auto z-50
          w-64 ${!sidebarOpen ? 'lg:w-20' : ''}
          ${sidebarMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Logo */}
        <div className="p-4 border-b border-surface-accent flex justify-center items-center">
          {sidebarOpen ? (
            <Link href="/dashboard">
              <Image src="/logo.svg" alt="Money4Apps" width={200} height={40} priority style={{ width: 'auto', height: 'auto' }} />
            </Link>
          ) : (
            <>
              <Link href="/dashboard" className="hidden lg:flex justify-center">
                <Image src="/logo2.svg" alt="Money4Apps" width={32} height={32} priority style={{ width: 'auto', height: 'auto' }} />
              </Link>
              <Link href="/dashboard" className="lg:hidden">
                <Image src="/logo.svg" alt="Money4Apps" width={200} height={40} priority style={{ width: 'auto', height: 'auto' }} />
              </Link>
            </>
          )}
        </div>

        {/* Navigation */}
        <nav className="px-3 py-6 space-y-2">
          {menuItems.map((item) => {
            const IconComponent = item.icon;
            if (item.onClick) {
              return (
                <button
                  key={item.label}
                  onClick={item.onClick}
                  className="w-full flex items-center gap-4 px-4 py-3 rounded-lg transition-all group text-text-secondary hover:text-brand-500 hover:bg-bg-base"
                >
                  <IconComponent size={20} />
                  {sidebarOpen ? (
                    <span className="text-sm font-semibold">{item.label}</span>
                  ) : (
                    <span className="text-sm font-semibold lg:hidden">{item.label}</span>
                  )}
                </button>
              );
            }
            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={`flex items-center gap-4 px-4 py-3 rounded-lg transition-all group ${
                    isActive(item.href)
                      ? 'bg-brand-500 text-white'
                      : 'text-text-secondary hover:text-brand-500 hover:bg-bg-base'
                  }`}
                >
                  <IconComponent size={20} />
                  {sidebarOpen ? (
                    <span className="text-sm font-semibold">{item.label}</span>
                  ) : (
                    <span className="text-sm font-semibold lg:hidden">{item.label}</span>
                  )}
                </div>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className={`flex-1 transition-all duration-300 min-w-0 ${sidebarOpen ? 'lg:ml-64' : 'lg:ml-20'}`}>
        {/* Top Bar */}
        <div className="sticky top-0 bg-bg-elevated border-b border-surface-accent px-4 md:px-6 py-4 flex justify-between items-center z-30">
          {/* Mobile: hamburger */}
          <button
            onClick={() => setSidebarMobileOpen(!sidebarMobileOpen)}
            className="lg:hidden text-text-secondary hover:text-text-primary transition-colors"
          >
            {sidebarMobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          {/* Desktop: collapse toggle */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="hidden lg:block text-text-secondary hover:text-text-primary transition-colors"
          >
            {sidebarOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
          </button>

          <div className="flex items-center gap-6">
            {streakStatus && !streakStatus.streakMet && (
              <div className="flex items-center gap-2 px-3 py-2 bg-red-900 bg-opacity-20 border border-red-700 rounded-lg">
                <AlertCircle size={16} className="text-red-500" />
                <div className="text-xs">
                  <p className="text-red-400 font-semibold">Daily goal</p>
                  <p className="text-red-300">{streakStatus.pointsNeeded} pts to go</p>
                </div>
              </div>
            )}
            <div className="text-right">
              <p className="text-sm font-semibold text-text-primary">
                {user?.fullName}
                <span className="ml-2 text-xs font-normal text-text-muted hidden sm:inline">#{user?.id}</span>
              </p>
              <p className="text-xs text-text-secondary hidden sm:block">{user?.email}</p>
            </div>
            {balance && (
              <button
                onClick={() => router.push('/dashboard/points')}
                className="text-right border-l border-surface-accent pl-6 hover:opacity-80 transition-opacity cursor-pointer"
              >
                <p className="text-xs text-text-muted">Points</p>
                <p className="text-lg font-bold text-brand-500">{balance.earned.toLocaleString()}</p>
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-4 md:p-8">{children}</div>
      </main>
    </div>
  );
}
