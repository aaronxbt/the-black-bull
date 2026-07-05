/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Search, Wallet, ShieldCheck, Star, AlertCircle, Copy, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { WalletCheckResult } from '../types';

export default function WalletChecker() {
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<WalletCheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address.trim()) {
      setError('Please enter a valid Solana address');
      return;
    }

    // Basic Solana address format check (32-44 chars base58-like)
    const cleanAddress = address.trim();
    if (cleanAddress.length < 32 || cleanAddress.length > 44) {
      setError('Invalid Solana address format. Must be between 32 and 44 characters.');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/check-balance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ address: cleanAddress }),
      });

      if (!response.ok) {
        throw new Error('Server returned an error querying wallet balance');
      }

      const data = await response.json();
      setResult(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to check balance. Please check your network and try again.');
    } finally {
      setLoading(false);
    }
  };

  const copyAddress = () => {
    if (result?.address) {
      navigator.clipboard.writeText(result.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const getTierDetails = (tier: string) => {
    switch (tier) {
      case 'Giga Bull':
        return {
          bg: 'bg-amber-500/10 border-amber-400 text-amber-400',
          desc: 'Elite HODLer. Absolute conviction. @blknoiz06 salutes you!',
          icon: '👑',
        };
      case 'Mega Bull':
        return {
          bg: 'bg-yellow-500/10 border-yellow-500 text-yellow-300',
          desc: 'Hype supporter. Accumulating the trenches.',
          icon: '🚀',
        };
      case 'Bull':
        return {
          bg: 'bg-orange-500/10 border-orange-600 text-orange-400',
          desc: 'Active community fighter. Diamond hooves!',
          icon: '🐃',
        };
      default:
        return {
          bg: 'bg-zinc-800/50 border-zinc-700 text-zinc-400',
          desc: 'Paper hands or new recruit. Grab some $ANSEM and start charging!',
          icon: '🍂',
        };
    }
  };

  const fillDemoAddress = () => {
    setAddress('AnsemGigaBu11xxxxxxxxxxxxxxxxxxxxxxxxxxxx');
  };

  return (
    <div className="w-full" id="wallet-checker">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-zinc-950/90 border border-zinc-800 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden h-full flex flex-col justify-between"
      >
        {/* Glow effect */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center gap-3 mb-4">
          <div className="bg-amber-500/10 p-2 rounded-xl border border-amber-500/20">
            <Wallet className="w-6 h-6 text-amber-500" />
          </div>
          <div>
            <h2 className="text-xl font-display font-extrabold text-white">
              Trench Wallet Checker
            </h2>
            <p className="text-xs text-zinc-400">
              Verify your $ANSEM balance & Bull Standing
            </p>
          </div>
        </div>

        <form onSubmit={handleCheck} className="space-y-4 relative z-10">
          <div>
            <label className="block text-[11px] font-mono text-zinc-500 uppercase tracking-widest font-bold mb-1.5">
              Enter Solana Wallet Address
            </label>
            <div className="relative">
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. 78x6...Yv8p"
                className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-600 outline-none font-mono transition-all pr-12"
              />
              <button
                type="submit"
                disabled={loading}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-amber-500 hover:bg-amber-400 text-black rounded-lg transition-colors"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono">
            <a
              href="https://solscan.io/token/9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump#holders"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] text-zinc-400 hover:text-blue-400 flex items-center gap-1 transition-colors"
            >
              <span>View Holders on Solscan ↗</span>
            </a>
            <span className="text-[10px] text-zinc-500">
              Contract Address is verified
            </span>
          </div>
        </form>

        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 p-3 bg-red-950/40 border border-red-900/50 text-red-400 rounded-xl text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </motion.div>
          )}

          {result && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mt-6 space-y-4 border-t border-zinc-800/60 pt-6"
            >
              {/* Address indicator */}
              <div className="flex items-center justify-between bg-zinc-900/60 rounded-xl p-3 border border-zinc-850">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-green-500" />
                  <span className="text-xs font-mono text-zinc-300 truncate max-w-[150px] md:max-w-[200px]">
                    {result.address}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`https://solscan.io/account/${result.address}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] font-mono text-blue-400 hover:text-blue-300 px-2 py-1 bg-blue-500/10 border border-blue-500/20 rounded hover:bg-blue-500/20 transition-all"
                    title="Verify Account Balance on Solscan"
                  >
                    Solscan ↗
                  </a>
                  <button
                    onClick={copyAddress}
                    className="text-zinc-500 hover:text-white p-1 transition-colors"
                    title="Copy address"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Balance & Badge */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-zinc-900/40 border border-zinc-850 p-5 rounded-xl text-center col-span-2">
                  <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest font-bold">
                    $ANSEM Balance
                  </p>
                  <p className="text-3xl font-display font-black text-amber-400 mt-1">
                    {result.formattedBalance}
                  </p>
                </div>

                {/* Tier Badge */}
                <div className={`border p-4 rounded-xl text-center flex flex-col items-center justify-center col-span-2 ${getTierDetails(result.tier).bg}`}>
                  <span className="text-2xl mb-1">{getTierDetails(result.tier).icon}</span>
                  <p className="text-[10px] font-mono uppercase tracking-widest font-bold">
                    {result.tier}
                  </p>
                  <p className="text-[10px] opacity-70 mt-1">
                    {result.balance > 0 ? 'Convinced Bull' : 'No Balance'}
                  </p>
                </div>
              </div>

              {/* RPC feedback / simulation note */}
              <div className="p-3 bg-zinc-900/30 rounded-xl border border-zinc-800/40 text-[11px] text-zinc-400 flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 font-mono text-[10px] text-amber-500/80 uppercase">
                  <Star className="w-3 h-3 text-amber-500 animate-spin" />
                  {result.heliusUsed 
                    ? 'Verified via Helius RPC' 
                    : result.onChainUsed 
                      ? 'Verified via Public Solana RPC' 
                      : 'Helius Sandbox active'}
                </div>
                <p>
                  {getTierDetails(result.tier).desc}
                </p>
                {!result.onChainUsed && (
                  <p className="text-[10px] text-zinc-500 italic border-t border-zinc-850 pt-1.5 mt-0.5">
                    Demo Mode: Querying mainnet with mock fallback. Configure a Helius API key to unlock full production querying.
                  </p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
