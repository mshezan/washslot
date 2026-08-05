'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import SlotGrid from '@/components/SlotGrid';
import { getAuthenticatedUser } from '@/lib/supabaseClient';

export default function DashboardPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    getAuthenticatedUser().then((session) => {
      if (!session) router.replace('/login');
      else setReady(true);
    });
  }, [router]);

  if (!ready) {
    return null;
  }

  return (
    <main className="min-h-screen bg-[var(--bg-base)] pb-24 md:pb-8">
      <Navbar />
      <section className="app-container page-enter">
        <header className="mb-7 flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-7 sm:mb-8 sm:pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[var(--accent)]">Dashboard</p>
          <h1 className="page-title mt-2 font-heading font-semibold text-[var(--text-primary)]">
            Reserve a washing slot
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-[var(--text-secondary)]">
            Pick a time, check machine availability, and lock in your wash.
          </p>
          </div>
          <p className="text-xs font-medium text-[var(--text-secondary)]">All times shown in your local time</p>
        </header>
        <SlotGrid />
      </section>
    </main>
  );
}
