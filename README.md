# The Black Bull

A community arcade and read-only information hub for $ANSEM. The arcade is a Browser/App game; its scores and collectibles have no on-chain value.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and add optional RPC/data-provider keys if needed.
3. Run `npm run dev`.

The app runs on Next.js 16 with Turbopack (Next.js's default dev and production bundler). Use `npm run build` to create a production build and `npm start` to serve it.

## Install and offline use

The app is installable from its web app manifest. On supported browsers, use the in-app **Install** prompt; on iPhone or iPad, use the browser's **Share → Add to Home Screen** action. Service-worker registration works in production and on localhost for testing. Browsers require HTTPS for installation and offline support on other hosts.

The service worker caches the app's main pages, offline page, and branding during installation, caches versioned Next.js static assets on first use, and uses network-first behavior for pages and public token-overview data. The main pages are available offline after installation; token data is available offline after it has loaded once. Other APIs are not cached. Arcade scores remain in local storage. New service workers wait for the user to select **Update** before activating; increment `CACHE_VERSION` in `public/sw.js` when changing the caching policy or app-shell resources.

The app does not connect to wallets, request signatures, or submit transactions. The balance lookup accepts only a public Solana address and queries public on-chain data. Never enter a seed phrase or private key.

Market data is provided by third parties and can be delayed or unavailable. No fabricated sample prices or balances are shown when an upstream service fails. Crypto assets are volatile; this site is not financial advice (NFA)
