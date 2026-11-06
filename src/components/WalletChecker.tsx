import { AlertCircle, Check, Copy, ExternalLink, Search, Shield, Wallet } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { WalletCheckResult } from '../types';

const TOKEN_ADDRESS = '9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump';
const SOLANA_ADDRESS_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export default function WalletChecker() {
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<WalletCheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCheck = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const publicAddress = address.trim();
    if (!SOLANA_ADDRESS_PATTERN.test(publicAddress)) {
      setError('Enter a valid Solana public address (32–44 Base58 characters).');
      setResult(null);
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/check-balance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: publicAddress }),
      });
      const data = await response.json() as WalletCheckResult & { error?: string };
      if (!response.ok) throw new Error(data.error || 'Balance lookup failed.');
      if (typeof data.balance !== 'number' || !Number.isFinite(data.balance)) {
        throw new Error('The RPC provider returned an invalid balance.');
      }
      setResult(data);
    } catch (requestError) {
      console.error('Balance lookup failed.', requestError);
      setError(requestError instanceof Error ? requestError.message : 'Balance lookup failed.');
    } finally {
      setLoading(false);
    }
  };

  const copyAddress = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (copyError) {
      console.error('Could not copy the public address.', copyError);
      setError('Could not copy the address. Select and copy it manually.');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="relative overflow-hidden rounded-2xl border border-[#34352d] bg-[#191a16] p-5 shadow-xl md:p-7"
    >
      <div className="relative z-10">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl border border-[#d6ff4f]/20 bg-[#d6ff4f]/10 p-2.5 text-[#d6ff4f]">
            <Wallet size={21} />
          </div>
          <div>
            <h3 className="font-display text-lg font-black text-white">ANSEM balance lookup</h3>
            <p className="mt-1 text-xs text-[#8d8e82]">Public address only · no wallet connection</p>
          </div>
        </div>

        <form onSubmit={handleCheck} className="space-y-3">
          <label htmlFor="solana-address" className="block font-mono text-[10px] font-bold uppercase tracking-widest text-[#aaa99f]">
            Solana public address
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="solana-address"
              type="text"
              value={address}
              onChange={(event) => {
                setAddress(event.target.value);
                setError(null);
                setResult(null);
              }}
              placeholder="Paste a public address"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-describedby="balance-privacy-note"
              className="min-w-0 flex-1 rounded-lg border border-[#393a32] bg-[#10110f] px-4 py-3 font-mono text-sm text-white outline-none transition placeholder:text-[#64665d] focus:border-[#d6ff4f]"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#d6ff4f] px-5 py-3 text-sm font-black text-[#10110f] transition hover:bg-[#e2ff86] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Search size={16} />
              {loading ? 'Checking…' : 'Check balance'}
            </button>
          </div>
          <p id="balance-privacy-note" className="text-xs leading-relaxed text-[#8d8e82]">
            This public address is sent to this site and a Solana RPC provider to read token data. Never enter a seed phrase or private key.
          </p>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#30312b] pt-4 text-xs">
          <a
            href={`https://solscan.io/token/${TOKEN_ADDRESS}#holders`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[#d6ff4f] transition hover:text-white"
          >
            View token holders <ExternalLink size={13} />
          </a>
          <span className="font-mono text-[10px] text-[#77796d]">READ-ONLY · NO SIGNATURES</span>
        </div>

        {error && (
          <div role="alert" className="mt-4 flex items-start gap-2 rounded-lg border border-red-900/60 bg-red-950/30 p-3 text-sm text-red-300">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="mt-5 space-y-4 rounded-xl border border-[#34352d] bg-[#10110f] p-4" aria-live="polite">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-widest text-[#8d8e82]">$ANSEM balance</p>
                <p className="mt-1 break-all font-display text-2xl font-black text-[#d6ff4f]">{result.formattedBalance}</p>
              </div>
              <Shield size={20} className="shrink-0 text-[#d6ff4f]" aria-label="Read-only lookup" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#30312b] pt-3">
              <a
                href={`https://solscan.io/account/${result.address}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-[#aaa99f] hover:text-white"
              >
                Verify on Solscan <ExternalLink size={13} />
              </a>
              <button
                type="button"
                onClick={copyAddress}
                className="inline-flex items-center gap-1.5 text-xs text-[#aaa99f] hover:text-white"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'Copied' : 'Copy address'}
              </button>
            </div>
            <p className="font-mono text-[10px] text-[#77796d]">Read from {result.provider}; results may be delayed.</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
