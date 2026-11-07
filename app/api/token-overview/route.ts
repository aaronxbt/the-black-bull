import { NextResponse } from 'next/server';

const TOKEN_MINT = '9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump';
const CACHE_TTL = 20_000;

interface TokenOverview {
  price: number;
  change24h: number | null;
  marketCap: number | null;
  volume24h: number | null;
  source: string;
  pairAddress: string | null;
}

let tokenCache: { data: TokenOverview; timestamp: number } | null = null;

function readNumber(value: unknown): number | null {
  const parsed = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

function readOverview(data: Record<string, unknown>, source: string): TokenOverview | null {
  const price = readNumber(data.price);
  if (price === null || price <= 0) return null;

  return {
    price,
    change24h: readNumber(data.priceChange24hPercent),
    marketCap: readNumber(data.mc),
    volume24h: readNumber(data.v24hUSD) ?? readNumber(data.v24h),
    source,
    pairAddress: null,
  };
}

export const dynamic = 'force-dynamic';

export async function GET() {
  if (tokenCache && Date.now() - tokenCache.timestamp < CACHE_TTL) {
    return NextResponse.json(tokenCache.data);
  }

  let dexOverview: TokenOverview | null = null;
  try {
    const response = await fetch(
      `https://api.dexscreener.com/latest/dex/tokens/${TOKEN_MINT}`,
      { signal: AbortSignal.timeout(8000) },
    );
    if (response.ok) {
      const result = (await response.json()) as {
        pairs?: Array<{
          chainId?: string;
          pairAddress?: string;
          baseToken?: { address?: string };
          priceUsd?: string;
          priceChange?: { h24?: number };
          marketCap?: number;
          volume?: { h24?: number };
          liquidity?: { usd?: number };
        }>;
      };
      const pair = result.pairs
        ?.filter((candidate) =>
          candidate.chainId === 'solana' && candidate.baseToken?.address === TOKEN_MINT,
        )
        .sort((left, right) => (right.liquidity?.usd ?? 0) - (left.liquidity?.usd ?? 0))[0];
      const price = readNumber(pair?.priceUsd);
      if (pair && price !== null && price > 0) {
        dexOverview = {
          price,
          change24h: readNumber(pair.priceChange?.h24),
          marketCap: readNumber(pair.marketCap),
          volume24h: readNumber(pair.volume?.h24),
          source: 'DexScreener',
          pairAddress: typeof pair.pairAddress === 'string' ? pair.pairAddress : null,
        };
      }
    }
  } catch {
    console.warn('DexScreener market data unavailable.');
  }

  const respondAndCache = (data: TokenOverview) => {
    tokenCache = { data, timestamp: Date.now() };
    return NextResponse.json(data);
  };

  const birdeyeKey = process.env.BIRDEYE_API_KEY?.trim();
  if (birdeyeKey) {
    try {
      const response = await fetch(
        `https://public-api.birdeye.so/defi/token_overview?address=${TOKEN_MINT}`,
        {
          headers: {
            'X-API-KEY': birdeyeKey,
            'x-chain': 'solana',
            accept: 'application/json',
          },
          signal: AbortSignal.timeout(8000),
        },
      );

      if (response.ok) {
        const result = (await response.json()) as {
          success?: boolean;
          data?: Record<string, unknown>;
        };
        if (result.success && result.data) {
          const overview = readOverview(result.data, 'Birdeye');
          if (overview) {
            return respondAndCache({
              ...overview,
              pairAddress: dexOverview?.pairAddress ?? null,
            });
          }
        }
      }
    } catch {
      console.warn('Birdeye market data unavailable; trying DexScreener.');
    }
  }

  if (dexOverview) return respondAndCache(dexOverview);

  if (tokenCache) {
    return NextResponse.json({ ...tokenCache.data, stale: true });
  }

  return NextResponse.json(
    { error: 'Market data is currently unavailable. Please try again later.' },
    { status: 503 },
  );
}
