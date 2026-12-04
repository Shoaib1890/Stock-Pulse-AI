const express = require("express");
const { z } = require("zod");
const { normalizeSymbol } = require("../data/nseStocks");

const router = express.Router();

let portfolio = [];

const addStockSchema = z.object({
  symbol: z.string().trim().min(1).max(20),
  name: z.string().trim().max(120).optional(),
  sector: z.string().trim().max(60).optional(),
  price: z.number().nonnegative().optional(),
  change: z.number().optional(),
  changePercent: z.number().optional(),
  quantity: z.number().positive().optional(),
  avgPrice: z.number().nonnegative().optional(),
});

router.get("/", (_req, res) => {
  res.json(portfolio);
});

router.post("/", (req, res) => {
  const parsed = addStockSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Valid stock data is required" });
  }

  const symbol = normalizeSymbol(parsed.data.symbol);
  if (portfolio.find((s) => s.symbol === symbol)) {
    return res.status(409).json({ error: "Stock already in portfolio" });
  }

  const entry = {
    symbol,
    name: parsed.data.name || symbol,
    sector: parsed.data.sector || "NSE Equity",
    price: parsed.data.price ?? 0,
    change: parsed.data.change ?? 0,
    changePercent: parsed.data.changePercent ?? 0,
    quantity: parsed.data.quantity ?? 1,
    avgPrice: parsed.data.avgPrice ?? parsed.data.price ?? 0,
  };

  portfolio.push(entry);
  res.status(201).json(entry);
});

router.delete("/:symbol", (req, res) => {
  const symbol = normalizeSymbol(req.params.symbol);
  portfolio = portfolio.filter((s) => s.symbol !== symbol);
  res.json({ message: `Removed ${symbol}` });
});

module.exports = router;
