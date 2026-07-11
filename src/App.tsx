/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import LandingPage from './components/LandingPage';
import MiniGame from './components/MiniGame';
import WalletChecker from './components/WalletChecker';
import StatsSection from './components/StatsSection';
import { Flame, Star, Compass, ShieldCheck, Twitter, MessageCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { ArcadeGameResult } from './types';

export default function App() {
  const [allTimeHigh, setAllTimeHigh] = useState<number>(0);
  const [arcadeHistory, setArcadeHistory] = useState<ArcadeGameResult[]>([]);

  // Load High Score and History on mount
  useEffect(() => {
    const savedHighScore = localStorage.getItem('theblackbull_highscore');
    if (savedHighScore) {
      setAllTimeHigh(parseInt(savedHighScore, 10));
    }

    const savedHistory = localStorage.getItem('theblackbull_history');
    if (savedHistory) {
      try {
        setArcadeHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error('Failed to parse history data', e);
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

    setArcadeHistory((prev) => {
      const updated = [newRecord, ...prev].slice(0, 100); // keep up to 100 entries
      localStorage.setItem('theblackbull_history', JSON.stringify(updated));
      return updated;
    });

    if (score > allTimeHigh) {
      setAllTimeHigh(score);
      localStorage.setItem('theblackbull_highscore', score.toString());
    }
  };

  return (
    <div className="min-h-screen bg-black text-zinc-100 font-sans selection:bg-amber-500 selection:text-black overflow-x-hidden pb-16">
      {/* Visual background atmospheric lights */}
      <div className="fixed top-0 left-0 right-0 h-[400px] bg-gradient-to-b from-amber-500/5 to-transparent pointer-events-none z-0" />

      {/* Navigation Header */}
      <header className="sticky top-0 z-50 bg-black/80 backdrop-blur-md border-b border-zinc-900 px-4 md:px-8 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-yellow-600 flex items-center justify-center font-display font-extrabold text-black text-sm select-none shadow-[0_0_15px_rgba(245,158,11,0.2)]">
              🐃
            </div>
            <div>
              <span className="font-display font-black text-white text-base tracking-tight block leading-none">
                THE BLACK BULL
              </span>
              <span className="text-[10px] font-mono text-amber-500 font-bold uppercase tracking-widest block mt-0.5">
                $ANSEM HUB
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="#minigame-container"
              className="text-xs font-mono font-bold text-zinc-400 hover:text-white transition-colors"
            >
              ARCADE
            </a>
            <a
              href="#stats-section"
              className="text-xs font-mono font-bold text-zinc-400 hover:text-white transition-colors"
            >
              STATS
            </a>
            <a
              href="#wallet-checker"
              className="text-xs font-mono font-bold text-zinc-400 hover:text-white transition-colors"
            >
              CHECKER
            </a>
          </div>
        </div>
      </header>

      {/* Page Content layout */}
      <main className="relative z-10">
        {/* Landing/Hero Section */}
        <LandingPage />

        {/* Arcade mini-game section */}
        <div className="py-8 bg-zinc-950/40 border-y border-zinc-900/60 my-8">
          <MiniGame onGameOver={handleGameOver} />
        </div>

        {/* Live Market, personal history & Community Stats */}
        <div className="py-8">
          <StatsSection arcadeHistory={arcadeHistory} allTimeHigh={allTimeHigh} />
        </div>

        {/* Wallet Checker Section */}
        <div className="py-8 border-t border-zinc-900/60 max-w-2xl mx-auto px-4">
          <WalletChecker />
        </div>

        {/* Community Social Join Section (moved down, separated from main components) */}
        <div className="max-w-4xl mx-auto px-4 py-12">
          <div className="bg-zinc-950/40 border border-zinc-900 rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
            <div>
              <h3 className="text-lg font-display font-extrabold text-white uppercase tracking-tight flex items-center gap-2">
                <Flame className="w-5 h-5 text-amber-500 animate-pulse" />
                Join the Charge
              </h3>
              <p className="text-xs text-zinc-400 mt-1 max-w-md">
                Follow and join the True $ANSEM Believers Community Stay locked in with real-time updates and the dedicated $ANSEM community.
              </p>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <a
                href="https://x.com/blknoiz06"
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 md:flex-none text-center p-3 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-amber-500 rounded-xl border border-zinc-800 transition-colors flex items-center justify-center gap-2 text-xs font-mono font-bold"
              >
                <Twitter className="w-4 h-4" />
                Ansem
              </a>
              <a
                href="https://t.me/blackbullsolana"
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 md:flex-none text-center p-3 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-amber-500 rounded-xl border border-zinc-800 transition-colors flex items-center justify-center gap-2 text-xs font-mono font-bold"
              >
                <MessageCircle className="w-4 h-4" />
                Telegram
              </a>
              <a
                href="https://x.com/i/chat/group_join/g2075623813824577888/0TYA18hRZR"
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 md:flex-none text-center p-3 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-amber-500 rounded-xl border border-zinc-800 transition-colors flex items-center justify-center gap-2 text-xs font-mono font-bold"
              >
                <Twitter className="w-4 h-4" />
                X Group Chat
              </a>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-900 pt-8 px-4 text-center">
        <div className="max-w-4xl mx-auto space-y-4">
          <div className="flex items-center justify-center gap-1">
            <Star className="w-4 h-4 text-amber-500" />
            <span className="font-display font-bold text-white text-sm">THE BLACK BULL</span>
          </div>
          <p className="text-xs text-zinc-500 leading-relaxed max-w-md mx-auto">
            This is a pure community hub built with conviction. No coward runs. Trade with vigilance. All graphic assets generated on-chain.
          </p>
          <div className="text-[10px] font-mono text-zinc-600 border-t border-zinc-950 pt-4">
            Built for the Black Bull community by{' '}
            <a 
              href="https://x.com/xbt_warrior" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-amber-500 hover:underline"
            >
              xbt_warrior
            </a>{' '}
            $Ansem believer • 2026
          </div>
        </div>
      </footer>
    </div>
  );
}
