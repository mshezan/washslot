'use client';

import { toast } from 'react-hot-toast';
import { Reservation, getSupabaseClient, isSupabaseConfigured, setStoredReservations } from '@/lib/supabaseClient';
import { formatSlotRange12h } from '@/lib/slotUtils';

export default function ReservationCard({ reservation, onChange }: { reservation: Reservation; onChange: () => void }) {
  const handleCancel = async () => {
    if (isSupabaseConfigured()) {
      const { error } = await getSupabaseClient().from('reservations').update({ status: 'cancelled' }).eq('id', reservation.id);
      if (error) {
        toast.error(error.message);
        return;
      }
      onChange();
      toast.success('Reservation cancelled');
      return;
    }
    const next = JSON.parse(window.localStorage.getItem('washslot-demo-reservations') || '[]') as Reservation[];
    const updated = next.map((item) => (item.id === reservation.id ? { ...item, status: 'cancelled' } : item));
    setStoredReservations(updated);
    onChange();
    toast.success('Reservation cancelled');
  };

  return (
    <div className="rounded-[16px] border border-[var(--border-hairline)] bg-[var(--accent-muted)] p-6">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--accent)]">Current request</p>
        <span className="rounded-full bg-[color-mix(in_srgb,var(--status-available)_20%,transparent)] px-2.5 py-0.5 text-xs font-medium text-[var(--status-available)]">
          Active
        </span>
      </div>
      <p className="mt-3 font-heading text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
        {formatSlotRange12h(reservation.slot_start, reservation.slot_end)}
      </p>
      <p className="mt-1 text-sm font-medium text-[var(--text-secondary)]">
        Machine {reservation.machine_id} &nbsp;·&nbsp; {reservation.slot_date} &nbsp;·&nbsp;{' '}
        <span className="capitalize">{reservation.booking_type === 'asap' ? 'ASAP Request' : 'Scheduled Wash'}</span>
      </p>
      <div className="mt-6 flex justify-start">
        <button type="button" onClick={handleCancel} className="btn-destructive text-xs px-4 py-2 font-medium">
          Cancel reservation
        </button>
      </div>
    </div>
  );
}
