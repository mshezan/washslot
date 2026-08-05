import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-base)] px-4 text-center">
      <div className="card-surface max-w-md p-8">
        <p className="font-heading text-xs font-semibold uppercase tracking-[0.15em] text-[var(--accent)]">
          404 — Page Not Found
        </p>
        <h1 className="mt-2 font-heading text-2xl font-bold text-[var(--text-primary)]">
          Looking for a wash slot?
        </h1>
        <p className="mt-3 text-sm text-[var(--text-secondary)]">
          This page doesn’t exist or has moved. Head back to the main dashboard.
        </p>
        <div className="mt-6 flex justify-center">
          <Link href="/" className="btn-primary px-5 py-2.5 text-xs font-semibold">
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
