import { BLACKOUT_HOURS, MACHINE_COUNT, OPERATING_HOURS, SLOT_DURATION_MINUTES } from '@/lib/config';
import type { PreferredWindow, Reservation } from '@/lib/supabaseClient';

export type SlotItem = {
  key: string;
  label: string;
  start: string;
  end: string;
  machineCount: number;
};

export type TimelineItem =
  | { type: 'slot'; slot: SlotItem }
  | { type: 'blackout'; label: string };

function addSlot(slots: SlotItem[], hour: number) {
  const nextHour = (hour + 1) % 24;
  const startLabel = `${String(hour).padStart(2, '0')}:00`;
  const endLabel = `${String(nextHour).padStart(2, '0')}:00`;
  slots.push({
    key: `${hour}-${nextHour}`,
    label: `${startLabel} – ${endLabel}`,
    start: startLabel,
    end: endLabel,
    machineCount: MACHINE_COUNT,
  });
}

export function formatTime12h(time24: string): string {
  const hour = Number(time24.split(':')[0]);
  const period = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:00 ${period}`;
}

export function formatSlotRange12h(start: string, end: string): string {
  return `${formatTime12h(start)} – ${formatTime12h(end)}`;
}

export function buildScheduleSlots(): SlotItem[] {
  const slots: SlotItem[] = [];
  const startHour = OPERATING_HOURS.start;
  const endHour = OPERATING_HOURS.end;
  const blackoutStart = BLACKOUT_HOURS.start;
  const blackoutEnd = BLACKOUT_HOURS.end;

  for (let hour = startHour; hour < endHour; hour += SLOT_DURATION_MINUTES / 60) {
    if (hour >= blackoutStart && hour < blackoutEnd) {
      continue;
    }

    const normalizedHour = hour % 24;
    if (normalizedHour >= blackoutStart && normalizedHour < blackoutEnd) {
      continue;
    }

    addSlot(slots, normalizedHour);
  }

  if (slots.length === 0) {
    for (let hour = 16; hour < 24; hour += 1) {
      addSlot(slots, hour);
    }
    for (let hour = 0; hour < 11; hour += 1) {
      addSlot(slots, hour);
    }
  }

  return slots;
}

export function buildTimelineItems(slots: SlotItem[]): TimelineItem[] {
  const items: TimelineItem[] = [];
  const blackoutStart = BLACKOUT_HOURS.start;
  const blackoutEnd = BLACKOUT_HOURS.end;
  let blackoutInserted = false;

  for (let index = 0; index < slots.length; index += 1) {
    const slot = slots[index];
    const hour = Number(slot.start.split(':')[0]);

    if (!blackoutInserted && hour >= blackoutEnd) {
      items.push({ type: 'blackout', label: 'No water 11 AM – 4 PM' });
      blackoutInserted = true;
    }

    items.push({ type: 'slot', slot });
  }

  if (!blackoutInserted && blackoutStart > 0) {
    items.push({ type: 'blackout', label: 'No water 11 AM – 4 PM' });
  }

  return items;
}

export function filterSlotsByWindow(slots: SlotItem[], windowName: PreferredWindow): SlotItem[] {
  if (windowName === 'today') {
    return slots;
  }

  return slots.filter((slot) => {
    const hour = Number(slot.start.split(':')[0]);
    if (windowName === 'morning') {
      return hour >= 8 && hour < 11;
    }
    if (windowName === 'afternoon') {
      return hour >= 12 && hour < 16;
    }
    return hour >= 17 && hour < 21;
  });
}

export function getBestSlotForRequest(slots: SlotItem[], reservations: Reservation[], windowName: PreferredWindow): SlotItem | null {
  const candidates = [...filterSlotsByWindow(slots, windowName)].sort((left, right) => {
    const leftHour = Number(left.start.split(':')[0]);
    const rightHour = Number(right.start.split(':')[0]);
    return leftHour - rightHour;
  });

  const today = new Date().toISOString().slice(0, 10);

  return (
    candidates.find((slot) => {
      const reservedCount = reservations.filter((item) => item.status === 'active' && item.slot_date === today && item.slot_start === slot.start && item.slot_end === slot.end).length;
      return reservedCount < MACHINE_COUNT;
    }) ?? null
  );
}
