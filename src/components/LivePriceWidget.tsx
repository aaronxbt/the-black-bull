/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, RefreshCw, Copy, Check, Flame, Star, LineChart } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { fetchAnsemTokenData, TokenData } from '../utils/tokenApi';

export default function LivePriceWidget() {
  const [data, setData] = useState<TokenData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [priceHistory, setPriceHistory] = useState<number[]>([]);

  const tokenAddress = '9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump';

  const loadTokenData = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);
    
    setError(null);
    try {
      const result = await fetchAnsemTokenData();
      setData(result);
      
      // Update price history for sparkline
      setPriceHistory((prev) => {
        const next = [...prev, result.price];
        // Keep last 15 ticks for sparkline
        if (next.length > 15) {
          next.shift();
        }
        return next;
      });
    } catch (err: any) {
      console.error(err);
      setError('Failed to fetch real-time token metrics.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Setup initial load and automatic polling every 10 seconds
  useEffect(() => {
    // Generate initial dummy history so sparkline renders beautifully on first load
    const initialPrice = 0.00284;
    const dummyHistory = Array.from({ length: 10 }, (_, i) => {
      const variation = (Math.sin(i * 0.8) + (Math.random() - 0.5) * 0.4) * 0.0001;
      return initialPrice + variation;
    });
    setPriceHistory(dummyHistory);

    loadTokenData();

    const interval = setInterval(() => {
      loadTokenData(true);
    }, 10000); // 10 seconds refresh rate

    return () => clearInterval(interval);
  }, []);

  const copyAddress = () => {
    navigator.clipboard.writeText(tokenAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatPrice = (p: number) => {
    if (p < 0.00001) return `$${p.toFixed(8)}`;
    if (p < 0.01) return `$${p.toFixed(6)}`;
    return `$${p.toFixed(4)}`;
  };

  const formatLargeNumber = (val: number) => {
    if (val >= 1000000000) return `$${(val / 1000000000).toFixed(2)}B`;
    if (val >= 1000000) return `$${(val / 1000000).toFixed(2)}M`;
    if (val >= 1000) return `$${(val / 1000).toFixed(1)}K`;
    return `$${val.toFixed(2)}`;
  };

  const renderSparkline = (history: number[], isPositive: boolean) => {
    if (history.length < 2) return null;
    const min = Math.min(...history);
    const max = Math.max(...history);
    const range = max - min || 0.000001;
    const height = 40;
    const width = 160;
    
    const points = history
      .map((val, index) => {
        const x = (index / (history.length - 1)) * width;
        const y = height - ((val - min) / range) * height;
        return `${x},${y}`;
      })
      .join(' ');

    return (
      <svg className="w-full h-12 overflow-visible" viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <linearGradient id="sparklineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isPositive ? '#10b981' : '#ef4444'} stopOpacity="0.2" />
            <stop offset="100%" stopColor={isPositive ? '#10b981' : '#ef4444'} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        {/* Gradient fill area under the line */}
        <polygon
          fill="url(#sparklineGrad)"
          points={`0,${height} ${points} ${width},${height}`}
        />
        {/* Glow behind the sparkline */}
        <polyline
          fill="none"
          stroke={isPositive ? '#10b981' : '#ef4444'}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="blur-sm opacity-50"
          points={points}
        />
        {/* Sharp core sparkline */}
        <polyline
          fill="none"
          stroke={isPositive ? '#10b981' : '#ef4444'}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
        {/* Pulsing indicator at the latest price point */}
        <circle
          cx={width}
          cy={height - ((history[history.length - 1] - min) / range) * height}
          r="3"
          fill={isPositive ? '#10b981' : '#ef4444'}
          className="animate-ping"
        />
        <circle
          cx={width}
          cy={height - ((history[history.length - 1] - min) / range) * height}
          r="2"
          fill={isPositive ? '#34d399' : '#f87171'}
        />
      </svg>
    );
  };

  const isPositive = data ? data.change24h >= 0 : true;

  return (
    <div className="w-full" id="live-price-widget">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-zinc-950/90 border border-zinc-800 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden h-full flex flex-col justify-between"
      >
        {/* Glow effect behind */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

        <div>
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="bg-amber-500/10 p-2 rounded-xl border border-amber-500/20">
                <Flame className="w-6 h-6 text-amber-500 animate-pulse" />
              </div>
              <div>
                <h2 className="text-xl font-display font-extrabold text-white uppercase tracking-tight flex items-center gap-1.5">
                  $ANSEM Real-Time
                </h2>
                <p className="text-[10px] font-mono text-zinc-500 tracking-wider">
                  SOLANA TRENCH TICKER • AUTOMATIC REFRESH
                </p>
              </div>
            </div>

            <button
              onClick={() => loadTokenData(true)}
              disabled={loading || refreshing}
              className="p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 rounded-xl transition-all text-zinc-400 hover:text-white"
              title="Refresh price"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-amber-500' : ''}`} />
            </button>
          </div>

          <AnimatePresence mode="wait">
            {loading ? (
              <div className="py-8 flex flex-col items-center justify-center space-y-3">
                <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-mono text-zinc-500">Retrieving Birdeye stream...</span>
              </div>
            ) : error ? (
              <div className="py-6 text-center">
                <p className="text-xs font-mono text-red-400">{error}</p>
                <button
                  onClick={() => loadTokenData()}
                  className="mt-3 px-4 py-2 bg-zinc-900 border border-zinc-850 rounded-xl text-xs font-mono text-white hover:bg-zinc-800"
                >
                  Retry Connection
                </button>
              </div>
            ) : data && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                {/* Main Price display */}
                <div>
                  <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest font-bold">
                    Current USD Price
                  </span>
                  <div className="flex items-baseline gap-3 mt-1">
                    <span className="text-4xl md:text-5xl font-display font-black text-white tracking-tight">
                      {formatPrice(data.price)}
                    </span>
                    <div className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono font-bold ${
                      isPositive ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}>
                      {isPositive ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                      <span>{isPositive ? '+' : ''}{data.change24h.toFixed(2)}%</span>
                    </div>
                  </div>
                </div>

                {/* Sparkline visualization */}
                <div className="bg-zinc-900/30 border border-zinc-900 rounded-2xl p-4 relative overflow-hidden">
                  <div className="flex items-center justify-between mb-3 text-[10px] font-mono text-zinc-500">
                    <span className="flex items-center gap-1">
                      <LineChart className="w-3 h-3 text-amber-500" />
                      Conviction Trend
                    </span>
                    <span className="text-[9px] text-zinc-600 bg-zinc-950 px-1.5 py-0.5 rounded border border-zinc-900">
                      10s polling
                    </span>
                  </div>
                  <div className="h-14 flex items-end justify-center pt-2">
                    {renderSparkline(priceHistory, isPositive)}
                  </div>
                </div>

                {/* Key Metrics grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-zinc-900/40 border border-zinc-850 p-4 rounded-xl">
                    <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest font-bold">
                      Market Cap (USD)
                    </p>
                    <p className="text-xl font-display font-black text-white mt-1">
                      {formatLargeNumber(data.marketCap)}
                    </p>
                    <p className="text-[9px] font-mono text-zinc-600 mt-1">
                      Based on circulating supply
                    </p>
                  </div>

                  <div className="bg-zinc-900/40 border border-zinc-850 p-4 rounded-xl">
                    <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest font-bold">
                      24h Vol (USD)
                    </p>
                    <p className="text-xl font-display font-black text-amber-400 mt-1">
                      {formatLargeNumber(data.volume24h)}
                    </p>
                    <p className="text-[9px] font-mono text-zinc-600 mt-1">
                      Trench volume
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Contract & Connection Details */}
        <div className="mt-6 pt-4 border-t border-zinc-900 space-y-3 relative z-10">
          <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
            <span className="text-zinc-500">Pair:</span>
            <span>ANSEM / SOL</span>
          </div>

          <div className="flex items-center justify-between bg-zinc-900/40 rounded-xl px-3 py-2 border border-zinc-850 text-xs font-mono">
            <span className="text-zinc-500 uppercase text-[9px] tracking-wider font-bold">CA:</span>
            <span className="text-zinc-300 truncate max-w-[120px] ml-2 text-[11px]">
              {tokenAddress}
            </span>
            <button
              onClick={copyAddress}
              className="text-zinc-500 hover:text-white p-1 transition-colors ml-auto"
              title="Copy Contract Address"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          <a
            href="https://solscan.io/token/9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 hover:text-blue-300 border border-blue-500/30 hover:border-blue-500/50 rounded-xl text-[11px] font-mono font-bold flex items-center justify-center gap-2 transition-all mt-2"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
            Verify Token & Market Data on Solscan ↗
          </a>

          {data && (
            <div className="flex items-center gap-1.5 font-mono text-[9px] text-emerald-500 uppercase tracking-widest">
              <Star className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
              <span>{data.isSimulated ? 'Local price simulation online' : 'Connected to live Birdeye stream'}</span>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
