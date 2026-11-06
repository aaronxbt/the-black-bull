import { NextResponse } from 'next/server';

const TOKEN_MINT = '9cRCn9rGT8V2imeM2BaKs13yhMEais3ruM3rPvTGpump';
const SOLANA_ADDRESS_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

interface RpcTokenAccount {
  account?: {
    data?: {
      parsed?: {
        info?: {
          mint?: string;
          tokenAmount?: {
            uiAmountString?: string;
            uiAmount?: number;
          };
        };
      };
    };
  };
}

interface RpcResponse {
  result?: { value?: RpcTokenAccount[] };
  error?: { message?: string };
}

function readNumber(value: unknown): number | null {
  const parsed = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

function readBalance(payload: RpcResponse): number {
  if (payload.error) throw new Error(payload.error.message || 'RPC request failed.');
  if (!Array.isArray(payload.result?.value)) {
    throw new Error('RPC returned an invalid token account response.');
  }

  return payload.result.value.reduce((total, account) => {
    const info = account.account?.data?.parsed?.info;
    if (info?.mint !== TOKEN_MINT) return total;

    const amount = readNumber(info.tokenAmount?.uiAmountString ?? info.tokenAmount?.uiAmount);
    return amount !== null && amount > 0 ? total + amount : total;
  }, 0);
}

export async function POST(request: Request) {
  if (Number(request.headers.get('content-length')) > 4096) {
    return NextResponse.json({ error: 'Request is too large.' }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Request must contain valid JSON.' }, { status: 400 });
  }

  const address =
    typeof body === 'object' && body !== null && 'address' in body
      ? body.address
      : undefined;
  if (typeof address !== 'string' || !SOLANA_ADDRESS_PATTERN.test(address)) {
    return NextResponse.json(
      { error: 'Enter a valid Solana public address.' },
      { status: 400 },
    );
  }

  const heliusKey = process.env.HELIUS_API_KEY?.trim();
  const rpcEndpoints = heliusKey
    ? [`https://mainnet.helius-rpc.com/?api-key=${encodeURIComponent(heliusKey)}`]
    : [];
  rpcEndpoints.push('https://api.mainnet-beta.solana.com', 'https://rpc.ankr.com/solana');

  let balance: number | null = null;
  let provider = '';
  const requestBody = JSON.stringify({
    jsonrpc: '2.0',
    id: 'black-bull-balance-check',
    method: 'getTokenAccountsByOwner',
    params: [address, { mint: TOKEN_MINT }, { encoding: 'jsonParsed' }],
  });

  for (const endpoint of rpcEndpoints) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: requestBody,
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error(`RPC returned HTTP ${response.status}.`);

      balance = readBalance((await response.json()) as RpcResponse);
      provider = endpoint.includes('helius') ? 'Helius' : 'Public Solana RPC';
      break;
    } catch {
      console.warn(
        `A ${endpoint.includes('helius') ? 'Helius' : 'public Solana'} RPC provider could not complete the balance lookup.`,
      );
    }
  }

  if (balance === null) {
    return NextResponse.json(
      { error: 'Balance lookup is temporarily unavailable. No balance was estimated.' },
      { status: 503 },
    );
  }

  return NextResponse.json({
    address,
    balance,
    formattedBalance: `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 6 }).format(balance)} $ANSEM`,
    provider,
    timestamp: Date.now(),
  });
}
