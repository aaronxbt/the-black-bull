import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '../src/index.css';

export const metadata: Metadata = {
  title: 'The Black Bull — $ANSEM Community Arcade',
  description:
    'The Black Bull community arcade: play, explore public $ANSEM market data, and look up balances with read-only tools.',
};

export const viewport: Viewport = {
  themeColor: '#10110f',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
