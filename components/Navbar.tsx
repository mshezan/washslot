'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { HOSTELS, clearStoredSession, getAuthenticatedUser, getSupabaseClient, isSupabaseConfigured, type AppUser } from '@/lib/supabaseClient';
import { toast } from 'react-hot-toast';

const navItems = [
  {
    href: '/',
    label: 'Dashboard',
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
      </svg>
    ),
  },
  {
    href: '/requests',
    label: 'Requests',
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    ),
  },
  {
    href: '/about',
    label: 'Profile',
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    ),
  },
  {
    href: '/report',
    label: 'Report',
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 3h.01M10.3 3.9l-7.1 12.3A2 2 0 004.9 19h14.2a2 2 0 001.7-2.8L13.7 3.9a2 2 0 00-3.4 0z" />
      </svg>
    ),
  },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<AppUser | null>(null);
  const hostelName = session?.hostel ? HOSTELS[session.hostel] : null;

  useEffect(() => {
    getAuthenticatedUser().then(setSession);
  }, []);

  const handleLogout = async () => {
    clearStoredSession();
    setSession(null);
    if (isSupabaseConfigured()) {
      await getSupabaseClient().auth.signOut();
      toast.success('Signed out');
    }
    router.push('/login');
  };

  const isActivePath = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <>
      <nav className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="mx-auto grid w-full max-w-[960px] grid-cols-[1fr_auto_1fr] items-center px-4 py-3 sm:px-6 lg:px-8">
          <div className="hidden items-center gap-3 md:flex">
            <Link href="/" className="font-heading text-[20px] font-bold text-[var(--text-primary)] focus-ring w-fit rounded-[6px] tracking-tight">
              Wash<span className="text-[var(--accent)]">Slot</span>
            </Link>
            {hostelName ? <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-base)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]">{hostelName}</span> : null}
          </div>

          <Link href="/" className="font-heading text-[18px] font-bold text-[var(--text-primary)] focus-ring w-fit rounded-[6px] tracking-tight md:hidden">
            Wash<span className="text-[var(--accent)]">Slot</span>
          </Link>

          <div className="hidden items-center rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-base)] p-1 md:flex">
            {navItems.map((item) => {
              const active = isActivePath(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`min-h-[40px] rounded-[7px] px-4 py-2 text-sm font-medium transition duration-150 focus-ring ${
                    active
                      ? 'bg-[var(--accent)] text-white shadow-[0_4px_12px_rgba(59,130,246,0.18)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
          <span className="justify-self-center rounded-full bg-[var(--accent-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent)] md:hidden">
            {hostelName ?? 'Your hostel'}
          </span>
          <div className="hidden justify-self-end md:block">
            {session ? (
              <button
                type="button"
                onClick={handleLogout}
                className="focus-ring rounded-[7px] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
              >
                Sign out
              </button>
            ) : null}
          </div>
        </div>
      </nav>

      {/* Mobile Bottom Tab Bar */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] md:hidden backdrop-blur-md bg-opacity-95"
        aria-label="Mobile navigation"
      >
        <div className="mx-auto flex w-full max-w-[960px] items-center justify-around">
          {navItems.map((item) => {
            const active = isActivePath(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[60px] flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition duration-150 focus-ring ${
                  active
                    ? 'text-[var(--accent)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <div className={`transition-transform duration-150 ${active ? 'scale-110' : ''}`}>
                  {item.icon}
                </div>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
