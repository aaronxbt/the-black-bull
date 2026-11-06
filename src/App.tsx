"use client";

import { ArrowUpRight, MessageCircle, Twitter } from 'lucide-react';
import { useEffect, useState } from 'react';
import LandingPage from './components/LandingPage';
import MiniGame from './components/MiniGame';
import StatsSection from './components/StatsSection';
import WalletChecker from './components/WalletChecker';
import { ArcadeGameResult } from './types';

export default function App() {
  const [allTimeHigh, setAllTimeHigh] = useState(0);
  const [arcadeHistory, setArcadeHistory] = useState<ArcadeGameResult[]>([]);

  useEffect(() => {
    const savedHighScore = localStorage.getItem('theblackbull_highscore');
    if (savedHighScore) {
      const parsedScore = Number.parseInt(savedHighScore, 10);
      if (Number.isFinite(parsedScore) && parsedScore >= 0) setAllTimeHigh(parsedScore);
    }

    const savedHistory = localStorage.getItem('theblackbull_history');
    if (savedHistory) {
      try {
        const parsedHistory: unknown = JSON.parse(savedHistory);
        if (Array.isArray(parsedHistory)) setArcadeHistory(parsedHistory.slice(0, 100));
      } catch (error) {
        console.error('Failed to parse arcade history', error);
      }
    }
  }, []);

  const handleGameOver = (score: number, coins: number, level: number, playerName: string) => {
    const newRecord: ArcadeGameResult = {
      id: Math.random().toString(36).substring(2, 9),
      playerName: playerName || 'ANSEM BULL',
      score,
      coins,
      level,
      timestamp: Date.now(),
    };

    setArcadeHistory((previous) => {
      const updated = [newRecord, ...previous].slice(0, 100);
      localStorage.setItem('theblackbull_history', JSON.stringify(updated));
      return updated;
    });

    if (score > allTimeHigh) {
      setAllTimeHigh(score);
      localStorage.setItem('theblackbull_highscore', score.toString());
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#10110f] pb-12 font-sans text-[#f5f2e9]">
      <header className="sticky top-0 z-50 border-b border-[#2a2b25] bg-[#10110f]/90 px-5 py-4 backdrop-blur-xl md:px-10">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <a href="#landing-hero" className="flex items-center gap-3 no-underline" aria-label="The Black Bull home">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#d6ff4f] font-display text-sm font-black text-[#10110f]">
              BB
            </span>
            <span>
              <span className="block font-display text-sm font-black tracking-tight text-white">THE BLACK BULL</span>
              <span className="block font-mono text-[9px] font-bold tracking-[0.2em] text-[#d6ff4f]">$ANSEM COMMUNITY</span>
            </span>
          </a>

          <nav aria-label="Main navigation" className="hidden items-center gap-7 sm:flex">
            <a className="text-xs font-bold text-[#aaa99f] transition hover:text-[#d6ff4f]" href="#minigame-container">ARCADE</a>
            <a className="text-xs font-bold text-[#aaa99f] transition hover:text-[#d6ff4f]" href="#market-watch">TOKEN DATA</a>
            <a className="text-xs font-bold text-[#aaa99f] transition hover:text-[#d6ff4f]" href="#wallet-checker">BALANCE LOOKUP</a>
          </nav>

          <a
            href="#wallet-checker"
            className="inline-flex items-center gap-2 rounded-lg border border-[#393a32] px-3 py-2 text-xs font-bold text-white transition hover:border-[#d6ff4f] hover:text-[#d6ff4f] sm:hidden"
          >
            Balance lookup
          </a>
          <a
            href="https://x.com/blknoiz06"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-2 rounded-lg border border-[#393a32] px-3 py-2 text-xs font-bold text-white transition hover:border-[#d6ff4f] hover:text-[#d6ff4f] sm:inline-flex"
          >
            Community <ArrowUpRight size={14} />
          </a>
        </div>
      </header>

      <main>
        <LandingPage />

        <section className="mx-auto max-w-7xl px-4 py-8 md:px-10" aria-labelledby="arcade-title">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="mb-2 font-mono text-[10px] font-bold tracking-[0.2em] text-[#d6ff4f]">01 / TAKE A RUN</p>
              <h2 id="arcade-title" className="font-display text-2xl font-black text-white md:text-3xl">The Black Bull Arcade</h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#8d8e82]">
              Just a browser game. Scores and collectibles are local arcade play only—not tokens, rewards, or financial assets.
            </p>
          </div>
          <div className="overflow-hidden rounded-2xl border border-[#30312b] bg-[#171815]">
            <MiniGame onGameOver={handleGameOver} />
          </div>
        </section>

        <section id="market-watch" className="border-y border-[#252620] bg-[#141511]">
          <StatsSection arcadeHistory={arcadeHistory} allTimeHigh={allTimeHigh} />
        </section>

        <section id="wallet-checker" className="mx-auto max-w-7xl px-4 py-14 md:px-10">
          <div className="mb-6 max-w-2xl">
            <p className="mb-2 font-mono text-[10px] font-bold tracking-[0.2em] text-[#d6ff4f]">03 / PUBLIC CHAIN DATA</p>
            <h2 className="font-display text-2xl font-black text-white md:text-3xl">Look up a balance</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#aaa99f]">
              Enter a public Solana address for a read-only lookup. The address is sent to this site and a public RPC provider; never enter a seed phrase or private key.
            </p>
          </div>
          <div className="max-w-3xl">
            <WalletChecker />
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-14 md:px-10">
          <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[#34352d] bg-[#191a16] p-6 md:flex-row md:items-center md:p-8">
            <div>
              <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#d6ff4f]">FIND YOUR PEOPLE</p>
              <h2 className="mt-2 font-display text-xl font-black text-white">The community is the point.</h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#aaa99f]">
                Follow the conversation and make your own decisions. Community links lead to third-party services.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a className="inline-flex items-center gap-2 rounded-lg border border-[#393a32] px-4 py-3 text-xs font-bold text-white transition hover:border-[#d6ff4f] hover:text-[#d6ff4f]" href="https://x.com/blknoiz06" target="_blank" rel="noopener noreferrer">
                <Twitter size={16} /> X / Ansem <ArrowUpRight size={13} />
              </a>
              <a className="inline-flex items-center gap-2 rounded-lg border border-[#393a32] px-4 py-3 text-xs font-bold text-white transition hover:border-[#d6ff4f] hover:text-[#d6ff4f]" href="https://t.me/blackbullsolana" target="_blank" rel="noopener noreferrer">
                <MessageCircle size={16} /> Telegram <ArrowUpRight size={13} />
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#2a2b25] px-5 py-8 text-center">
        <p className="font-display text-sm font-black text-white">THE BLACK BULL <span className="text-[#d6ff4f]">/</span> $ANSEM</p>
        <p className="mx-auto mt-3 max-w-3xl text-xs leading-relaxed text-[#8d8e82]">
          Community and entertainment only. Token prices and on-chain data can be delayed or incomplete; crypto assets are volatile and may lose all value. Nothing here is financial advice. Verify token details independently before taking action.
        </p>
        <p className="mt-4 font-mono text-[10px] tracking-wide text-[#696b61]">ARCADE SCORES STAY IN THIS BROWSER · NO WALLET CONNECT · NO TRANSACTIONS</p>
      </footer>
    </div>
  );
}
