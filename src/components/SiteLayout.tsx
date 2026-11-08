import Link from 'next/link';
import { ArrowUpRight, MessageCircle, Twitter } from 'lucide-react';
import type { ReactNode } from 'react';

const navigation = [
  { href: '/', label: 'Home', page: 'home' },
  { href: '/arcade', label: 'Play the arcade', page: 'arcade' },
  { href: '/token-data', label: 'Explore token data', page: 'token-data' },
  { href: '/balance-lookup', label: 'Balance lookup', page: 'balance-lookup' },
] as const;

interface SiteLayoutProps {
  children: ReactNode;
  showNavigation?: boolean;
  currentPage?: 'home' | 'arcade' | 'token-data' | 'balance-lookup';
}

export default function SiteLayout({
  children,
  showNavigation = true,
  currentPage = 'home',
}: SiteLayoutProps) {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#10110f] font-sans text-[#f5f2e9]">
      <header className="sticky top-0 z-50 border-b border-[#2a2b25] bg-[#10110f]/95 px-4 py-3 backdrop-blur-xl md:px-10">
        <div className={`mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center ${showNavigation ? 'sm:justify-between' : 'sm:justify-center'}`}>
          <Link href="/" className="flex items-center gap-3 self-center no-underline" aria-label="The Black Bull home">
            <img
              src="/black-bull-emblem.png"
              alt=""
              width={60}
              height={60}
              className="h-14 w-14 rounded-xl object-contain sm:h-16 sm:w-16"
            />
            <span className="font-display text-xl font-black tracking-tight text-white sm:text-2xl">THE BLACK BULL</span>
          </Link>

          {showNavigation && (
            <nav aria-label="Main navigation" className="flex flex-wrap items-center justify-center gap-1 sm:justify-end sm:gap-2">
              {navigation.filter((item) => item.page !== currentPage).map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-lg px-3 py-2 text-[11px] font-bold text-[#aaa99f] transition hover:bg-[#20211c] hover:text-[#d6ff4f] sm:text-xs"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </header>

      {children}

      <footer className="mt-10 border-t border-[#2a2b25] px-5 py-8 text-center">
        <p className="font-display text-sm font-black text-white">THE BLACK BULL <span className="text-[#d6ff4f]">/</span> $ANSEM</p>
        <p className="mx-auto mt-3 max-w-3xl text-xs leading-relaxed text-[#8d8e82]">
          Built for community and entertainment only. Token prices and on-chain data may be delayed or incomplete.
          Crypto assets are volatile and may lose all value. NFA; always DYOR.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <a className="inline-flex items-center gap-2 rounded-lg border border-[#393a32] px-3 py-2 text-xs font-bold text-white transition hover:border-[#d6ff4f] hover:text-[#d6ff4f]" href="https://x.com/blknoiz06" target="_blank" rel="noopener noreferrer">
            <Twitter size={14} /> X / Ansem <ArrowUpRight size={12} />
          </a>
          <a className="inline-flex items-center gap-2 rounded-lg border border-[#393a32] px-3 py-2 text-xs font-bold text-white transition hover:border-[#d6ff4f] hover:text-[#d6ff4f]" href="https://t.me/blackbullsolana" target="_blank" rel="noopener noreferrer">
            <MessageCircle size={14} /> Telegram <ArrowUpRight size={12} />
          </a>
        </div>
        <p className="mt-4 font-mono text-[10px] tracking-wide text-[#696b61]">ARCADE SCORES ARE SAVED IN THIS BROWSER</p>
      </footer>
    </div>
  );
}
