import React from 'react';
import type { Metadata } from 'next';
import './globals.css';
import { AdminShell } from '@/components/AdminContext';

export const metadata: Metadata = {
  title: 'ScrollShield Admin Console',
  description: 'Internal administration console for ScrollShield users, financials, habit analytics, and subscription plans.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" translate="no" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <AdminShell>{children}</AdminShell>
      </body>
    </html>
  );
}
