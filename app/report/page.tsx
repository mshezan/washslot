'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import Navbar from '@/components/Navbar';
import { HOSTELS, getAuthenticatedUser, getSupabaseClient, isSupabaseConfigured, type AppUser, type Machine } from '@/lib/supabaseClient';

type IssueType = 'not_working' | 'leaking' | 'damaged' | 'other';

const issueLabels: Record<IssueType, string> = {
  not_working: 'Machine is not working',
  leaking: 'Water leak',
  damaged: 'Visible damage',
  other: 'Other issue',
};

const issueDescriptions: Record<IssueType, string> = {
  not_working: 'It will not start or finish a cycle.',
  leaking: 'Water is pooling around the machine.',
  damaged: 'A panel, door, or control looks damaged.',
  other: 'Something else needs attention.',
};

export default function ReportPage() {
  const router = useRouter();
  const [session, setSession] = useState<AppUser | null>(null);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [machineId, setMachineId] = useState('1');
  const [issueType, setIssueType] = useState<IssueType>('not_working');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getAuthenticatedUser().then(async (user) => {
      if (!user) router.replace('/login');
      else {
        setSession(user);
        if (isSupabaseConfigured()) {
          const { data } = await getSupabaseClient().from('machines').select('id, label, hostel').eq('hostel', user.hostel ?? 'ashoka');
          const hostelMachines = (data ?? []) as Machine[];
          setMachines(hostelMachines);
          if (hostelMachines[0]) setMachineId(String(hostelMachines[0].id));
        }
      }
    });
  }, [router]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!session) return;
    if (!isSupabaseConfigured()) {
      toast.error('Connect Supabase before submitting reports.');
      return;
    }

    setSubmitting(true);
    const { error } = await getSupabaseClient().from('machine_reports').insert({
      user_id: session.id,
      machine_id: Number(machineId),
      issue_type: issueType,
      details: details.trim() || null,
    });
    setSubmitting(false);

    if (error) {
      toast.error(error.message);
      return;
    }
    setDetails('');
    toast.success('Report submitted. Thanks for letting us know.');
  };

  if (!session) return null;

  return (
    <main className="min-h-screen pb-24 md:pb-8">
      <Navbar />
      <section className="app-container page-enter max-w-3xl">
        <header className="mb-7 border-b border-[var(--border-hairline)] pb-7 sm:mb-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-muted)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" /> Machine support
          </div>
          <h1 className="page-title mt-3 font-heading font-bold text-[var(--text-primary)]">Report a machine issue</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
            You are reporting machines in <span className="font-medium text-[var(--text-primary)]">{HOSTELS[session.hostel ?? 'ashoka']}</span>. Your report goes straight to the laundry team.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="card-surface overflow-hidden">
          <div className="space-y-7 p-5 sm:p-7">
            <fieldset>
              <legend className="text-sm font-semibold text-[var(--text-primary)]">Which machine?</legend>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">Select the number shown on the machine.</p>
              <div className="mt-4 grid grid-cols-4 gap-2 sm:max-w-sm">
                {machines.map((machine) => {
                  const selected = machineId === String(machine.id);
                  return (
                    <button
                      key={machine.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setMachineId(String(machine.id))}
                      className={`focus-ring min-h-[52px] rounded-[10px] border text-sm font-semibold transition ${selected ? 'border-[var(--accent)] bg-[var(--accent-muted)] text-[var(--accent)]' : 'border-[var(--border-hairline)] bg-[var(--bg-base)] text-[var(--text-secondary)] hover:border-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
                    >
                      {machine.label.replace('Machine ', '')}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset>
              <legend className="text-sm font-semibold text-[var(--text-primary)]">What is the issue?</legend>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {(Object.keys(issueLabels) as IssueType[]).map((type) => {
                  const selected = issueType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setIssueType(type)}
                      className={`focus-ring flex min-h-[76px] flex-col items-start rounded-[10px] border p-3.5 text-left transition ${selected ? 'border-[var(--accent)] bg-[var(--accent-muted)]' : 'border-[var(--border-hairline)] bg-[var(--bg-base)] hover:border-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]'}`}
                    >
                      <span className={selected ? 'text-sm font-semibold text-[var(--accent)]' : 'text-sm font-semibold text-[var(--text-primary)]'}>{issueLabels[type]}</span>
                      <span className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{issueDescriptions[type]}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label htmlFor="details" className="text-sm font-semibold text-[var(--text-primary)]">Anything else we should know? <span className="font-normal text-[var(--text-secondary)]">(optional)</span></label>
              <textarea id="details" value={details} onChange={(event) => setDetails(event.target.value)} maxLength={500} rows={4} placeholder="Example: the machine stops after five minutes, or the door will not close." className="input-field mt-3 resize-y" />
              <p className="mt-1.5 text-right text-[11px] text-[var(--text-disabled)]">{details.length}/500</p>
            </div>
          </div>
          <div className="flex flex-col gap-3 border-t border-[var(--border-hairline)] bg-[var(--bg-base)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <p className="text-xs text-[var(--text-secondary)]">We will review this report as soon as possible.</p>
            <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto">
              {submitting ? 'Sending report…' : 'Submit report'}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
