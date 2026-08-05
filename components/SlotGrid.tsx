'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { MACHINE_COUNT } from '@/lib/config';
import {
  consumeAsapRequest,
  cacheProfile,
  getAuthenticatedUser,
  getAsapRequestsRemaining,
  getSupabaseClient,
  getStoredReservations,
  getStoredSession,
  type AppUser,
  type BookingType,
  type Machine,
  type PreferredWindow,
  type Reservation,
  setStoredReservations,
  setStoredSession,
  isSupabaseConfigured,
} from '@/lib/supabaseClient';
import {
  buildScheduleSlots,
  buildTimelineItems,
  filterSlotsByWindow,
  formatSlotRange12h,
  formatTime12h,
  type SlotItem,
  type TimelineItem,
} from '@/lib/slotUtils';

const windowLabels: Record<PreferredWindow, string> = {
  today: 'Today (All Day)',
  morning: 'Morning (8 AM – 11 AM)',
  afternoon: 'Afternoon (12 PM – 4 PM)',
  evening: 'Evening (5 PM – 9 PM)',
};

function getSlotStatus(available: number, total: number): 'available' | 'limited' | 'full' {
  if (available <= 0) return 'full';
  if (available === 1) return 'limited';
  return 'available';
}

const statusColors = {
  available: 'var(--status-available)',
  limited: 'var(--status-limited)',
  full: 'var(--status-full)',
};

function WaterDropIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 shrink-0 text-[var(--status-blocked)]" aria-hidden="true">
      <path fillRule="evenodd" d="M10 2.5c-1.5 2.5-4 5.5-4 8.5a4 4 0 108 0c0-3-2.5-6-4-8.5zM10 18a6.5 6.5 0 01-6.5-6.5c0-3.5 2.8-7 4.9-9.5a1 1 0 011.2 0C11.7 4.5 14.5 8 14.5 11.5A6.5 6.5 0 0110 18z" clipRule="evenodd" />
    </svg>
  );
}

