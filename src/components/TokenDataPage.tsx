import { Activity } from 'lucide-react';
import LivePriceWidget from './LivePriceWidget';

export default function TokenDataPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 md:px-10">
      <header className="mb-8 max-w-3xl">
        <p className="font-mono text-xs font-bold tracking-[0.2em] text-[#d6ff4f]">$ANSEM · MARKET TOOLS</p>
        <h1 className="mt-2 font-display text-3xl font-black text-white md:text-4xl">Explore token data</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#aaa99f]">
          Follow the live $ANSEM market chart. Data is provided by a third party and may be delayed or incomplete.
        </p>
      </header>

      <section aria-label="Token chart">
        <div id="market-chart" className="min-w-0 rounded-2xl border border-[#30312b] bg-[#171815] p-3 sm:p-4">
          <div className="mb-3 flex items-center gap-2 px-1">
            <Activity size={17} className="text-[#d6ff4f]" />
            <h2 className="font-display text-sm font-bold text-white">Live $ANSEM chart</h2>
          </div>
          <LivePriceWidget />
          <p className="mt-3 px-1 font-mono text-[10px] leading-relaxed text-[#77796d]">
            Chart provided by Dexscreener. Market data may be delayed or incomplete.
          </p>
        </div>
      </section>
    </main>
  );
}
