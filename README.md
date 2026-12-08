# Solana Perps Risk Dashboard

**One place to see your liquidation risk across Solana perpetual venues.**

**Live demo: [perpshield.vercel.app](https://perpshield.vercel.app)** · Click "Try a live trader" to see it with real positions.

Paste a wallet address (or connect Phantom / Solflare) and instantly see every open perp position on **Jupiter Perps** and **Pacifica** — with liquidation price, distance to liquidation, leverage, funding, and a Safe / Warning / Danger badge. Read-only: nothing to sign.

![Dashboard](docs/dashboard.png)

## Features (v0.1)

- Wallet connect (Phantom, Solflare) **or** manual address input; `?address=` URLs are shareable
- Aggregates open positions from **Jupiter Perps** and **Pacifica**
- Per position: market, side, size (USD + base), leverage (isolated/cross), entry, mark, liquidation price, distance to liquidation, unrealized PnL
- Risk badge per position and overall:
  - **Danger**: < 10% price move to liquidation
  - **Warning**: < 25%
  - **Safe**: otherwise, or no reachable liquidation price
- Funding display: Pacifica hourly funding (pay/earn for your side) and Jupiter hourly borrow fees, plus a market table for SOL/BTC/ETH and every market you hold
- Positions sorted riskiest-first, auto-refresh every 20s
- "Try a live trader" button picks a public Pacifica trader with open positions, so judges can see value without having positions
- Responsive: table on desktop, cards on mobile
- Per-venue status chips. If one venue API fails, the others still render.
- Wallet collateral strip: the wallet's SOL + USDC balance (read over **Helius RPC**) shown as funds available to top up margin before a liquidation

## How it works

```
Browser ──► /api/positions?address=…  ──► Jupiter Perps API  (perps-api.jup.ag)
        │                              └─► Pacifica API       (api.pacifica.fi)
        ├─► /api/funding?markets=…     ──► both venues' funding/borrow data
        ├─► /api/sample                ──► Pacifica leaderboard → live public trader
        └─► /api/balances?address=…    ──► Helius RPC (getBalance, getTokenAccountsByOwner)
```

All venue calls run in Next.js route handlers, which avoids CORS problems and keeps the client small. Each venue adapter (`src/lib/venues/*.ts`) normalizes its data into a shared `Position` type (`src/lib/types.ts`). Risk math is in `src/lib/risk.ts`:

- Long: `distance = (mark − liq) / mark`
- Short: `distance = (liq − mark) / mark`

Venue notes:

- **Jupiter Perps**: positions, mark, liquidation price and leverage come from the Jupiter perps API. Jupiter has no funding rate; positions pay an hourly borrow fee (from `/pool-info`).
- **Pacifica**: positions + venue-computed liquidation price from `/positions`, marks and hourly funding from `/info/prices`. Cross-margin leverage is shown as position notional ÷ account equity. A non-positive liquidation price means the position is effectively unliquidatable and is shown as "No liq. risk".

Adding a venue = one file that returns `Position[]`, registered in `src/lib/aggregate.ts`.

## Run locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

Optional: copy `.env.example` to `.env.local` and set `HELIUS_RPC_URL` (e.g. `https://mainnet.helius-rpc.com/?api-key=…`). It's used server-side for wallet balance reads, and falls back to the public mainnet RPC if unset. Position data comes from the venue APIs.

## Deploy

Push to GitHub and import into [Vercel](https://vercel.com/new), then add `HELIUS_RPC_URL` as an environment variable.

## Tech

Next.js (App Router) · TypeScript · Tailwind CSS · `@solana/wallet-adapter` · [Helius](https://helius.dev) RPC · Vercel

Thanks to **Helius** for the hackathon Developer plan. PerpShield's on-chain wallet reads run on Helius RPC.

## Built during the hackathon

Everything in this repo was built during the hackathon:

- Venue research: reverse-engineering the Jupiter Perps and Pacifica public endpoints and response shapes
- Venue adapters + normalized position model
- Liquidation distance and risk-level engine
- API routes (positions, funding, live sample trader)
- Dashboard UI (summary cards, risk table / mobile cards, funding panel), wallet connect

## Roadmap

- More venues (Drift, Phoenix, GMTrade)
- Telegram / Discord liquidation alerts
- Stress testing ("what if SOL moves −X%?")
- Shareable risk reports

_Not financial advice. Liquidation prices are venue-reported estimates and may differ from actual execution._
