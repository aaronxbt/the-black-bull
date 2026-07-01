/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ArrowRight, Flame } from 'lucide-react';
import { motion } from 'motion/react';

export default function LandingPage() {
  return (
    <div className="w-full max-w-6xl mx-auto px-4 pt-12 pb-4 relative z-10" id="landing-hero">
      {/* Dynamic Glow background effects */}
      <div className="absolute top-0 left-1/4 -translate-x-1/2 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 right-1/4 translate-x-1/2 w-96 h-96 bg-amber-500/3 rounded-full blur-3xl pointer-events-none" />

      {/* Main Hero Container */}
      <div className="text-center space-y-6 max-w-3xl mx-auto mb-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-500 rounded-full text-xs font-mono font-bold uppercase tracking-wider select-none"
        >
          <Flame className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
          The Legend of $ANSEM
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-4xl sm:text-6xl md:text-7xl font-display font-black tracking-tight text-white leading-none uppercase"
        >
          The Black <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500">Bull</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-sm sm:text-base md:text-lg text-zinc-400 max-w-xl mx-auto leading-relaxed"
        >
          No cowards, no retreat. The ultimate crypto warrior arcade and community hub, charging through FUD, saving the trenches, and building pure conviction with @blknoiz06.
        </motion.p>

        {/* Action button triggers a scroll to game or checker */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex flex-wrap items-center justify-center gap-3 pt-3"
        >
          <a
            href="#minigame-container"
            className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-black font-extrabold rounded-xl text-sm flex items-center gap-2 transition-all shadow-[0_4px_20px_rgba(245,158,11,0.2)]"
          >
            Enter Arcade
            <ArrowRight className="w-4 h-4" />
          </a>
          <a
            href="#wallet-checker"
            className="px-6 py-3 bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-800 font-bold rounded-xl text-sm transition-all"
          >
            Check $ANSEM Balance
          </a>
        </motion.div>
      </div>
    </div>
  );
}
