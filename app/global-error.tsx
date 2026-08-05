'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#0A0C10] text-[#E8EAED] flex items-center justify-center p-4">
        <div className="rounded-[16px] border border-[#262B33] bg-[#14171C] p-8 max-w-md text-center">
          <h2 className="font-heading text-xl font-bold">A critical error occurred</h2>
          <p className="mt-2 text-sm text-[#8A9099]">{error.message || 'Application encountered a root layout error.'}</p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 inline-flex items-center justify-center rounded-[8px] bg-[#3B82F6] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2E6FDB]"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
