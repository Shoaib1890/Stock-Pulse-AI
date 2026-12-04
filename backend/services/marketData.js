const axios = require("axios");
const {
  normalizeSymbol,
  getCatalogEntry,
  resolveYahooSymbol,
} = require("../data/nseStocks");

const YAHOO_HOSTS = [
  "https://query1.finance.yahoo.com",
  "https://query2.finance.yahoo.com",
];

const REQUEST_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  Accept: "application/json",
};

const RANGE_CONFIG = {
  "1d": { range: "1d", interval: "5m" },
  "5d": { range: "5d", interval: "30m" },
  "1mo": { range: "1mo", interval: "1d" },
  "6mo": { range: "6mo", interval: "1d" },
  "1y": { range: "1y", interval: "1wk" },
};

const INDIAN_INDICES = [
  { id: "NIFTY50", yahooSymbol: "^NSEI", label: "NIFTY 50" },
  { id: "SENSEX", yahooSymbol: "^BSESN", label: "SENSEX" },
  { id: "BANKNIFTY", yahooSymbol: "^NSEBANK", label: "BANK NIFTY" },
  { id: "INDIAVIX", yahooSymbol: "^INDIAVIX", label: "INDIA VIX" },
];

const QUOTE_TTL_MS = 2 * 60 * 1000;
const CHART_TTL_MS = 3 * 60 * 1000;
const INDICES_TTL_MS = 90 * 1000;

const quoteCache = new Map();
const chartCache = new Map();
let indicesCache = { data: null, expiresAt: 0 };

async function fetchYahooChart(yahooSymbol, range = "1mo", interval = "1d") {
  let lastError;
  for (const host of YAHOO_HOSTS) {
    try {
      const url = `${host}/v8/finance/chart/${encodeURIComponent(
        yahooSymbol
      )}?range=${range}&interval=${interval}`;
      const res = await axios.get(url, {
        headers: REQUEST_HEADERS,
        timeout: 8000,
      });
      const result = res.data?.chart?.result?.[0];
      if (!result || !result.meta || typeof result.meta.regularMarketPrice !== "number") {
        throw new Error(`No market data found for ${yahooSymbol}`);
      }
      return result;
    } catch (err) {
      lastError = err;
      if (err.response?.status === 404) break;
    }
  }
  throw lastError || new Error(`Failed to fetch chart for ${yahooSymbol}`);
}

function computeDailyDelta(meta, closes) {
  const price = meta.regularMarketPrice;
  // For multi-day daily intervals, the previous trading session close is the second-to-last close
  let prevClose = meta.previousClose ?? meta.regularMarketPreviousClose;
  if (typeof prevClose !== "number" || prevClose <= 0) {
    if (closes.length >= 2) {
      prevClose = closes[closes.length - 2];
    } else {
      prevClose = meta.chartPreviousClose || price;
    }
  }
  const change = +(price - prevClose).toFixed(2);
  const changePercent =
    prevClose > 0 ? +(((price - prevClose) / prevClose) * 100).toFixed(2) : 0;
  return { previousClose: +prevClose.toFixed(2), change, changePercent };
}

function buildPoints(result) {
  const timestamps = result.timestamp || [];
  const quote = result.indicators?.quote?.[0] || {};
  const closes = quote.close || [];
  const volumes = quote.volume || [];
  const points = [];

  for (let i = 0; i < timestamps.length; i++) {
    const p = closes[i];
    if (typeof p !== "number" || Number.isNaN(p)) continue;
    points.push({
      time: new Date(timestamps[i] * 1000).toISOString(),
      price: +p.toFixed(2),
      volume: typeof volumes[i] === "number" ? volumes[i] : 0,
    });
  }
  return points;
}

async function getQuote(rawSymbol) {
  const symbol = normalizeSymbol(rawSymbol);
  const now = Date.now();
  const cached = quoteCache.get(symbol);
  if (cached && now < cached.expiresAt) {
    return cached.data;
  }

  const yahooSymbol = resolveYahooSymbol(symbol);
  const catalog = getCatalogEntry(symbol);
  const result = await fetchYahooChart(yahooSymbol, "1mo", "1d");
  const meta = result.meta;
  const points = buildPoints(result);
  const validCloses = points.map((p) => p.price);
  const { previousClose, change, changePercent } = computeDailyDelta(
    meta,
    validCloses
  );

  const quote = {
    symbol,
    name: catalog?.name || meta.shortName || meta.longName || symbol,
    sector: catalog?.sector || "NSE Equity",
    price: +meta.regularMarketPrice.toFixed(2),
    previousClose,
    change,
    changePercent,
    dayHigh:
      typeof meta.regularMarketDayHigh === "number"
        ? +meta.regularMarketDayHigh.toFixed(2)
        : null,
    dayLow:
      typeof meta.regularMarketDayLow === "number"
        ? +meta.regularMarketDayLow.toFixed(2)
        : null,
    fiftyTwoWeekHigh:
      typeof meta.fiftyTwoWeekHigh === "number"
        ? +meta.fiftyTwoWeekHigh.toFixed(2)
        : null,
    fiftyTwoWeekLow:
      typeof meta.fiftyTwoWeekLow === "number"
        ? +meta.fiftyTwoWeekLow.toFixed(2)
        : null,
    volume:
      typeof meta.regularMarketVolume === "number"
        ? meta.regularMarketVolume
        : null,
    currency: meta.currency || "INR",
    exchange: meta.exchangeName || "NSE",
    sparkline: validCloses.slice(-15),
    updatedAt: new Date().toISOString(),
  };

  quoteCache.set(symbol, { data: quote, expiresAt: now + QUOTE_TTL_MS });
  return quote;
}

