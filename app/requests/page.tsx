'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import ReservationCard from '@/components/ReservationCard';
import { getAuthenticatedUser, getStoredReservations, getSupabaseClient, isSupabaseConfigured, type AppUser, type Reservation } from '@/lib/supabaseClient';
import { formatSlotRange12h } from '@/lib/slotUtils';

function statusLabel(status: string): string {
  if (status === 'cancelled') return 'Cancelled';
  if (status === 'completed') return 'Completed';
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function StatusPill({ status }: { status: string }) {
  const isCompleted = status === 'completed';

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
        isCompleted
          ? 'bg-[color-mix(in_srgb,var(--status-available)_15%,transparent)] text-[var(--status-available)]'
          : 'bg-[var(--bg-base)] text-[var(--text-secondary)] border border-[var(--border-hairline)]'
      }`}
    >
      {statusLabel(status)}
    </span>
  );
}

export default function RequestsPage() {
  const router = useRouter();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [session, setSession] = useState<AppUser | null>(null);
  const [ready, setReady] = useState(false);

  const loadReservations = useCallback(async (userId: string | undefined) => {
    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabaseClient().from('reservations').select('*').eq('user_id', userId).order('created_at', { ascending: false });
      if (error) return;
      setReservations((data ?? []) as Reservation[]);
      return;
    }
    setReservations(getStoredReservations().filter((item) => item.user_id === userId));
  }, []);

  useEffect(() => {
    getAuthenticatedUser().then((currentSession) => {
      if (!currentSession) {
        router.replace('/login');
        return;
      }
      setSession(currentSession);
      void loadReservations(currentSession.id);
      setReady(true);
    });
  }, [router, loadReservations]);

  useEffect(() => {
    const handleFocus = () => {
      if (session?.id) void loadReservations(session.id);
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [session?.id, loadReservations]);

  const refresh = () => {
    if (session?.id) void loadReservations(session.id);
  };

  if (!ready) return null;

  const current = reservations.find((reservation) => reservation.status === 'active');
  const history = reservations
    .filter((reservation) => reservation.status !== 'active')
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return (
    <main className="min-h-screen bg-[var(--bg-base)] pb-24 md:pb-8">
      <Navbar />
      <section className="app-container page-enter">
        <header className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--accent)]">Requests</p>
          <h1 className="page-title mt-1 font-heading font-bold text-[var(--text-primary)]">
            Your reservations
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Manage your active wash and browse past bookings.
          </p>
        </header>

        <div className="space-y-8">
          <section aria-labelledby="current-request-heading">
            <h2 id="current-request-heading" className="mb-4 font-heading text-base font-semibold text-[var(--text-primary)]">
              Current request
            </h2>
            {current ? (
              <ReservationCard reservation={current} onChange={refresh} />
            ) : (
              <div className="card-surface p-8 text-center">
                <p className="text-sm font-medium text-[var(--text-secondary)]">
                  No active reservation yet — grab an open slot on the Dashboard.
                </p>
                <Link href="/" className="btn-primary mt-4 inline-flex px-5 py-2.5 text-xs font-semibold">
                  Go to Dashboard
                </Link>
              </div>
            )}
          </section>

          <section aria-labelledby="history-heading">
            <h2 id="history-heading" className="mb-4 font-heading text-base font-semibold text-[var(--text-secondary)]">
              History
            </h2>
            {history.length ? (
              <div className="card-surface overflow-hidden">
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {history.map((reservation) => (
                    <li key={reservation.id} className="flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-[var(--bg-surface-hover)] sm:flex-row sm:items-center sm:justify-between sm:px-5">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          {formatSlotRange12h(reservation.slot_start, reservation.slot_end)}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          {reservation.slot_date} &nbsp;·&nbsp; Machine {reservation.machine_id}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-row items-center gap-2 sm:flex-col sm:items-end sm:gap-1">
                        <StatusPill status={reservation.status} />
                        <span className="text-[11px] text-[var(--text-disabled)]">
                          {reservation.booking_type === 'asap' ? 'ASAP' : 'Scheduled'}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="card-surface p-8 text-center text-sm font-medium text-[var(--text-secondary)]">
                No past washes yet — your history will show up here.
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}
