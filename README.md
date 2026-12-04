# StockPulse India

> **Real-time Indian Equity Intelligence & AI Copilot** — live NSE quotes, interactive 1D–1Y charts, multi-source financial news aggregation, structured AI headline sentiment, and a news-grounded streaming market copilot.

![CI](https://github.com/Shoaib1890/alpha-stock-whisperer-india/actions/workflows/ci.yml/badge.svg)
![React](https://img.shields.io/badge/React-18-2563eb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-0f172a?logo=express&logoColor=white)
![Groq](https://img.shields.io/badge/AI-Groq_Streaming-6366f1)

**Live Demo:** [stockpulsefinal.vercel.app](https://stockpulsefinal.vercel.app/)

---

## Why StockPulse India?

Indian retail investors typically bounce between broker terminals, Screener, Economic Times, Moneycontrol, and NDTV Profit to understand why their holdings moved. **StockPulse India** unifies live NSE pricing, portfolio P&L analytics, deduplicated financial news, and real-time LLM synthesis into one fast, dark-mode-ready dashboard.

### Key Highlights

- **Live Indian Market Pulse Bar** — Real-time NIFTY 50, SENSEX, BANK NIFTY, and INDIA VIX benchmarks with automatic IST NSE session status (`Open` / `Closed`).
- **Live NSE Quotes & Interactive Charts** — Real `.NS` market data with inline sparklines, 52-week range bars, and slide-over Stock Deep-Dive charts (`1D`, `5D`, `1M`, `6M`, `1Y`).
- **Smart NSE Autocomplete & Portfolio P&L** — Instant search across 65+ curated NSE large/mid-caps (with live Yahoo Finance fallback), per-user `localStorage` persistence with a pre-loaded NIFTY starter watchlist, editable share quantity & average buy price, Day's P&L, Total Return %, and Sector Allocation donut chart.
- **Multi-Source Deduplicated News Feed** — Aggregates 8 Indian financial RSS feeds in parallel (`Promise.allSettled`) with 5-minute caching, pre-compiled regex ticker tagging (handling edge cases like `M&M` and `L&T`), live search, source filters, and infinite scroll.
- **Structured AI Sentiment + Card Overlays** — Batched Groq JSON classification with retry/backoff, 15-minute headline caching, Bullish/Neutral/Bearish distribution bars, on-demand single-headline scoring, and automatic sentiment overlays on news cards.
- **Streamed AI Daily Portfolio Brief & Q&A Copilot (SSE)** — Server-Sent Events streaming for an executive daily portfolio brief plus a news-grounded **Ask StockPulse** RAG drawer with clickable inline source citations (`[1]`, `[2]`).
- **Production Hardening** — `helmet`, tiered `express-rate-limit` (stricter limits on AI endpoints), Zod request validation, React Query caching, Error Boundary, Dark/Light theme toggle, Vitest unit & `supertest` integration tests, and GitHub Actions CI.

---

## Architecture

```text
┌──────────────────────────────────────────────────────────┐
│  React 18 + TypeScript + Vite + Tailwind + shadcn/ui     │
│  TanStack Query · Recharts · next-themes · SSE Streaming │
└────────────────────────────┬─────────────────────────────┘
                             │ HTTPS JSON / SSE
┌────────────────────────────▼─────────────────────────────┐
│  Express 5 REST & SSE API (Helmet · Rate Limit · Zod)    │
│  /api/stock · /api/news · /api/sentiment · /api/ai       │
└──────┬─────────────────────┬─────────────────────┬───────┘
       │                     │                     │
       ▼                     ▼                     ▼
 Yahoo Finance v8      8 Indian RSS Feeds     Groq LLM API
 (Live NSE Quotes,     (ET, Moneycontrol,     (Batched JSON
  Charts & Indices)     NDTV Profit)           + SSE Stream)
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite 5 (SWC), Tailwind CSS, shadcn/ui (Radix), TanStack Query, Recharts, `next-themes`, `date-fns`, Lucide |
| **Backend** | Node.js 22, Express 5, Zod, Helmet, `express-rate-limit`, `rss-parser`, Axios |
| **Market & News Data** | Yahoo Finance v8 NSE endpoints (`.NS`, `^NSEI`, `^BSESN`, `^NSEBANK`, `^INDIAVIX`), Economic Times, Moneycontrol, NDTV Profit |
| **AI / LLM** | Groq OpenAI-compatible Chat Completions (structured JSON mode + Server-Sent Events streaming) |
| **Testing & CI** | Vitest, React Testing Library, Supertest, GitHub Actions |

---

## API Reference

Base URL: `/api` (local default: `http://localhost:5000/api`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Service uptime, active AI models, and readiness probe |
| `GET` | `/stock/indices` | Live NIFTY 50, SENSEX, BANK NIFTY, INDIA VIX + IST NSE session status |
| `GET` | `/stock/search?q=rel` | Fast NSE autocomplete across curated catalog + live Yahoo NSE fallback |
| `GET` | `/stock/:symbol?range=1mo` | Live NSE quote + historical chart points (`1d`, `5d`, `1mo`, `6mo`, `1y`) |
| `POST` | `/stock` | Resolve a single NSE ticker into a real-time quote |
| `POST` | `/stock/quotes` | Batch-refresh quotes for up to 30 watchlist symbols |
| `GET` | `/news?page=1&source=...&q=...` | Paginated, deduplicated Indian financial news with search & source filtering |
| `GET` | `/news/for-stock/:symbol` | Full-corpus articles tagged to a specific NSE ticker |
| `POST` | `/sentiment` | Batched Groq sentiment classification (Zod-validated, max 20 headlines, cached) |
| `POST` | `/ai/brief` | SSE-streamed daily executive portfolio brief |
| `POST` | `/ai/ask` | SSE-streamed news-grounded Q&A copilot with cited articles |

---

## Local Setup

### Prerequisites
- **Node.js 20+** and npm
- A [Groq API key](https://console.groq.com/) for AI sentiment, brief, and copilot features

### 1. Clone & configure environment

```bash
git clone https://github.com/Shoaib1890/alpha-stock-whisperer-india.git
cd alpha-stock-whisperer-india
```

Copy the example env files and add your Groq API key:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
```

### 2. Run the Backend

```bash
cd backend
npm install
npm run dev
```

API starts at `http://localhost:5000`. Verify health at `http://localhost:5000/api/health`.

### 3. Run the Frontend

From the repository root:

```bash
npm install
npm run dev
```

Open `http://localhost:8080`.

---

## Scripts & Testing

| Command | Directory | Purpose |
| :--- | :--- | :--- |
| `npm run dev` | root | Start Vite dev server (port 8080) |
| `npm run typecheck` | root | TypeScript strict check (`tsc --noEmit`) |
| `npm run lint` | root | Run ESLint |
| `npm test` | root | Run Vitest + React Testing Library unit tests |
| `npm run build` | root | Production frontend build |
| `npm run dev` | `backend/` | Start Express with Node `--watch` |
| `npm test` | `backend/` | Run Vitest + Supertest API & unit tests |

---

## Disclaimer

StockPulse India is an educational and market-intelligence application. Market quotes and news are sourced from public third-party feeds and may be delayed. AI summaries, sentiment labels, and copilot answers are automated text analyses and do not constitute financial or investment advice.

## Author

**Shoaib** — [github.com/Shoaib1890](https://github.com/Shoaib1890)
