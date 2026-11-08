import { ShieldCheck } from 'lucide-react';
import WalletChecker from './WalletChecker';

export default function WalletLookupPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 md:px-10">
      <header className="mb-8 max-w-3xl">
        <p className="font-mono text-xs font-bold tracking-[0.2em] text-[#d6ff4f]">$ANSEM · READ-ONLY TOOL</p>
        <h1 className="mt-2 font-display text-3xl font-black text-white md:text-4xl">Balance lookup</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#aaa99f]">
          Check the $ANSEM balance for a public Solana address without connecting a wallet.
        </p>
      </header>

      <section className="max-w-3xl" aria-labelledby="wallet-lookup-title">
        <div className="mb-3 flex items-center gap-2 px-1">
          <ShieldCheck size={17} className="text-[#d6ff4f]" />
          <h2 id="wallet-lookup-title" className="font-display text-sm font-bold text-white">Public wallet balance</h2>
        </div>
        <WalletChecker />
        <p className="mt-3 px-1 text-xs leading-relaxed text-[#77796d]">
          Only enter a public address. Never enter a seed phrase or private key.
        </p>
      </section>
    </main>
  );
}
