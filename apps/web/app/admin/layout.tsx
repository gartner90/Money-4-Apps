'use client';

import { useAuth } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Home, Users, Smartphone, Settings, Trophy, Wallet, LogOut, ChevronLeft, ChevronRight } from 'lucide-react';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mounted, setMounted] = useState(false);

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

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !user?.isAdmin)) {
      router.push('/login');
    }
  }, [isAuthenticated, isLoading, user, router]);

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
    { href: '/admin/settings', label: 'Settings', icon: Settings },
    { href: '/admin/prizes', label: 'Prizes', icon: Trophy },
    { href: '/admin/withdrawals', label: 'Withdrawals', icon: Wallet },
    { href: '#logout', label: 'Logout', icon: LogOut, onClick: logout },
  ];

  return (
    <div className="min-h-screen bg-bg-base flex">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'w-64' : 'w-20'
        } bg-bg-elevated border-r border-surface-accent transition-all duration-300 fixed h-screen overflow-y-auto`}
      >
        <div className="p-6">
          {sidebarOpen && <Image src="/logo.svg" alt="Money4Apps" width={200} height={40} priority style={{ width: 'auto', height: 'auto' }} />}
          {!sidebarOpen && <Image src="/logo2.svg" alt="Money4Apps" width={40} height={40} priority unoptimized style={{ width: 'auto', height: 'auto' }} />}
        </div>

        <nav className="px-3 space-y-2">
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
                  {sidebarOpen && <span className="text-sm font-semibold">{item.label}</span>}
                </button>
              );
            }
            return (
              <Link key={item.href} href={item.href}>
                <div className="flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-bg-base text-text-secondary hover:text-brand-500 transition-all group">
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
        <div className="sticky top-0 bg-bg-elevated border-b border-surface-accent px-8 py-4 flex justify-between items-center z-10">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-text-secondary hover:text-text-primary transition-colors"
          >
            {sidebarOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
          </button>
          <Link href="/dashboard" className="text-sm font-semibold text-brand-500 hover:text-brand-400">
            ← Back to Dashboard
          </Link>
        </div>

        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}
