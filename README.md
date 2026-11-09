# The Black Bull

A community arcade and read-only information hub for $ANSEM. The arcade is a Browser/App game; its scores and collectibles have no on-chain value.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and add optional RPC/data-provider keys if needed.
3. Run `npm run dev`.

The app runs on Next.js 16 with Turbopack (Next.js's default dev and production bundler). Use `npm run build` to create a production build and `npm start` to serve it.

The app does not connect to wallets, request signatures, or submit transactions. The balance lookup accepts only a public Solana address and queries public on-chain data. Never enter a seed phrase or private key.

Market data is provided by third parties and can be delayed or unavailable. No fabricated sample prices or balances are shown when an upstream service fails. Crypto assets are volatile; this site is not financial advice.
