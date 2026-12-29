const express = require("express");
const Parser = require("rss-parser");
const {
  detectStocks,
  getCatalogEntry,
  normalizeSymbol,
  getKeywordsForSymbol,
  compileKeywordRegex,
} = require("../data/nseStocks");
const { getCachedSentiment } = require("../services/groq");

const router = express.Router();
const parser = new Parser({ timeout: 8000 });

// Finance-focused Indian RSS feeds (excludes general lifestyle/sports feeds)
const RSS_FEEDS = [
  { url: "https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms", source: "ET Markets" },
  { url: "https://economictimes.indiatimes.com/markets/stocks/rssfeeds/2146842.cms", source: "ET Stocks" },
  { url: "https://economictimes.indiatimes.com/industry/rssfeeds/13352306.cms", source: "ET Industry" },
  { url: "https://economictimes.indiatimes.com/markets/commodities/rssfeeds/1808151316.cms", source: "ET Commodities" },
  { url: "https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms", source: "ET Economy" },
  { url: "https://www.moneycontrol.com/rss/marketreports.xml", source: "MC Markets" },
  { url: "https://www.moneycontrol.com/rss/business.xml", source: "Moneycontrol" },
  { url: "https://www.livemint.com/rss/markets", source: "Mint Markets" },
  { url: "https://feeds.feedburner.com/ndtvprofit-latest", source: "NDTV Profit" },
];

const OFF_TOPIC_URL_RE = /\/(sports|cricket|entertainment|bollywood|lifestyle|celebrities|trending|astrology|horoscope)\//i;

const PAGE_SIZE = 20;
const CACHE_TTL_MS = 5 * 60 * 1000;

let cache = { items: [], fetchedAt: 0 };

function decodeHtmlEntities(str = "") {
  return String(str)
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#0?39;|&#x27;|#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)))
    .replace(/\s+/g, " ")
    .trim();
}

function deduplicateArticles(items) {
  const seen = new Set();
  return items.filter((item) => {
    const key = (item.title || "").toLowerCase().replace(/\s+/g, " ").trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function attachCachedSentiment(article) {
  const cached = getCachedSentiment(article.title);
  if (!cached) return article;
  return {
    ...article,
    sentiment: cached.sentiment,
    confidence: cached.confidence,
    sentimentReason: cached.reason,
  };
}

async function fetchAllNews(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cache.items.length > 0 && now - cache.fetchedAt < CACHE_TTL_MS) {
    return cache.items.map(attachCachedSentiment);
  }

  const feedPromises = RSS_FEEDS.map(async ({ url, source }) => {
    try {
      const feed = await parser.parseURL(url);
      return (feed.items || [])
        .filter((item) => !OFF_TOPIC_URL_RE.test(item.link || ""))
        .map((item) => ({ ...item, _source: source }));
    } catch (err) {
      console.warn(`Feed failed [${source}]: ${err.message}`);
      return [];
    }
  });

  const results = await Promise.allSettled(feedPromises);
  const allItems = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));

  const deduped = deduplicateArticles(allItems);

  deduped.sort((a, b) => {
    const ta = a.pubDate ? new Date(a.pubDate).getTime() : 0;
    const tb = b.pubDate ? new Date(b.pubDate).getTime() : 0;
    return tb - ta;
  });

  const mapped = deduped.map((item, i) => {
    const cleanTitle = decodeHtmlEntities(item.title || "");
    const cleanSummary = decodeHtmlEntities(item.contentSnippet || "");
    const combinedText = `${cleanTitle} ${cleanSummary}`;
    const stocks = detectStocks(combinedText);
    const isoDate =
      item.pubDate && !Number.isNaN(new Date(item.pubDate).getTime())
        ? new Date(item.pubDate).toISOString()
        : null;

    return {
      id: item.guid || item.link || `item-${i}`,
      title: cleanTitle,
      source: item._source || "Market News",
      pubDate: isoDate,
      summary: cleanSummary,
      url: item.link || null,
      sentiment: null,
      confidence: null,
      sentimentReason: null,
      stocks,
    };
  });

  if (mapped.length > 0) {
    cache = { items: mapped, fetchedAt: now };
  }
  return (mapped.length > 0 ? mapped : cache.items).map(attachCachedSentiment);
}

function matchArticlesForSymbols(allNews, rawSymbols) {
  const symbols = [...new Set(rawSymbols.map(normalizeSymbol).filter(Boolean))];
  if (symbols.length === 0) return [];

  const symbolSet = new Set(symbols);
  const compiled = symbols.flatMap((sym) =>
    getKeywordsForSymbol(sym).map(compileKeywordRegex)
  );

  return allNews.filter((article) => {
    if (article.stocks.some((s) => symbolSet.has(s))) return true;
    const text = `${article.title} ${article.summary}`;
    return compiled.some((pattern) => pattern.test(text));
  });
}

