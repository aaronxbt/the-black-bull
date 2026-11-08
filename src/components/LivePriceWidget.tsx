import React from 'react';

export default function LivePriceWidget() {
  return (
    <>
      <style>{`
        #dexscreener-embed {
          position: relative;
          width: 100%;
          padding-bottom: 125%;
        }
        @media (min-width: 1400px) {
          #dexscreener-embed {
            padding-bottom: 68%;
          }
        }
        @media (min-width: 768px) and (max-width: 1399px) {
          #dexscreener-embed {
            padding-bottom: 75%;
          }
        }
        #dexscreener-embed iframe {
          position: absolute;
          width: 100%;
          height: 100%;
          top: 0;
          left: 0;
          border: 0;
        }
      `}</style>
      <div id="dexscreener-embed" className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
        <iframe
          title="$ANSEM live market data"
          src="https://dexscreener.com/solana/FnzKY6x7entQ1eR3D225dQyT7ybfka4PskBMQhb8L3CC?embed=1&loadChartSettings=0&trades=0&info=0&chartLeftToolbar=0&chartDefaultOnMobile=1&chartTheme=dark&theme=dark&chartStyle=0&chartType=usd&interval=15"
          allowFullScreen
        />
      </div>
    </>
  );
}
