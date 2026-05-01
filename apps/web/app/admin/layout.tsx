'use client';

import { useAuth } from '@/lib/auth';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { axiosInstance } from '@/lib/axios';
import { Home, Users, Smartphone, Settings, Trophy, Wallet, CreditCard, MessageSquare, LogOut, ChevronLeft, ChevronRight, Menu, X } from 'lucide-react';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarMobileOpen, setSidebarMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [openTickets, setOpenTickets] = useState(0);
  const [pendingWithdrawals, setPendingWithdrawals] = useState(0);

  const isActive = (href: string) => pathname === href;

  useEffect(() => {
    setSidebarMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    setMounted(true);
    const savedState = localStorage.getItem('sidebarOpen');
    if (savedState !== null) {
      setSidebarOpen(JSON.parse(savedState));
    }
  }, []);

  useEffect(() => {
    if (mounted) {
      localStorage.setItem('sidebarOpen', JSON.stringify(sidebarOpen));
    }
  }, [sidebarOpen, mounted]);

  const fetchBadges = () => {
    axiosInstance.get<{ pagination: { total: number } }>('/api/v1/admin/support', { params: { status: 'open', limit: 1 } })
      .then((r) => setOpenTickets(r.data.pagination.total))
      .catch(() => {});
    axiosInstance.get<{ pagination: { total: number } }>('/api/v1/admin/withdrawals', { params: { status: 'pending', limit: 1 } })
      .then((r) => setPendingWithdrawals(r.data.pagination.total))
      .catch(() => {});
  };

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !user?.isAdmin)) {
      router.push('/login');
    }
    if (!isLoading && isAuthenticated && user?.isAdmin) {
      fetchBadges();
    }
  }, [isAuthenticated, isLoading, user, router]);

  useEffect(() => {
    window.addEventListener('admin:badge-refresh', fetchBadges);
    return () => window.removeEventListener('admin:badge-refresh', fetchBadges);
  }, []);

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

  if (!user?.isAdmin) {
    return null;
  }

  const menuItems = [
    { href: '/admin', label: 'Dashboard', icon: Home },
    { href: '/admin/users', label: 'Users', icon: Users },
    { href: '/admin/apps', label: 'Apps', icon: Smartphone },
    { href: '/admin/prizes', label: 'Prizes', icon: Trophy },
    { href: '/admin/withdrawals', label: 'Withdrawals', icon: Wallet, badge: pendingWithdrawals || undefined },
    { href: '/admin/withdrawal-methods', label: 'Payout Methods', icon: CreditCard },
    { href: '/admin/support', label: 'Support', icon: MessageSquare, badge: openTickets || undefined },
    { href: '/admin/settings', label: 'Settings', icon: Settings },
    { href: '#logout', label: 'Logout', icon: LogOut, onClick: logout },
  ];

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
        <div className="p-6">
          {sidebarOpen ? (
            <Image src="/logo.svg" alt="Money4Apps" width={200} height={40} priority style={{ width: 'auto', height: 'auto' }} />
          ) : (
            <>
              <Image src="/logo2.svg" alt="Money4Apps" width={40} height={40} priority unoptimized style={{ width: 'auto', height: 'auto' }} className="hidden lg:block" />
              <Image src="/logo.svg" alt="Money4Apps" width={200} height={40} priority style={{ width: 'auto', height: 'auto' }} className="lg:hidden" />
            </>
          )}
        </div>

        <nav className="px-3 space-y-2">
          {/* "Admin" section title */}
          {sidebarOpen ? (
            <p className="px-4 pt-2 pb-1 text-xs font-bold text-text-muted uppercase tracking-widest">Admin</p>
          ) : (
            <p className="px-4 pt-2 pb-1 text-xs font-bold text-text-muted uppercase tracking-widest lg:hidden">Admin</p>
          )}

          {menuItems.map((item) => {
            const IconComponent = item.icon;
            if (item.onClick) {
              return (
                <button
                  key={item.label}
                  onClick={item.onClick}
                  className="w-full flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-bg-base text-text-secondary hover:text-brand-500 transition-all group"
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
                  className={`relative flex items-center gap-4 px-4 py-3 rounded-lg transition-all group ${isActive(item.href) ? 'text-white' : 'text-text-secondary hover:bg-bg-base hover:text-brand-500'}`}
                  style={isActive(item.href) ? { backgroundColor: '#606060' } : undefined}
                >
                  <IconComponent size={20} />

                  {/* Label */}
                  {sidebarOpen ? (
                    <span className="text-sm font-semibold flex-1">{item.label}</span>
                  ) : (
                    <span className="text-sm font-semibold flex-1 lg:hidden">{item.label}</span>
                  )}

                  {/* Inline badge (expanded, or mobile) */}
                  {item.badge && (sidebarOpen ? (
                    <span className="min-w-[20px] h-5 px-1.5 flex items-center justify-center rounded-full bg-red-500 text-white text-xs font-bold">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  ) : (
                    <span className="min-w-[20px] h-5 px-1.5 lg:hidden flex items-center justify-center rounded-full bg-red-500 text-white text-xs font-bold">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  ))}

                  {/* Dot badge (desktop collapsed only) */}
                  {!sidebarOpen && item.badge && (
                    <span className="absolute left-9 top-2 min-w-[16px] h-4 px-1 hidden lg:flex items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className={`flex-1 transition-all duration-300 min-w-0 ${sidebarOpen ? 'lg:ml-64' : 'lg:ml-20'}`}>
        <div className="sticky top-0 bg-bg-elevated border-b border-surface-accent px-4 md:px-8 py-4 flex justify-between items-center z-10">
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

          <Link href="/dashboard" className="text-sm font-semibold text-brand-500 hover:text-brand-400">
            ← Back to Dashboard
          </Link>
        </div>

        <div className="p-4 md:p-8">{children}</div>
      </main>
    </div>
  );
}
