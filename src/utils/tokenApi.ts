export interface TokenData {
  price: number;
  change24h: number | null;
  marketCap: number | null;
  volume24h: number | null;
  source: string;
  pairAddress: string | null;
  stale?: boolean;
}

export async function fetchAnsemTokenData(): Promise<TokenData> {
  const response = await fetch('/api/token-overview');
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Market data is currently unavailable.');
  }

  if (typeof data.price !== 'number' || !Number.isFinite(data.price) || data.price <= 0) {
    throw new Error('Market data returned an invalid price.');
  }

  return {
    price: data.price,
    change24h: typeof data.change24h === 'number' && Number.isFinite(data.change24h) ? data.change24h : null,
    marketCap: typeof data.marketCap === 'number' && Number.isFinite(data.marketCap) ? data.marketCap : null,
    volume24h: typeof data.volume24h === 'number' && Number.isFinite(data.volume24h) ? data.volume24h : null,
    source: typeof data.source === 'string' ? data.source : 'Unknown source',
    pairAddress: typeof data.pairAddress === 'string' ? data.pairAddress : null,
    stale: data.stale === true,
  };
}
