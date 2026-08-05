import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

export type BookingType = 'scheduled' | 'asap';
export type PreferredWindow = 'today' | 'morning' | 'afternoon' | 'evening';
export type Hostel = 'ashoka' | 'ashwatha' | 'jasmine' | 'jasmine_annex';

export const HOSTELS: Record<Hostel, string> = {
  ashoka: 'Ashoka',
  ashwatha: 'Ashwatha',
  jasmine: 'Jasmine',
  jasmine_annex: 'Jasmine Annex',
};

export type Machine = { id: number; label: string; hostel: Hostel };

export type AppUser = {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
  asap_requests_used?: number;
  asap_requests_month?: string;
  hostel?: Hostel;
};

export type Reservation = {
  id: string;
  user_id: string;
  machine_id: number;
  slot_date: string;
  slot_start: string;
  slot_end: string;
  status: string;
  created_at: string;
  booking_type: BookingType;
  preferred_window: PreferredWindow;
  queue_order: number;
};

export const DEMO_EMAIL = 'test@washslot.com';
export const DEMO_PASSWORD = 'password123';

export const isSupabaseConfigured = () => Boolean(supabaseUrl && supabasePublishableKey);

export const createClient = () => createBrowserClient(supabaseUrl, supabasePublishableKey);

export const getSupabaseClient = () => createClient();

export const getAuthenticatedUser = async (): Promise<AppUser | null> => {
  if (!isSupabaseConfigured()) return getStoredSession();

  const supabase = getSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) return null;

  const cachedProfile = typeof window === 'undefined'
    ? null
    : window.sessionStorage.getItem(`washslot-profile-${user.id}`);
  if (cachedProfile) {
    try {
      return JSON.parse(cachedProfile) as AppUser;
    } catch {
      window.sessionStorage.removeItem(`washslot-profile-${user.id}`);
    }
  }

  return {
    id: user.id,
    email: user.email ?? '',
    full_name: String(user.user_metadata.full_name ?? user.email?.split('@')[0] ?? 'Student'),
    created_at: user.created_at,
    hostel: user.user_metadata.hostel as Hostel | undefined,
  };
};

export const cacheProfile = (user: AppUser) => {
  if (typeof window !== 'undefined') {
    window.sessionStorage.setItem(`washslot-profile-${user.id}`, JSON.stringify(user));
  }
};

const getCurrentMonthKey = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
};

const normalizeDemoUser = (user: AppUser | null): AppUser | null => {
  if (!user) return null;

  const month = getCurrentMonthKey();
  return {
    ...user,
    asap_requests_used: user.asap_requests_used ?? 0,
    asap_requests_month: user.asap_requests_month ?? month,
  };
};

export const getStoredSession = (): AppUser | null => {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem('washslot-demo-session');
  if (!raw) return null;

  try {
    return normalizeDemoUser(JSON.parse(raw) as AppUser);
  } catch {
    return null;
  }
};

export const setStoredSession = (user: AppUser) => {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('washslot-demo-session', JSON.stringify(normalizeDemoUser(user)));
  }
};

export const getAsapRequestsRemaining = (user: AppUser | null) => {
  if (!user) return 0;
  if (user.asap_requests_month !== getCurrentMonthKey()) {
    return 1;
  }
  return Math.max(0, 1 - (user.asap_requests_used ?? 0));
};

export const consumeAsapRequest = (user: AppUser | null): AppUser | null => {
  if (!user) return null;
  const month = getCurrentMonthKey();
  return {
    ...user,
    asap_requests_month: month,
    asap_requests_used: (user.asap_requests_used ?? 0) + 1,
  };
};

export const clearStoredSession = () => {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem('washslot-demo-session');
  }
};

export const getStoredReservations = (): Reservation[] => {
  if (typeof window === 'undefined') return [];
  const raw = window.localStorage.getItem('washslot-demo-reservations');
  if (!raw) return [];

  try {
    return JSON.parse(raw) as Reservation[];
  } catch {
    return [];
  }
};

export const setStoredReservations = (reservations: Reservation[]) => {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('washslot-demo-reservations', JSON.stringify(reservations));
  }
};

export const seedDemoUser = () => {
  if (typeof window === 'undefined') return;
  const existing = window.localStorage.getItem('washslot-demo-users');
  if (existing) return;

  window.localStorage.setItem(
    'washslot-demo-users',
    JSON.stringify([
      {
        id: 'demo-user-1',
        email: DEMO_EMAIL,
        full_name: 'Test Student',
        created_at: new Date().toISOString(),
        asap_requests_used: 0,
        asap_requests_month: getCurrentMonthKey(),
      },
    ])
  );
};

export const getStoredUsers = () => {
  if (typeof window === 'undefined') return [] as AppUser[];
  const raw = window.localStorage.getItem('washslot-demo-users');
  if (!raw) return [] as AppUser[];

  try {
    return JSON.parse(raw) as AppUser[];
  } catch {
    return [] as AppUser[];
  }
};

export const saveStoredUser = (user: AppUser) => {
  if (typeof window === 'undefined') return;
  const users = getStoredUsers();
  const next = [...users, user].filter(
    (entry, index, array) => index === array.findIndex((candidate) => candidate.email === entry.email)
  );
  window.localStorage.setItem('washslot-demo-users', JSON.stringify(next));
};
