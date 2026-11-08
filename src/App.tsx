"use client";

import { useEffect, useState } from 'react';
import MiniGame from './components/MiniGame';
import ArcadeHistorySection from './components/ArcadeHistorySection';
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
    <main>
      <section className="mx-auto max-w-7xl px-4 py-10 md:px-10" aria-labelledby="arcade-title">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold tracking-[0.2em] text-[#d6ff4f]">THE BLACK BULL ARCADE</p>
            <h1 id="arcade-title" className="mt-2 font-display text-3xl font-black text-white md:text-4xl">Play the arcade</h1>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#8d8e82]">
            A community game for fun. Scores and collectibles are in-game only and have no on-chain value.
          </p>
        </div>
        <div className="overflow-hidden rounded-2xl border border-[#30312b] bg-[#171815]">
          <MiniGame onGameOver={handleGameOver} />
        </div>
      </section>
      <section className="border-y border-[#252620] bg-[#141511]">
        <ArcadeHistorySection arcadeHistory={arcadeHistory} allTimeHigh={allTimeHigh} />
      </section>
    </main>
  );
}