function SlotTimelineRow({
  slot,
  reservedCount,
  machineCount,
  activeReservation,
  onReserve,
}: {
  slot: SlotItem;
  reservedCount: number;
  machineCount: number;
  activeReservation: Reservation | undefined;
  onReserve: (slot: SlotItem) => void;
}) {
  const available = Math.max(0, machineCount - reservedCount);
  const used = Math.min(machineCount, reservedCount);
  const status = getSlotStatus(available, machineCount);
  const fillPercent = (used / machineCount) * 100;
  const isFull = available <= 0;
  const hasActive = Boolean(activeReservation);
  const disabled = isFull || hasActive;

  return (
    <div className="grid grid-cols-[56px_minmax(0,1fr)] gap-3 sm:grid-cols-[88px_minmax(0,1fr)] sm:gap-4 items-start">
      <div className="pt-3 text-right">
        <p className="text-xs font-medium text-[var(--text-secondary)] sm:text-sm">{formatTime12h(slot.start)}</p>
      </div>
      <div className="card-surface p-4 transition-colors hover:bg-[var(--bg-surface-hover)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between sm:justify-start sm:gap-3">
              <p className="text-sm font-semibold text-[var(--text-primary)]">{formatSlotRange12h(slot.start, slot.end)}</p>
              {status === 'limited' ? (
                <span className="rounded-full bg-[color-mix(in_srgb,var(--status-limited)_15%,transparent)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-limited)]">
                  1 left!
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {available}/{machineCount} machine{available === 1 ? '' : 's'} available
            </p>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-base)]">
              <div
                className="fill-bar"
                style={{
                  width: `${fillPercent}%`,
                  backgroundColor: statusColors[status],
                }}
              />
            </div>
          </div>
          <div className="relative shrink-0 pt-1 sm:pt-0">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onReserve(slot)}
              title={
                hasActive
                  ? 'Cancel your current reservation to book another slot'
                  : isFull
                  ? 'All machines are taken for this time slot'
                  : 'Reserve this time slot'
              }
              className="btn-primary w-full min-w-[96px] px-4 py-2 text-xs font-semibold sm:w-auto sm:text-sm disabled:cursor-not-allowed disabled:bg-[var(--bg-surface-hover)] disabled:border disabled:border-[var(--border-hairline)] disabled:text-[var(--text-disabled)] disabled:hover:scale-100"
            >
              {isFull ? 'Full' : 'Reserve'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function BlackoutRow({ label }: { label: string }) {
  return (
    <div className="grid grid-cols-[56px_minmax(0,1fr)] gap-3 sm:grid-cols-[88px_minmax(0,1fr)] sm:gap-4 items-center">
      <div className="text-right">
        <p className="text-xs font-medium text-[var(--text-disabled)]">11:00 AM</p>
      </div>
      <div className="flex items-center gap-3 rounded-[16px] border border-dashed border-[var(--status-blocked)] bg-[var(--bg-surface)] px-4 py-3.5 text-xs sm:text-sm font-medium text-[var(--status-blocked)]">
        <WaterDropIcon />
        <span>{label}</span>
      </div>
    </div>
  );
}

export default function SlotGrid() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [session, setSession] = useState<AppUser | null>(null);
  const [windowSelection, setWindowSelection] = useState<PreferredWindow>('today');
  const [bookingMode, setBookingMode] = useState<BookingType>('scheduled');
  const slots = useMemo(() => buildScheduleSlots(), []);

  useEffect(() => {
    const load = async () => {
      if (!isSupabaseConfigured()) {
        setReservations(getStoredReservations());
        setSession(getStoredSession());
        return;
      }
      const user = await getAuthenticatedUser();
      setSession(user);
      if (!user) return;
      const supabase = getSupabaseClient();
      const [{ data: profile }, { data, error }] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, email, full_name, created_at, asap_requests_used, asap_requests_month, hostel')
          .eq('id', user.id)
          .single(),
        supabase
        .from('reservations')
        .select('*')
        .eq('status', 'active'),
      ]);
      if (profile) {
        const fullProfile = profile as AppUser;
        cacheProfile(fullProfile);
        setSession(fullProfile);
        const { data: hostelMachines } = await supabase.from('machines').select('id, label, hostel').eq('hostel', fullProfile.hostel ?? 'ashoka');
        setMachines((hostelMachines ?? []) as Machine[]);
      }
      if (error) toast.error(`Could not load reservations: ${error.message}`);
      else setReservations((data ?? []) as Reservation[]);
    };
    void load();
  }, []);

  const activeReservation = reservations.find((reservation) => reservation.status === 'active');
  const machineCount = machines.length || MACHINE_COUNT;
  const currentSlotLabel = activeReservation
    ? formatSlotRange12h(activeReservation.slot_start, activeReservation.slot_end)
    : null;

  const visibleSlots = useMemo(() => {
    if (bookingMode === 'asap') {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const ranked = [...filterSlotsByWindow(slots, windowSelection)].sort((left, right) => {
        const leftMinutes = Number(left.start.split(':')[0]) * 60;
        const rightMinutes = Number(right.start.split(':')[0]) * 60;
        return Math.abs(leftMinutes - currentMinutes) - Math.abs(rightMinutes - currentMinutes);
      });
      return ranked.slice(0, 4);
    }
    return filterSlotsByWindow(slots, windowSelection);
  }, [bookingMode, slots, windowSelection]);

  const timelineItems: TimelineItem[] = useMemo(() => {
    if (windowSelection !== 'today' && bookingMode !== 'asap') {
      return visibleSlots.map((slot) => ({ type: 'slot' as const, slot }));
    }
    if (bookingMode === 'asap') {
      return visibleSlots.map((slot) => ({ type: 'slot' as const, slot }));
    }
    return buildTimelineItems(visibleSlots);
  }, [visibleSlots, windowSelection, bookingMode]);

  const asapRemaining = getAsapRequestsRemaining(session);
  const today = new Date().toISOString().slice(0, 10);

  const getReservedCount = (slot: SlotItem) =>
    reservations.filter(
      (item) =>
        item.status === 'active' &&
        item.slot_date === today &&
        item.slot_start === slot.start &&
        item.slot_end === slot.end
    ).length;

  const handleReserve = async (slot: SlotItem) => {
    if (!session) {
      toast.error('Please sign in first');
      return;
    }
    if (activeReservation) {
      toast.error(`You already have a reservation at ${currentSlotLabel ?? 'an active slot'}`);
      return;
    }

    if (bookingMode === 'asap' && asapRemaining <= 0) {
      toast.error('You already used your one ASAP request this month.');
      return;
    }

    const available = machineCount - getReservedCount(slot);
    if (available <= 0) {
      toast.error('This slot is full.');
      return;
    }

    const slotReservations = reservations.filter(
      (item) => item.status === 'active' && item.slot_start === slot.start && item.slot_end === slot.end
    );

    const nextReservation: Reservation = {
      id: `${Date.now()}`,
      user_id: session.id,
      machine_id: machines.find((machine) => !slotReservations.some((reservation) => reservation.machine_id === machine.id))?.id ?? slotReservations.length + 1,
      slot_date: today,
      slot_start: slot.start,
      slot_end: slot.end,
      status: 'active',
      created_at: new Date().toISOString(),
      booking_type: bookingMode,
      preferred_window: windowSelection,
      queue_order: reservations.length + 1,
    };

    if (isSupabaseConfigured()) {
      const { id: _localId, ...reservationInput } = nextReservation;
      const { data, error } = await getSupabaseClient()
        .from('reservations')
        .insert(reservationInput)
        .select()
        .single();
      if (error) {
        toast.error(error.code === '23505' ? 'That slot was just taken. Please choose another.' : error.message);
        return;
      }
      setReservations((current) => [...current, data as Reservation]);
    } else {
      const nextReservations = [...reservations, nextReservation];
      setReservations(nextReservations);
      setStoredReservations(nextReservations);
    }

    if (bookingMode === 'asap') {
      const nextSession = consumeAsapRequest(session);
      setSession(nextSession);
      if (nextSession) {
        if (isSupabaseConfigured()) {
          await getSupabaseClient().from('profiles').update({
            asap_requests_used: nextSession.asap_requests_used,
            asap_requests_month: nextSession.asap_requests_month,
          }).eq('id', nextSession.id);
        } else {
          setStoredSession(nextSession);
        }
      }
    }

    toast.success(
      `${bookingMode === 'asap' ? 'ASAP request' : 'Reservation'} confirmed for ${formatSlotRange12h(slot.start, slot.end)}.`
    );
  };

  return (
    <div className="space-y-6">
      {activeReservation ? (
        <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--accent-muted)] p-4 text-sm text-[var(--accent)] flex items-start gap-3">
          <svg className="h-5 w-5 shrink-0 mt-0.5 text-[var(--accent)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div className="flex-1 text-xs sm:text-sm">
            You have a reservation at <span className="font-semibold text-[var(--text-primary)]">{currentSlotLabel}</span> —{' '}
            <Link href="/requests" className="font-semibold underline underline-offset-2 hover:text-[var(--accent-hover)] focus-ring rounded-[2px]">
              cancel it on Requests
            </Link>{' '}
            to book another.
          </div>
        </div>
      ) : null}

      <div className="card-surface p-4 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--accent)]">Booking options</p>
            <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
              {bookingMode === 'asap'
                ? 'ASAP mode shows the four closest slots based on current time.'
                : 'Filter by preferred window, then lock in any open slot in the timeline.'}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="flex flex-col gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-[var(--text-secondary)]">
              Window
              <select
                value={windowSelection}
                onChange={(event) => setWindowSelection(event.target.value as PreferredWindow)}
                className="input-field min-h-[44px] cursor-pointer py-2 text-xs normal-case tracking-normal"
              >
                <option value="today">All Day</option>
                <option value="morning">Morning (8-11 AM)</option>
                <option value="afternoon">Afternoon (12-4 PM)</option>
                <option value="evening">Evening (5-9 PM)</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-[var(--text-secondary)]">
              Type
              <select
                value={bookingMode}
                onChange={(event) => setBookingMode(event.target.value as BookingType)}
                className="input-field min-h-[44px] cursor-pointer py-2 text-xs normal-case tracking-normal"
              >
                <option value="scheduled">Scheduled</option>
                <option value="asap">ASAP</option>
              </select>
            </label>
          </div>
        </div>
        {bookingMode === 'asap' ? (
          <p className="mt-3 text-xs font-medium text-[var(--accent)]">
            ASAP requests remaining this month: {asapRemaining}
          </p>
        ) : null}
      </div>

      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-heading text-base font-semibold text-[var(--text-primary)] sm:text-lg">
            {bookingMode === 'asap' ? 'Nearest slots' : 'Timeline schedule'}
          </h2>
          <span className="text-xs text-[var(--text-secondary)] font-medium">{windowLabels[windowSelection]}</span>
        </div>

        <div className="space-y-3">
          {timelineItems.length === 0 ? (
            <div className="card-surface p-8 text-center text-sm text-[var(--text-secondary)]">
              No slots available in this window — try another time range.
            </div>
          ) : (
            timelineItems.map((item) =>
              item.type === 'blackout' ? (
                <BlackoutRow key="blackout" label={item.label} />
              ) : (
                <SlotTimelineRow
                  key={item.slot.key}
                  slot={item.slot}
                  reservedCount={getReservedCount(item.slot)}
                  machineCount={machineCount}
                  activeReservation={activeReservation}
                  onReserve={handleReserve}
                />
              )
            )
          )}
        </div>
      </div>
    </div>
  );
}
