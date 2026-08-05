'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { DEMO_EMAIL, DEMO_PASSWORD, HOSTELS, seedDemoUser, setStoredSession, getStoredUsers, getAuthenticatedUser, getSupabaseClient, isSupabaseConfigured, type Hostel } from '@/lib/supabaseClient';

export default function LoginPage() {
  const [email, setEmail] = useState(isSupabaseConfigured() ? '' : DEMO_EMAIL);
  const [password, setPassword] = useState(isSupabaseConfigured() ? '' : DEMO_PASSWORD);
  const [hostel, setHostel] = useState<Hostel>('ashoka');
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const router = useRouter();

  useEffect(() => {
    seedDemoUser();
    getAuthenticatedUser().then((session) => session && router.replace('/'));
  }, [router]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setEmailError('');
    setPasswordError('');

    if (!email.trim() || !email.includes('@')) {
      setEmailError('Enter a valid email');
      return;
    }

    if (!password.trim()) {
      setPasswordError('Enter your password');
      return;
    }

    setLoading(true);
    if (!isSupabaseConfigured()) {
      const users = getStoredUsers();
      const user = users.find((entry) => entry.email === email);
      if (user && password === DEMO_PASSWORD) {
        setStoredSession({ ...user, full_name: user.full_name || 'Test Student' });
        toast.success('Signed in with demo account');
        router.replace('/');
        setLoading(false);
        return;
      }

      toast.error('Please use the demo account or set your Supabase credentials');
      setLoading(false);
      return;
    }

    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setPasswordError(error.message);
      setLoading(false);
      return;
    }
    if (data.user) {
      await supabase.from('profiles').update({ hostel }).eq('id', data.user.id);
      await supabase.auth.updateUser({ data: { hostel } });
    }
    toast.success('Signed in successfully');
    router.replace('/');
    setLoading(false);
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
      <div className="page-enter w-full max-w-md rounded-[16px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[0_20px_60px_rgba(0,0,0,0.28)] sm:p-8">
        <div className="mb-8">
          <Link href="/" className="font-heading text-[22px] font-bold text-[var(--text-primary)] tracking-tight">
            Wash<span className="text-[var(--accent)]">Slot</span>
          </Link>
          <h1 className="mt-4 font-heading text-[28px] font-bold text-[var(--text-primary)]">Welcome back</h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">Log in to reserve a slot for your next wash.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-secondary)] mb-1.5">
              Email address
            </label>
            <input
              id="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              placeholder="name@hostel.edu"
              className="input-field"
            />
            {emailError ? <p className="mt-1.5 text-xs text-[var(--status-full)] font-medium">{emailError}</p> : null}
          </div>
          <div>
            <label htmlFor="hostel" className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-secondary)] mb-1.5">
              Current hostel
            </label>
            <select id="hostel" value={hostel} onChange={(event) => setHostel(event.target.value as Hostel)} className="input-field cursor-pointer">
              {Object.entries(HOSTELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-secondary)] mb-1.5">
              Password
            </label>
            <input
              id="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              placeholder="••••••••"
              className="input-field"
            />
            {passwordError ? <p className="mt-1.5 text-xs text-[var(--status-full)] font-medium">{passwordError}</p> : null}
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full mt-2 font-semibold">
            {loading ? 'Signing in…' : 'Log in'}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
          New here?{' '}
          <Link href="/register" className="font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] focus-ring rounded-[4px]">
            Create an account
          </Link>
        </p>
        {!isSupabaseConfigured() ? (
          <div className="mt-6 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-base)] p-4 text-xs text-[var(--text-secondary)]">
            <span className="font-medium text-[var(--text-primary)]">Demo Account:</span> {DEMO_EMAIL} / {DEMO_PASSWORD}
          </div>
        ) : null}
      </div>
    </main>
  );
}
