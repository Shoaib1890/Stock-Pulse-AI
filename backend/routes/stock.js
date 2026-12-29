const express = require("express");
const { z } = require("zod");
const {
  normalizeSymbol,
  searchCatalog,
} = require("../data/nseStocks");
const {
  getQuote,
  getStockDetail,
  getMarketIndices,
  searchRemoteNse,
} = require("../services/marketData");

const router = express.Router();

const symbolSchema = z
  .string()
  .trim()
  .min(1, "Symbol is required")
  .max(20, "Symbol is too long")
  .regex(/^[A-Za-z0-9&_-]+(\.NS)?$/i, "Invalid NSE ticker symbol");

const batchQuotesSchema = z.object({
  symbols: z.array(symbolSchema).min(1).max(30),
});

// GET /api/stock/indices — live Indian benchmark indices & NSE market status
router.get("/indices", async (_req, res) => {
  try {
    const data = await getMarketIndices();
    res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
    res.json(data);
  } catch (err) {
    console.error("Indices error:", err.message);
    res.status(502).json({ error: "Failed to fetch Indian market indices" });
  }
});

// GET /api/stock/search?q=rel — fast NSE autocomplete (curated catalog + Yahoo fallback)
router.get("/search", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();
    const local = searchCatalog(q, 10);

    if (q.length >= 2 && local.length < 5) {
      const remote = await searchRemoteNse(q);
      const seen = new Set(local.map((item) => item.symbol));
      for (const item of remote) {
        if (!seen.has(item.symbol)) {
          local.push(item);
          seen.add(item.symbol);
        }
      }
    }

    res.set("Cache-Control", "public, max-age=300");
    res.json({ results: local.slice(0, 12) });
  } catch (err) {
    console.error("Search error:", err.message);
    res.status(500).json({ error: "Search failed" });
  }
});

// POST /api/stock/quotes — refresh live quotes for a portfolio list
router.post("/quotes", async (req, res) => {
  const parsed = batchQuotesSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "Invalid symbols array",
      details: parsed.error.flatten().fieldErrors,
    });
  }

  const uniqueSymbols = [...new Set(parsed.data.symbols.map(normalizeSymbol))];
  const settled = await Promise.allSettled(
    uniqueSymbols.map((sym) => getQuote(sym))
  );

  const quotes = [];
  const failed = [];
  settled.forEach((result, i) => {
    if (result.status === "fulfilled") {
      quotes.push(result.value);
    } else {
      failed.push(uniqueSymbols[i]);
    }
  });

  res.json({ quotes, failed });
});

// GET /api/stock/:symbol?range=1mo — full stock detail + OHLC chart history
router.get("/:symbol", async (req, res) => {
  const parsed = symbolSchema.safeParse(req.params.symbol);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid NSE symbol format" });
  }

  const range = String(req.query.range || "1mo");
  try {
    const detail = await getStockDetail(parsed.data, range);
    res.json(detail);
  } catch (err) {
    console.warn(`Stock detail lookup failed [${parsed.data}]: ${err.message}`);
    res.status(404).json({
      error: `Ticker "${normalizeSymbol(parsed.data)}" was not found on NSE`,
    });
  }
});

// POST /api/stock — resolve a single NSE ticker into a real live quote
router.post("/", async (req, res) => {
  const parsed = z.object({ symbol: symbolSchema }).safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Please enter a valid NSE stock symbol" });
  }

  try {
    const quote = await getQuote(parsed.data.symbol);
    res.json(quote);
  } catch (err) {
    console.warn(`Quote lookup failed [${parsed.data.symbol}]: ${err.message}`);
    res.status(404).json({
      error: `Could not find "${normalizeSymbol(parsed.data.symbol)}" on NSE. Try selecting from search suggestions.`,
    });
  }
});

module.exports = router;