async function getStockDetail(rawSymbol, requestedRange = "1mo") {
  const symbol = normalizeSymbol(rawSymbol);
  const rangeKey = RANGE_CONFIG[requestedRange] ? requestedRange : "1mo";
  const cacheKey = `${symbol}:${rangeKey}`;
  const now = Date.now();
  const cached = chartCache.get(cacheKey);
  if (cached && now < cached.expiresAt) {
    return cached.data;
  }

  const { range, interval } = RANGE_CONFIG[rangeKey];
  const yahooSymbol = resolveYahooSymbol(symbol);
  const [quote, chartResult] = await Promise.all([
    getQuote(symbol),
    fetchYahooChart(yahooSymbol, range, interval),
  ]);

  const history = buildPoints(chartResult);
  const rangeStart = history[0]?.price ?? quote.previousClose;
  const rangeChange = +(quote.price - rangeStart).toFixed(2);
  const rangeChangePercent =
    rangeStart > 0 ? +(((quote.price - rangeStart) / rangeStart) * 100).toFixed(2) : 0;

  const detail = {
    quote,
    range: rangeKey,
    rangeChange,
    rangeChangePercent,
    history,
  };

  chartCache.set(cacheKey, { data: detail, expiresAt: now + CHART_TTL_MS });
  return detail;
}

function isNseMarketOpen(date = new Date()) {
  // Compute current time in IST (UTC+5:30) without depending on host timezone
  const istMs = date.getTime() + 5.5 * 60 * 60 * 1000;
  const ist = new Date(istMs);
  const day = ist.getUTCDay(); // 0=Sun, 6=Sat
  if (day === 0 || day === 6) return false;
  const minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  return minutes >= 9 * 60 + 15 && minutes <= 15 * 60 + 30;
}

async function getMarketIndices() {
  const now = Date.now();
  if (indicesCache.data && now < indicesCache.expiresAt) {
    return {
      ...indicesCache.data,
      marketOpen: isNseMarketOpen(),
    };
  }

  const settled = await Promise.allSettled(
    INDIAN_INDICES.map(async (idx) => {
      const result = await fetchYahooChart(idx.yahooSymbol, "5d", "1d");
      const meta = result.meta;
      const points = buildPoints(result);
      const validCloses = points.map((p) => p.price);
      const { change, changePercent } = computeDailyDelta(meta, validCloses);
      return {
        id: idx.id,
        label: idx.label,
        price: +meta.regularMarketPrice.toFixed(2),
        change,
        changePercent,
      };
    })
  );

  const indices = settled
    .filter((r) => r.status === "fulfilled")
    .map((r) => r.value);

  const payload = {
    indices,
    marketOpen: isNseMarketOpen(),
    updatedAt: new Date().toISOString(),
  };

  if (indices.length > 0) {
    indicesCache = { data: payload, expiresAt: now + INDICES_TTL_MS };
  }
  return payload;
}

async function searchRemoteNse(query) {
  try {
    const res = await axios.get(
      `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(
        query
      )}&quotesCount=8&newsCount=0`,
      { headers: REQUEST_HEADERS, timeout: 4000 }
    );
    const quotes = res.data?.quotes || [];
    return quotes
      .filter((q) => q.symbol && q.symbol.endsWith(".NS") && q.quoteType === "EQUITY")
      .map((q) => ({
        symbol: q.symbol.replace(/\.NS$/i, ""),
        name: q.shortname || q.longname || q.symbol,
        sector: q.sector || "NSE Equity",
      }));
  } catch {
    return [];
  }
}

module.exports = {
  getQuote,
  getStockDetail,
  getMarketIndices,
  searchRemoteNse,
  isNseMarketOpen,
  computeDailyDelta,
};
