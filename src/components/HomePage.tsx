"use client";

import Link from 'next/link';
import { ArrowUpRight, ChartNoAxesCombined, CirclePlay, Wallet } from 'lucide-react';
import LandingPage from './LandingPage';

const destinations = [
  {
    href: '/arcade',
    title: 'Play the arcade',
    description: 'Take on the crypto-themed hazards, collect coins, and track your personal best.',
    icon: CirclePlay,
    action: 'Enter arcade',
  },
  {
    href: '/token-data',
    title: 'Explore token data',
    description: 'Follow the live $ANSEM market chart and view current token data.',
    icon: ChartNoAxesCombined,
    action: 'View token data',
  },
  {
    href: '/balance-lookup',
    title: 'Balance lookup',
    description: 'Look up a public Solana address with a read-only balance checker.',
    icon: Wallet,
    action: 'Check a balance',
  },
];

export default function HomePage() {
  return (
    <main>
      <LandingPage />
      <section className="mx-auto max-w-7xl px-4 pb-16 md:px-10" aria-labelledby="explore-title">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold tracking-[0.2em] text-[#d6ff4f]">EXPLORE</p>
            <h3 id="explore-title" className="max-w-md text-sm leading-relaxed text-[#8d8e82]">
              The arcade, token chart, and public wallet balance lookup.
            </h3>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {destinations.map(({ href, title, description, icon: Icon, action }) => (
            <Link
              key={title}
              href={href}
              className="group rounded-2xl border border-[#30312b] bg-[#171815] p-5 transition hover:-translate-y-1 hover:border-[#d6ff4f]/50 hover:bg-[#1b1d18]"
            >
              <span className="inline-flex rounded-xl border border-[#d6ff4f]/20 bg-[#d6ff4f]/10 p-3 text-[#d6ff4f]">
                <Icon size={20} />
              </span>
              <h3 className="mt-5 font-display text-lg font-black text-white">{title}</h3>
              <p className="mt-2 min-h-12 text-sm leading-relaxed text-[#aaa99f]">{description}</p>
              <span className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-[#d6ff4f]">
                {action} <ArrowUpRight size={14} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
