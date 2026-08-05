'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { HOSTELS, cacheProfile, clearStoredSession, getAuthenticatedUser, getStoredReservations, getSupabaseClient, isSupabaseConfigured, setStoredSession, type AppUser, type Hostel, type Reservation } from '@/lib/supabaseClient';
import { formatSlotRange12h } from '@/lib/slotUtils';

function formatMemberSince(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

function formatRecentWash(reservations: Reservation[]): string {
  if (!reservations.length) return '—';
  const sorted = [...reservations].sort((a, b) => new Date(b.slot_date).getTime() - new Date(a.slot_date).getTime());
  const latest = sorted[0];
  const today = new Date().toISOString().slice(0, 10);
  if (latest.slot_date === today) return 'Today';
  return formatMemberSince(latest.slot_date);
}

export default function ProfilePage() {
  const router = useRouter();
  const [session, setSession] = useState<AppUser | null>(null);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [hostelDraft, setHostelDraft] = useState<Hostel>('ashoka');

  useEffect(() => {
    getAuthenticatedUser().then(async (current) => {
      if (!current) {
        router.replace('/login');
        return;
      }
      setSession(current);
      setNameDraft(current.full_name);
      setHostelDraft(current.hostel ?? 'ashoka');
      if (isSupabaseConfigured()) {
        const { data } = await getSupabaseClient().from('reservations').select('*').eq('user_id', current.id);
        setReservations((data ?? []) as Reservation[]);
      } else {
        setReservations(getStoredReservations().filter((item) => item.user_id === current.id));
      }
    });
  }, [router]);

  const handleSaveName = async () => {
    if (!session || !nameDraft.trim()) return;
    const updated = { ...session, full_name: nameDraft.trim(), hostel: hostelDraft };
    if (isSupabaseConfigured()) {
      const { error } = await getSupabaseClient().from('profiles').update({ full_name: updated.full_name, hostel: updated.hostel }).eq('id', updated.id);
      if (error) return;
      cacheProfile(updated);
    } else {
      setStoredSession(updated);
    }
    setSession(updated);
    setEditing(false);
  };

  const handleSignOut = async () => {
    clearStoredSession();
    if (isSupabaseConfigured()) await getSupabaseClient().auth.signOut();
    router.push('/login');
  };

  if (!session) return null;

  const totalReservations = reservations.length;
  const recentWash = formatRecentWash(reservations.filter((r) => r.status !== 'cancelled'));

  return (
    <main className="min-h-screen bg-[var(--bg-base)] pb-24 md:pb-8">
      <Navbar />
      <section className="app-container page-enter">
        <header className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--accent)]">User Profile</p>
          <h1 className="page-title mt-1 font-heading font-bold text-[var(--text-primary)]">
            {session.full_name}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{session.email}</p>
          <p className="mt-1 text-xs text-[var(--text-disabled)]">
            Member since {formatMemberSince(session.created_at)}
          </p>
        </header>

        {/* Personal Stats Row */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="card-surface p-4 sm:p-5">
            <p className="text-xs font-medium text-[var(--text-secondary)]">Total washes</p>
            <p className="mt-2 font-heading text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">{totalReservations}</p>
          </div>
          <div className="card-surface p-4 sm:p-5">
            <p className="text-xs font-medium text-[var(--text-secondary)]">Most recent wash</p>
            <p className="mt-2 font-heading text-xl font-bold text-[var(--text-primary)] sm:text-2xl">{recentWash}</p>
          </div>
          <div className="card-surface col-span-2 p-4 sm:col-span-1 sm:p-5">
            <p className="text-xs font-medium text-[var(--text-secondary)]">Active slot</p>
            <p className="mt-2 font-heading text-xl font-bold text-[var(--accent)] sm:text-2xl truncate">
              {(() => {
                const active = reservations.find((r) => r.status === 'active');
                return active ? formatSlotRange12h(active.slot_start, active.slot_end) : 'None';
              })()}
            </p>
          </div>
        </div>

        {/* Account Details */}
        <div className="card-surface mt-6 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.1em] text-[var(--text-secondary)]">Display name</p>
              {editing ? (
                <div className="mt-2 grid max-w-sm gap-2">
                  <input value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} className="input-field text-sm" autoFocus />
                  <select value={hostelDraft} onChange={(event) => setHostelDraft(event.target.value as Hostel)} className="input-field cursor-pointer text-sm">
                    {Object.entries(HOSTELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </div>
              ) : (
                <div className="mt-1">
                  <p className="text-base font-semibold text-[var(--text-primary)]">{session.full_name}</p>
                  <p className="mt-1 text-xs font-medium text-[var(--accent)]">{HOSTELS[session.hostel ?? 'ashoka']}</p>
                </div>
              )}
            </div>
            {editing ? (
              <div className="flex gap-2">
                <button type="button" onClick={handleSaveName} className="btn-primary px-4 py-2 text-xs font-semibold">
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(session.full_name);
                    setHostelDraft(session.hostel ?? 'ashoka');
                    setEditing(false);
                  }}
                  className="btn-secondary px-4 py-2 text-xs font-medium"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setEditing(true)} className="btn-secondary px-4 py-2 text-xs font-medium">
                Edit name
              </button>
            )}
          </div>
        </div>

        {/* Sign Out Section (Separated) */}
        <div className="mt-10 pt-6 border-t border-[var(--border-hairline)] flex justify-start">
          <button type="button" onClick={handleSignOut} className="btn-destructive px-5 py-2.5 text-xs font-semibold">
            Sign out
          </button>
        </div>
      </section>
    </main>
  );
}
