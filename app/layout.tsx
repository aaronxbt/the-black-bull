import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import PwaLifecycle from '../src/components/PwaLifecycle';
import '../src/index.css';

export const metadata: Metadata = {
  title: 'The Black Bull — $ANSEM Community Arcade',
  description:
    'The Black Bull community arcade: play, explore public $ANSEM market data, and look up balances with read-only tools.',
  applicationName: 'The Black Bull',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    title: 'Black Bull',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: [
      { url: '/black-bull-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/black-bull-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/black-bull-192.png', sizes: '192x192', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  themeColor: '#10110f',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <PwaLifecycle />
      </body>
    </html>
  );
}
