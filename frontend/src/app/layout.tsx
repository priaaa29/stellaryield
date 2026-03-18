import type { Metadata } from 'next';
import './globals.css';
import Providers from '@/components/Providers';

export const metadata: Metadata = {
  title: 'StellarYield — AMM on Soroban',
  description: 'A constant-product AMM and LP vault on Soroban',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-surface-950 text-white font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
