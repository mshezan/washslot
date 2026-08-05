'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('App Error:', error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-base)] px-4 text-center">
      <div className="card-surface max-w-md p-8">
        <p className="font-heading text-xs font-semibold uppercase tracking-[0.15em] text-[var(--status-full)]">
          Something went wrong
        </p>
        <h2 className="mt-2 font-heading text-2xl font-bold text-[var(--text-primary)]">
          An unexpected error occurred
        </h2>
        <p className="mt-3 text-sm text-[var(--text-secondary)]">
          {error.message || 'We could not complete your request. Please try again.'}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button type="button" onClick={() => reset()} className="btn-primary px-5 py-2.5 text-xs font-semibold">
            Try again
          </button>
          <Link href="/" className="btn-secondary px-5 py-2.5 text-xs font-medium">
            Go to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
