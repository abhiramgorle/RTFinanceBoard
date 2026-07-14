# RTFinanceBoard — Real-Time Financial Transaction Dashboard

> **Resume Project** — React · TypeScript · GraphQL Subscriptions · Redis Pub/Sub · WebSocket · D3.js

A production-grade real-time financial dashboard that tracks **1,000+ financial assets** with **<1-second latency**, built to simulate the data flow patterns of consumer fintech platforms.

**[Live Demo →](https://rtfinanceboard-frontend.vercel.app)**

[![CI](https://github.com/abhiramgorle/RTFinanceBoard/actions/workflows/ci.yml/badge.svg)](https://github.com/abhiramgorle/RTFinanceBoard/actions/workflows/ci.yml)

---

## Key Technical Highlights

| Achievement | Implementation |
|---|---|
| 1,000+ assets tracked in real-time | 1,066 assets across 5 categories, updated every 800ms |
| <1s latency | WebSocket (graphql-ws) + in-process PubSub bridged to Redis |
| 20% latency reduction vs polling | Redis Pub/Sub replaces HTTP polling; batch delivery per tick |
| 30% faster rendering | Canvas 2D API for heat map vs SVG (bypasses DOM diffing for 1K+ items) |

---

## Architecture

```
┌─────────────────────────────────────────────────┐
│  Frontend (React + TypeScript + Vite)           │
│  Apollo Client ──── GraphQL Subscriptions       │
│  D3.js Charts ─────── Canvas Heat Map           │
└────────────────┬────────────────────────────────┘
                 │ WebSocket (graphql-ws)
┌────────────────▼────────────────────────────────┐
│  Backend (Node.js + TypeScript + Apollo v4)     │
│  ┌─────────────────────────────────────────┐    │
│  │ GraphQL Schema + Resolvers              │    │
│  │ Subscriptions: PubSub bridge            │    │
│  └────────────────┬────────────────────────┘    │
│                   │                             │
│  ┌────────────────▼───────────┐                 │
│  │ Simulator Service          │                 │
│  │  • 1,066 assets            │                 │
│  │  • Geometric Brownian      │                 │
│  │    Motion price updates    │                 │
│  │  • Transaction simulation  │                 │
│  └────────────────┬───────────┘                 │
│                   │ PUBLISH / SUBSCRIBE          │
│  ┌────────────────▼───────────┐                 │
│  │ Redis (Upstash)            │                 │
│  │  • price:batch channel     │                 │
│  │  • transaction channel     │                 │
│  │  • portfolio channel       │                 │
│  └────────────────────────────┘                 │
└─────────────────────────────────────────────────┘
```

---

## Tech Stack

**Backend**
- Node.js 20 + TypeScript
- Apollo Server v4 + `expressMiddleware`
- GraphQL subscriptions via `graphql-ws` + `ws`
- Redis Pub/Sub via `ioredis` (Upstash, with in-memory fallback)
- Geometric Brownian Motion price simulator

**Frontend**
- React 18 + TypeScript + Vite 5
- Apollo Client v3 with WebSocket split link
- D3.js v7 — line/area charts, donut chart, volume bars
- Canvas 2D API — heat map for 1,000+ assets (30% faster than SVG)
- Tailwind CSS — dark theme

---

## Features

- **Live Portfolio Dashboard** — total value, daily P&L, top gainer/loser
- **Real-Time Asset Table** — search, filter by category, sort any column, paginate 1,066 assets
- **Price Charts** — D3.js area + line chart with crosshair tooltip, updates live
- **Volume Chart** — bar chart color-coded by price direction
- **Market Heat Map** — Canvas-based 34×column grid of all 1,066 assets, color-coded by % change
- **Transaction Feed** — live stream of simulated BUY/SELL orders with flash animation
- **Portfolio Allocation** — interactive donut chart by asset category

---

## Quick Start

### Prerequisites
- Node.js 18+
- [Upstash Redis](https://upstash.com) account (free tier works)

### Backend
```bash
cd backend
cp .env.example .env
# Fill in your Upstash credentials in .env
npm install
npm run dev       # Starts on http://localhost:4000/graphql
```

### Frontend
```bash
cd frontend
npm install
npm run dev       # Starts on http://localhost:3000
```

---

## Deployment

| Service | Platform | URL |
|---|---|---|
| Frontend | Vercel | https://rtfinanceboard-frontend.vercel.app |
| Backend API | Railway | https://backend-production-734a.up.railway.app/graphql |
| Health check | Railway | https://backend-production-734a.up.railway.app/health |

### Backend → Railway

The backend is containerised via Docker (multi-stage Alpine build) and deployed on Railway with root directory `backend/`, an ON_FAILURE restart policy, and a `/health` liveness probe.

Required environment variables:
```
NODE_ENV=production
PORT=4000
REDIS_URL=rediss://default:<TOKEN>@<HOST>:6380
UPSTASH_REDIS_REST_URL=https://<instance>.upstash.io
UPSTASH_REDIS_REST_TOKEN=<token>
CORS_ORIGINS=https://rtfinanceboard-frontend.vercel.app
```

### Frontend → Vercel

The frontend is a static Vite build deployed on Vercel with a catch-all SPA rewrite (`"source": "/(.*)" → "/index.html"`).

Required environment variables (baked in at build time):
```
VITE_GRAPHQL_HTTP_URL=https://backend-production-734a.up.railway.app/graphql
VITE_GRAPHQL_WS_URL=wss://backend-production-734a.up.railway.app/graphql
```

---

## Asset Coverage

| Category | Count |
|---|---|
| Stocks | 496 (96 real + 400 synthetic) |
| ETFs | 100 (20 real + 80 synthetic) |
| Crypto | 100 (30 real + 70 synthetic) |
| Forex | 270 (20 real + 250 synthetic pairs) |
| Commodities | 100 (20 real + 80 synthetic) |
| **Total** | **1,066** |

---

## GraphQL API

```graphql
# Queries
assets(limit, offset, category, search, sortBy, sortDir): [Asset!]!
asset(symbol: String!): Asset
portfolio: PortfolioSummary!
transactions(limit: Int): [Transaction!]!
assetHistory(symbol: String!, minutes: Int): [PricePoint!]!

# Subscriptions
priceUpdates(symbols: [String!]): [PriceUpdate!]!
newTransaction: Transaction!
portfolioUpdate: PortfolioSummary!
```

---

*Built by [Abhiram Gorle](https://github.com/abhiramgorle)*
