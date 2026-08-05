'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { toast } from 'react-hot-toast';
import { HOSTELS, saveStoredUser, setStoredSession, getStoredUsers, getSupabaseClient, isSupabaseConfigured, type Hostel } from '@/lib/supabaseClient';

export default function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [hostel, setHostel] = useState<Hostel>('ashoka');
  const [loading, setLoading] = useState(false);
  const [fullNameError, setFullNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const router = useRouter();

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFullNameError('');
    setEmailError('');
    setPasswordError('');
    setConfirmPasswordError('');

    if (!fullName.trim()) {
      setFullNameError('Enter your full name');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setEmailError('Enter a valid email');
      return;
    }
    if (!password.trim()) {
      setPasswordError('Create a password');
      return;
    }
    if (!confirmPassword.trim()) {
      setConfirmPasswordError('Confirm your password');
      return;
    }
    if (password !== confirmPassword) {
      setConfirmPasswordError('Passwords do not match');
      return;
    }

    setLoading(true);
    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabaseClient().auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: fullName.trim(), hostel } },
      });
      if (error) {
        setEmailError(error.message);
        setLoading(false);
        return;
      }
      toast.success(data.session ? 'Account created' : 'Check your email to confirm your account');
      setLoading(false);
      router.replace(data.session ? '/' : '/login');
      return;
    }

    const users = getStoredUsers();
    if (users.some((user) => user.email === email)) {
      toast.error('A user with this email already exists');
      setLoading(false);
      return;
    }

    const newUser = {
      id: `${Date.now()}`,
      email,
      full_name: fullName,
      created_at: new Date().toISOString(),
    };
    saveStoredUser(newUser);
    setStoredSession(newUser);
    toast.success('Account created');
    setLoading(false);
    router.replace('/');
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
      <div className="page-enter w-full max-w-md rounded-[16px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[0_20px_60px_rgba(0,0,0,0.28)] sm:p-8">
        <div className="mb-8">
          <Link href="/" className="font-heading text-[22px] font-bold text-[var(--text-primary)] tracking-tight">
            Wash<span className="text-[var(--accent)]">Slot</span>
          </Link>
          <h1 className="mt-4 font-heading text-[28px] font-bold text-[var(--text-primary)]">Join WashSlot</h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">Reserve your washing machine slot in seconds.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="fullName" className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-secondary)] mb-1.5">
              Full name
            </label>
            <input
              id="fullName"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Alex Johnson"
              className="input-field"
            />
            {fullNameError ? <p className="mt-1.5 text-xs text-[var(--status-full)] font-medium">{fullNameError}</p> : null}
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
            <label htmlFor="regEmail" className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-secondary)] mb-1.5">
              Email address
            </label>
            <input
              id="regEmail"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              placeholder="name@hostel.edu"
              className="input-field"
            />
            {emailError ? <p className="mt-1.5 text-xs text-[var(--status-full)] font-medium">{emailError}</p> : null}
          </div>
          <div>
            <label htmlFor="regPassword" className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-secondary)] mb-1.5">
              Password
            </label>
            <input
              id="regPassword"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              placeholder="Create password"
              className="input-field"
            />
            {passwordError ? <p className="mt-1.5 text-xs text-[var(--status-full)] font-medium">{passwordError}</p> : null}
          </div>
          <div>
            <label htmlFor="confirmPassword" className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-secondary)] mb-1.5">
              Confirm password
            </label>
            <input
              id="confirmPassword"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              type="password"
              placeholder="Repeat password"
              className="input-field"
            />
            {confirmPasswordError ? <p className="mt-1.5 text-xs text-[var(--status-full)] font-medium">{confirmPasswordError}</p> : null}
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full mt-2 font-semibold">
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
          Already have an account?{' '}
          <Link href="/login" className="font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] focus-ring rounded-[4px]">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
