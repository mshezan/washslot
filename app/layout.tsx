import './globals.css';
import type { Metadata } from 'next';
import { Toaster } from 'react-hot-toast';

export const metadata: Metadata = {
  title: 'WashSlot',
  description: 'A modern hostel washing machine reservation system',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)]">
        <div className="min-h-screen bg-[var(--bg-base)]">{children}</div>
        <Toaster
          position="top-right"
          toastOptions={{
            className: 'rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-sm text-[var(--text-primary)] shadow-none',
            duration: 3000,
          }}
        />
      </body>
    </html>
  );
}
