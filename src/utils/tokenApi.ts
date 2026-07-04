/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface TokenData {
  price: number;
  change24h: number;
  marketCap: number;
  volume24h: number;
  holders: number;
  isSimulated: boolean;
}

export async function fetchAnsemTokenData(): Promise<TokenData> {
  try {
    const res = await fetch("/api/token-overview");
    if (res.ok) {
      const data = await res.json();
      return {
        price: data.price,
        change24h: data.change24h,
        marketCap: data.marketCap,
        volume24h: data.volume24h,
        holders: data.holders || 108000,
        isSimulated: !!data.isSimulated,
      };
    }
  } catch (e) {
    console.error("Local token-overview proxy fetch failed, using fallback:", e);
  }

  // Final browser fallback if backend was unavailable
  return {
    price: 0.00284,
    change24h: 12.45,
    marketCap: 2840000,
    volume24h: 148000,
    holders: 108000,
    isSimulated: true,
  };
}
