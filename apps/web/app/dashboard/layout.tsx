'use client';

import { useAuth } from '@/lib/auth';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Home, TrendingUp, Wallet, Smartphone, Users, MessageSquare, LogOut, ChevronLeft, ChevronRight } from 'lucide-react';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, isLoading, router]);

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
    ...(!user?.isAdmin ? [{ href: '/dashboard/support', label: 'Support', icon: MessageSquare }] : []),
    { href: '#logout', label: 'Logout', icon: LogOut, onClick: logout },
  ];

  const isActive = (href: string) => pathname === href;

  return (
    <div className="min-h-screen bg-bg-base flex">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'w-64' : 'w-20'
        } bg-bg-elevated border-r border-surface-accent transition-all duration-300 fixed h-screen overflow-y-auto z-40`}
      >
        {/* Logo */}
        <div className="p-4 border-b border-surface-accent flex justify-center items-center">
          {sidebarOpen ? (
            <Link href="/dashboard">
              <Image src="/logo.svg" alt="Money4Apps" width={200} height={40} priority style={{ width: 'auto', height: 'auto' }} />
            </Link>
          ) : (
            <Link href="/dashboard" className="flex justify-center">
              <Image src="/logo2.svg" alt="Money4Apps" width={32} height={32} priority style={{ width: 'auto', height: 'auto' }} />
            </Link>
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
                  {sidebarOpen && <span className="text-sm font-semibold">{item.label}</span>}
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
                  {sidebarOpen && <span className="text-sm font-semibold">{item.label}</span>}
                </div>
              </Link>
            );
          })}
        </nav>

      </aside>

      {/* Main Content */}
      <main className={`${sidebarOpen ? 'ml-64' : 'ml-20'} flex-1 transition-all duration-300`}>
        {/* Top Bar */}
        <div className="sticky top-0 bg-bg-elevated border-b border-surface-accent px-6 py-4 flex justify-between items-center z-30">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-text-secondary hover:text-text-primary transition-colors"
          >
            {sidebarOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
          </button>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-semibold text-text-primary">
                {user?.fullName}
                <span className="ml-2 text-xs font-normal text-text-muted">#{user?.id}</span>
              </p>
              <p className="text-xs text-text-secondary">{user?.email}</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}
