const request = require("supertest");

process.env.NODE_ENV = "test";

const app = require("../index");
const {
  detectStocks,
  normalizeSymbol,
  searchCatalog,
} = require("../data/nseStocks");
const { deduplicateArticles, computeTrendingStocks } = require("../routes/news");
const {
  parseBatchPayload,
  normalizeSentimentItem,
} = require("../services/groq");
const {
  isNseMarketOpen,
  computeDailyDelta,
} = require("../services/marketData");

describe("NSE Stock Catalog & Tagging", () => {
  it("detects multi-word companies and special-character tickers accurately", () => {
    expect(detectStocks("HDFC Bank and L&T rally as Jio gains subscribers")).toEqual(
      expect.arrayContaining(["HDFCBANK", "LT", "RELIANCE"])
    );
    expect(detectStocks("Mahindra & Mahindra SUV sales surge")).toContain("M&M");
  });

  it("avoids substring false positives", () => {
    expect(detectStocks("Switching to a new platform in parliament")).not.toContain("ITC");
    expect(detectStocks("Challenger banks raise deposits")).not.toContain("HAL");
  });

  it("normalizes legacy symbol aliases and .NS suffixes", () => {
    expect(normalizeSymbol("reliance.ns")).toBe("RELIANCE");
    expect(normalizeSymbol("L&T")).toBe("LT");
    expect(normalizeSymbol("ZOMATO")).toBe("ETERNAL");
  });

  it("ranks exact and prefix matches first in catalog search", () => {
    const results = searchCatalog("tcs");
    expect(results[0].symbol).toBe("TCS");
  });
});

describe("News & Market Helpers", () => {
  it("deduplicates articles by normalized title", () => {
    const deduped = deduplicateArticles([
      { title: "NIFTY hits record high" },
      { title: "  nifty   hits record high " },
      { title: "Sensex closes higher" },
    ]);
    expect(deduped).toHaveLength(2);
  });

  it("ranks trending NSE stocks by live article mention count", () => {
    const trending = computeTrendingStocks([
      { title: "Reliance Jio expands", source: "ET", pubDate: null, stocks: ["RELIANCE"] },
      { title: "Reliance retail surges", source: "Mint", pubDate: null, stocks: ["RELIANCE", "TCS"] },
      { title: "HDFC Bank NIM steady", source: "MC", pubDate: null, stocks: ["HDFCBANK"] },
    ]);
    expect(trending[0].symbol).toBe("RELIANCE");
    expect(trending[0].mentions).toBe(2);
    expect(trending).toHaveLength(3);
  });

  it("evaluates NSE market hours accurately in IST", () => {
    // Monday 11:00 IST = 05:30 UTC
    expect(isNseMarketOpen(new Date("2026-06-01T05:30:00Z"))).toBe(true);
    // Monday 17:00 IST = 11:30 UTC (after close)
    expect(isNseMarketOpen(new Date("2026-06-01T11:30:00Z"))).toBe(false);
    // Sunday 11:00 IST = 05:30 UTC (weekend)
    expect(isNseMarketOpen(new Date("2026-05-31T05:30:00Z"))).toBe(false);
  });

  it("computes daily delta from previous trading close", () => {
    const delta = computeDailyDelta(
      { regularMarketPrice: 1050 },
      [980, 1000, 1050]
    );
    expect(delta.previousClose).toBe(1000);
    expect(delta.change).toBe(50);
    expect(delta.changePercent).toBe(5);
  });
});

describe("Groq Sentiment Parser", () => {
  it("extracts JSON items even when wrapped in surrounding text", () => {
    const items = parseBatchPayload(
      'Here is JSON: {"items":[{"sentiment":"Positive","confidence":92,"reason":"Strong earnings"}]}',
      1
    );
    expect(items).toHaveLength(1);
    const normalized = normalizeSentimentItem("TCS beats Q4", items[0]);
    expect(normalized).toEqual({
      headline: "TCS beats Q4",
      sentiment: "positive",
      confidence: 92,
      reason: "Strong earnings",
    });
  });

  it("clamps invalid sentiment labels and out-of-range confidence", () => {
    const normalized = normalizeSentimentItem("Headline", {
      sentiment: "UNKNOWN",
      confidence: 999,
      reason: "Test",
    });
    expect(normalized.sentiment).toBe("neutral");
    expect(normalized.confidence).toBe(99);
  });
});

describe("Express API Routes (Integration)", () => {
  it("GET /api/health returns service status and model metadata", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.models).toHaveProperty("sentiment");
    expect(res.body.models).toHaveProperty("copilot");
  });

  it("GET /api/stock/search returns matching NSE stocks", async () => {
    const res = await request(app).get("/api/stock/search?q=reliance");
    expect(res.status).toBe(200);
    expect(res.body.results[0].symbol).toBe("RELIANCE");
  });

  it("POST /api/sentiment rejects invalid or oversized payloads via Zod", async () => {
    const emptyRes = await request(app)
      .post("/api/sentiment")
      .send({ headlines: [] });
    expect(emptyRes.status).toBe(400);

    const tooManyRes = await request(app)
      .post("/api/sentiment")
      .send({ headlines: Array.from({ length: 25 }, (_, i) => `Headline number ${i}`) });
    expect(tooManyRes.status).toBe(400);
  });

  it("POST /api/ai/ask rejects overly short questions", async () => {
    const res = await request(app)
      .post("/api/ai/ask")
      .send({ question: "hi" });
    expect(res.status).toBe(400);
  });

  it("returns 404 JSON for unknown API routes", async () => {
    const res = await request(app).get("/api/non-existent-route");
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });
});
