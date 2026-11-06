/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  Flame,
  Trophy, 
  History, 
  Share2, 
  Download, 
  Calendar, 
  CheckCircle2,
  Sword
} from 'lucide-react';
import { motion } from 'motion/react';
import { ArcadeGameResult } from '../types';
import LivePriceWidget from './LivePriceWidget';

interface StatsSectionProps {
  arcadeHistory: ArcadeGameResult[];
  allTimeHigh: number;
}

export default function StatsSection({ arcadeHistory, allTimeHigh }: StatsSectionProps) {
  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  // Scorecard generator for sharing or exporting
  const generateScorecardImage = (result: ArcadeGameResult, shouldDownload = true) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background Gradient (Premium Hype Cyberpunk)
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 630);
    bgGrad.addColorStop(0, '#09090b');
    bgGrad.addColorStop(1, '#020205');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1200, 630);

    // Grid lines for game feel
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 1200; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 630);
      ctx.stroke();
    }
    for (let y = 0; y < 630; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1200, y);
      ctx.stroke();
    }

    // Border
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 12;
    ctx.strokeRect(15, 15, 1170, 600);

    // Inner glowing lines
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.strokeRect(25, 25, 1150, 580);

    // --- Header Branding ---
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 24px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SAVING THE TRENCHES', 60, 80);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 64px "Space Grotesk", sans-serif';
    ctx.fillText('ANSEM & THE BULL', 60, 140);

    // Support text
    ctx.fillStyle = '#a1a1aa';
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillText('COMMUNITY SCORECARD | BLACK BULL ARCADE', 60, 185);

    // --- Stats Rows ---
    // Player Name
    ctx.fillStyle = '#71717a';
    ctx.font = 'bold 18px "JetBrains Mono", monospace';
    ctx.fillText('CHALLENGER:', 60, 260);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px "Space Grotesk", sans-serif';
    ctx.fillText(result.playerName.toUpperCase(), 60, 305);

    // Score Card
    ctx.fillStyle = '#71717a';
    ctx.font = 'bold 18px "JetBrains Mono", monospace';
    ctx.fillText('FINAL SCORE:', 60, 370);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 80px "Space Grotesk", sans-serif';
    ctx.fillText(result.score.toString(), 60, 450);

    // Coins and Level
    ctx.fillStyle = '#71717a';
    ctx.font = 'bold 18px "JetBrains Mono", monospace';
    ctx.fillText('ARCADE COINS:', 60, 500);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px "Space Grotesk", sans-serif';
    ctx.fillText(`${result.coins} COINS`, 60, 540);

    // Max Level
    ctx.fillStyle = '#71717a';
    ctx.font = 'bold 18px "JetBrains Mono", monospace';
    ctx.fillText('LEVEL COMPLETED:', 400, 500);
    let levelText = 'LEVEL 1 (NORMAL)';
    if (result.level === 2) levelText = 'LEVEL 2 (HYPE MODE)';
    if (result.level === 3) levelText = 'LEVEL 3 (GOD BULL MODE)';
    ctx.fillStyle = result.level === 3 ? '#fbbf24' : '#e4e4e7';
    ctx.font = 'bold 28px "Space Grotesk", sans-serif';
    ctx.fillText(levelText, 400, 540);

    // --- Draw mascot emblem on the right ---
    ctx.save();
    ctx.translate(920, 315);
    
    // Large golden backing circle
    const glow = ctx.createRadialGradient(0, 0, 50, 0, 0, 200);
    glow.addColorStop(0, 'rgba(245,158,11,0.18)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 250, 0, Math.PI * 2);
    ctx.fill();

    // Golden ring
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 160, 0, Math.PI * 2);
    ctx.stroke();

    // Mascot Bull Face
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(0, 0, 90, 0, Math.PI * 2);
    ctx.fill();

    // Snout
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.ellipse(0, 35, 55, 30, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gold Horns
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.moveTo(-60, -60);
    ctx.quadraticCurveTo(-150, -120, -120, -180);
    ctx.quadraticCurveTo(-80, -120, -30, -70);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(60, -60);
    ctx.quadraticCurveTo(150, -120, 120, -180);
    ctx.quadraticCurveTo(80, -120, 30, -70);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crown
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(-45, -85);
    ctx.lineTo(-65, -125);
    ctx.lineTo(-25, -105);
    ctx.lineTo(0, -140);
    ctx.lineTo(25, -105);
    ctx.lineTo(65, -125);
    ctx.lineTo(45, -85);
    ctx.closePath();
    ctx.fill();

    // Angry eyes
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(-50, -35);
    ctx.lineTo(-15, -20);
    ctx.lineTo(-35, -5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(50, -35);
    ctx.lineTo(15, -20);
    ctx.lineTo(35, -5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    if (shouldDownload) {
      const link = document.createElement('a');
      link.download = `theblackbull_${result.playerName}_${result.score}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    }

    return canvas.toDataURL('image/png');
  };

  const handleTwitterShare = (result: ArcadeGameResult) => {
    const text = `I played The Black Bull Arcade! Score: ${result.score.toLocaleString()} points | Level: ${result.level}\n\nArcade scores and coins are for fun only—not tokens or rewards.`;
    const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(shareUrl, '_blank');
  };

  return (
    <div className="w-full max-w-6xl mx-auto py-8 px-4" id="stats-section">
      <div className="text-center mb-8">
        <motion.h3 
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          className="text-xs uppercase tracking-widest text-amber-500 font-mono font-bold mb-2 flex items-center justify-center gap-1.5"
        >
          02 / PUBLIC MARKET DATA + LOCAL ARCADE RECORDS
        </motion.h3>
        <h2 className="text-3xl md:text-4xl font-display font-black text-white tracking-tight uppercase">
          Market watch & your runs
        </h2>
        <p className="text-sm text-zinc-400 mt-2 max-w-md mx-auto leading-relaxed">
          Market information is third-party and may be delayed. Arcade records are stored only in this browser.
        </p>
      </div>

      {/* Arcade Personal History & Achievement Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
        {/* Personal Records summary */}
        <div className="lg:col-span-1 bg-zinc-950/80 border border-zinc-900 rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
            <Trophy className="w-32 h-32 text-amber-500" />
          </div>

          <div className="space-y-6">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-amber-500/10 rounded-xl border border-amber-500/20 text-amber-500">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-display font-bold text-white uppercase">Personal Highscore</h3>
                <p className="text-[10px] font-mono text-zinc-500">SAVED LOCALLY IN THE ARCADE CABINET</p>
              </div>
            </div>

            <div className="pt-2">
              <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block">ATH Score</span>
              <span className="text-5xl font-display font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500">
                {allTimeHigh.toLocaleString()}
              </span>
            </div>

            <div className="border-t border-zinc-900 pt-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-zinc-500">Arcade status:</span>
                <span className={allTimeHigh > 0 ? 'text-amber-500 font-bold' : 'text-zinc-600'}>
                  {allTimeHigh >= 16000 ? '⚡ GOD BULL RANK' : allTimeHigh >= 8000 ? '🔥 HYPE BULL RANK' : allTimeHigh > 0 ? '🐃 TRENCH RECRUIT' : 'NO RECORD'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-zinc-500">Attempts registered:</span>
                <span className="text-white font-bold">{arcadeHistory.length}</span>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-zinc-900">
            {allTimeHigh > 0 ? (
              <button
                onClick={() => {
                  const bestRun = arcadeHistory.find(h => h.score === allTimeHigh) || arcadeHistory[0];
                  if (bestRun) {
                    generateScorecardImage(bestRun);
                  }
                }}
                className="w-full py-3 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-black text-xs font-mono font-black rounded-xl uppercase tracking-wider transition-all shadow-[0_4px_15px_rgba(245,158,11,0.15)] flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Export ATH Card
              </button>
            ) : (
              <a
                href="#minigame-container"
                className="w-full py-3 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 text-xs font-mono font-bold rounded-xl uppercase tracking-wider transition-all flex items-center justify-center gap-1.5"
              >
                <Sword className="w-3.5 h-3.5 text-amber-500" />
                Charge to Set Score
              </a>
            )}
          </div>
        </div>

        {/* Live Ticker Side Widget */}
        <div className="lg:col-span-1">
          <LivePriceWidget />
        </div>

        {/* History / Attempts list */}
        <div className="lg:col-span-1 bg-zinc-950/80 border border-zinc-900 rounded-3xl p-6 flex flex-col justify-between shadow-xl">
          <div>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-zinc-900">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-zinc-900 rounded-xl border border-zinc-800 text-zinc-400">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-display font-bold text-white uppercase">Arcade History</h3>
                  <p className="text-[10px] font-mono text-zinc-500">YOUR REAL-TIME PERSONAL ATTEMPTS</p>
                </div>
              </div>

              <span className="text-[10px] font-mono bg-zinc-900 text-zinc-400 border border-zinc-800 px-2 py-1 rounded-md uppercase">
                Last {arcadeHistory.length} Runs
              </span>
            </div>

            {/* List container */}
            <div className="max-h-60 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
              {arcadeHistory.length === 0 ? (
                <div className="py-12 text-center text-zinc-600 space-y-2">
                  <Flame className="w-8 h-8 mx-auto opacity-20 text-zinc-500" />
                  <p className="text-xs font-mono">No arcade runs recorded yet.</p>
                  <p className="text-[10px] text-zinc-500 max-w-xs mx-auto">
                    Jump into the Black Bull Arcade above and collect virtual arcade coins.
                  </p>
                </div>
              ) : (
                arcadeHistory.map((run, index) => (
                  <motion.div
                    key={run.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: Math.min(0.3, index * 0.05) }}
                    className="flex flex-wrap items-center justify-between gap-3 p-3 bg-zinc-900/40 border border-zinc-900/80 rounded-xl hover:border-zinc-800 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center font-mono font-bold text-xs text-amber-500">
                        #{arcadeHistory.length - index}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-white">
                            {run.playerName}
                          </span>
                          <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded-sm ${
                            run.level === 3 ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-zinc-800 text-zinc-400'
                          }`}>
                            Lvl {run.level}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 font-mono mt-0.5">
                          <Calendar className="w-3 h-3 text-zinc-600" />
                          <span>{formatDate(run.timestamp)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <span className="text-[9px] font-mono text-zinc-500 uppercase block leading-none">Coins: {run.coins}</span>
                        <span className="text-base font-mono font-extrabold text-white">
                          {run.score.toLocaleString()}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => generateScorecardImage(run)}
                          className="p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 rounded-lg text-zinc-400 hover:text-white transition-all"
                          title="Download PNG Card"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleTwitterShare(run)}
                          className="p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-amber-500/50 rounded-lg text-zinc-400 hover:text-amber-500 transition-all"
                          title="Share on X (Twitter)"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-zinc-900 flex items-center justify-between text-[11px] font-mono text-zinc-500">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
              Local Cabinet Synchronized
            </span>
            <span>Click share to post your score card</span>
          </div>
        </div>
      </div>

      <p className="mt-8 text-center font-mono text-[10px] leading-relaxed text-zinc-500">
        Token information is for reference only. Verify market details with independent sources before making financial decisions.
      </p>
    </div>
  );
}