function computeTrendingStocks(allNews, limit = 8) {
  const tally = new Map();
  for (const article of allNews) {
    for (const sym of article.stocks || []) {
      const existing = tally.get(sym);
      if (existing) {
        existing.mentions += 1;
      } else {
        const entry = getCatalogEntry(sym);
        tally.set(sym, {
          symbol: sym,
          name: entry?.name || sym,
          sector: entry?.sector || "NSE Equity",
          mentions: 1,
          latestHeadline: article.title,
          latestSource: article.source,
          latestPubDate: article.pubDate,
        });
      }
    }
  }
  return Array.from(tally.values())
    .sort((a, b) => b.mentions - a.mentions || a.symbol.localeCompare(b.symbol))
    .slice(0, limit);
}

// GET /api/news/trending — most-discussed NSE tickers across live Indian financial feeds (0 extra API calls)
router.get("/trending", async (req, res) => {
  try {
    const limit = Math.min(15, Math.max(1, parseInt(req.query.limit, 10) || 8));
    const allNews = await fetchAllNews();
    const trending = computeTrendingStocks(allNews, limit);
    res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
    res.json({
      trending,
      articleCount: allNews.length,
      updatedAt: cache.fetchedAt ? new Date(cache.fetchedAt).toISOString() : new Date().toISOString(),
    });
  } catch (err) {
    console.error("Error computing trending stocks:", err.message);
    res.status(500).json({ error: "Failed to compute trending stocks" });
  }
});

// GET /api/news?page=1&source=...&q=...&symbol=...
router.get("/", async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const sourceFilter = String(req.query.source || "").trim().toLowerCase();
    const queryFilter = String(req.query.q || "").trim().toLowerCase();
    const symbolFilter = String(req.query.symbol || "").trim();
    const force = req.query.refresh === "true";

    const allNews = await fetchAllNews(force);
    const sources = [...new Set(allNews.map((n) => n.source))].sort();

    let filtered = allNews;
    if (sourceFilter && sourceFilter !== "all") {
      filtered = filtered.filter((n) => n.source.toLowerCase() === sourceFilter);
    }
    if (symbolFilter) {
      const norm = normalizeSymbol(symbolFilter);
      filtered = filtered.filter((n) => n.stocks.includes(norm));
    }
    if (queryFilter) {
      filtered = filtered.filter(
        (n) =>
          n.title.toLowerCase().includes(queryFilter) ||
          n.summary.toLowerCase().includes(queryFilter) ||
          n.stocks.some((s) => s.toLowerCase().includes(queryFilter))
      );
    }

    const total = filtered.length;
    const start = (page - 1) * PAGE_SIZE;
    const items = filtered.slice(start, start + PAGE_SIZE);

    res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
    res.json({
      items,
      page,
      pageSize: PAGE_SIZE,
      total,
      sources,
      hasMore: start + PAGE_SIZE < total,
      cachedAt: cache.fetchedAt ? new Date(cache.fetchedAt).toISOString() : null,
    });
  } catch (err) {
    console.error("Error fetching news:", err.message);
    res.status(500).json({ error: "Failed to fetch news" });
  }
});

// GET /api/news/portfolio?symbols=RELIANCE,TCS,HDFCBANK — single batch query for portfolio news
router.get("/portfolio", async (req, res) => {
  try {
    const raw = String(req.query.symbols || "");
    const symbols = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 30);

    if (symbols.length === 0) {
      return res.json([]);
    }

    const allNews = await fetchAllNews();
    const relevant = matchArticlesForSymbols(allNews, symbols);
    res.json(relevant);
  } catch (err) {
    console.error("Error fetching portfolio news:", err.message);
    res.status(500).json({ error: "Failed to fetch portfolio news" });
  }
});

// GET /api/news/for-stock/:symbol
router.get("/for-stock/:symbol", async (req, res) => {
  try {
    const allNews = await fetchAllNews();
    const relevant = matchArticlesForSymbols(allNews, [req.params.symbol]);
    res.json(relevant);
  } catch (err) {
    console.error("Error fetching stock news:", err.message);
    res.status(500).json({ error: "Failed to fetch stock news" });
  }
});

module.exports = router;
module.exports.fetchAllNews = fetchAllNews;
module.exports.deduplicateArticles = deduplicateArticles;
module.exports.computeTrendingStocks = computeTrendingStocks;
