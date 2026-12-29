const express = require("express");
const { z } = require("zod");
const { fetchAllNews } = require("./news");
const { detectStocks, normalizeSymbol } = require("../data/nseStocks");
const {
  streamGroqChat,
  getCachedBrief,
  setCachedBrief,
  getCachedAsk,
  setCachedAsk,
  scoreHeadlineLexicon,
} = require("../services/groq");

const router = express.Router();

const briefSchema = z.object({
  portfolio: z
    .array(
      z.object({
        symbol: z.string().trim().min(1).max(20),
        changePercent: z.number().optional(),
        price: z.number().optional(),
      })
    )
    .max(30)
    .default([]),
  headlines: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(300),
        source: z.string().trim().max(60).optional(),
        stocks: z.array(z.string()).optional(),
      })
    )
    .max(20)
    .default([]),
});

const askSchema = z.object({
  question: z.string().trim().min(3, "Question is too short").max(400),
  portfolio: z.array(z.string().trim().max(20)).max(30).default([]),
});

function initSse(res) {
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();
}

function sendEvent(res, event, payload) {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

function streamTextChunks(res, text) {
  const words = text.split(/(\s+)/);
  for (let i = 0; i < words.length; i += 4) {
    sendEvent(res, "delta", { text: words.slice(i, i + 4).join("") });
  }
}

function buildFallbackBrief(portfolio, headlines) {
  const scored = headlines.slice(0, 8).map((h, i) => ({
    ...h,
    idx: i + 1,
    score: scoreHeadlineLexicon(h.title),
  }));
  const bull = scored.filter((s) => s.score.sentiment === "positive");
  const bear = scored.filter((s) => s.score.sentiment === "negative");
  const tone =
    bull.length > bear.length
      ? "constructively tilted"
      : bear.length > bull.length
        ? "cautious"
        : "mixed to steady";

  const tracked =
    portfolio.length > 0
      ? portfolio.map((p) => p.symbol).join(", ")
      : "NIFTY 50 equities";

  const catalysts = (bull.length > 0 ? bull : scored)
    .slice(0, 3)
    .map((h) => `- ${h.title} [${h.idx}]`)
    .join("\n");

  const risks = (bear.length > 0 ? bear : scored.slice(3))
    .slice(0, 2)
    .map((h) => `- ${h.title} [${h.idx}]`)
    .join("\n");

  return [
    `**Market Pulse** — Live Indian financial feeds for ${tracked} look ${tone} across ${scored.length} recent headlines (${bull.length} positive, ${bear.length} cautious).`,
    "",
    "**Key Catalysts**",
    catalysts || "- Monitoring live corporate and sector updates across active feeds.",
    "",
    "**Risks to Watch**",
    risks || "- Watch intraday volatility and macro policy headlines across NSE sectors.",
  ].join("\n");
}

function buildFallbackAnswer(question, sources) {
  if (!sources || sources.length === 0) {
    return "No recent headlines in the live Indian financial feeds directly matched your question.";
  }
  const bullets = sources
    .slice(0, 4)
    .map((s) => `• ${s.title} (${s.source}) [${s.index}]`)
    .join("\n");
  return `Here are the most relevant live headlines matching "${question}":\n\n${bullets}\n\nClick any cited source below to read the full report.`;
}

function rankRelevantArticles(articles, question, portfolioSymbols) {
  const qLower = question.toLowerCase();
  const questionSymbols = new Set(detectStocks(question));
  const portfolioSet = new Set(portfolioSymbols.map(normalizeSymbol));

  const tokens = qLower
    .replace(/[^a-z0-9\s&]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !["what", "when", "where", "which", "about", "today", "stock", "stocks", "news", "market", "india", "indian", "should", "there"].includes(t));

  const scored = articles.map((article) => {
    const text = `${article.title} ${article.summary}`.toLowerCase();
    let score = 0;

    for (const sym of article.stocks || []) {
      if (questionSymbols.has(sym)) score += 12;
      if (portfolioSet.has(sym)) score += 4;
    }

    for (const token of tokens) {
      if (article.title.toLowerCase().includes(token)) score += 5;
      else if (text.includes(token)) score += 2;
    }

    return { article, score };
  });

  const matched = scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((s) => s.article);

  // Fallback to newest headlines if the question is broad (e.g. "What's happening in Indian markets today?")
  return matched.length > 0 ? matched : articles.slice(0, 8);
}

// POST /api/ai/brief — Streamed executive daily brief for user's portfolio
router.post("/brief", async (req, res) => {
  const parsed = briefSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid brief request" });
  }

  initSse(res);

  try {
    let { portfolio, headlines } = parsed.data;
    if (headlines.length === 0) {
      const liveNews = await fetchAllNews();
      headlines = liveNews.slice(0, 12).map((n) => ({
        title: n.title,
        source: n.source,
        stocks: n.stocks,
      }));
    }

    const briefKey = [
      portfolio
        .map((s) => s.symbol.toUpperCase())
        .sort()
        .join(","),
      headlines
        .slice(0, 8)
        .map((h) => h.title.trim().toLowerCase())
        .join("|"),
    ].join("::");

    const cachedBrief = getCachedBrief(briefKey);
    if (cachedBrief) {
      streamTextChunks(res, cachedBrief);
      sendEvent(res, "done", { ok: true, cached: true });
      return res.end();
    }

    const holdingsSummary =
      portfolio.length > 0
        ? portfolio
            .map(
              (s) =>
                `${s.symbol}${
                  typeof s.price === "number" ? ` (₹${s.price}` : ""
                }${
                  typeof s.changePercent === "number"
                    ? `, ${s.changePercent >= 0 ? "+" : ""}${s.changePercent.toFixed(2)}%)`
                    : typeof s.price === "number"
                      ? ")"
                      : ""
                }`
            )
            .join(", ")
        : "Broad Indian equity market (NIFTY 50)";

    const newsBlock = headlines
      .slice(0, 10)
      .map(
        (h, i) =>
          `[${i + 1}] ${h.title} (${h.source || "News"}${
            h.stocks?.length ? ` · ${h.stocks.join(", ")}` : ""
          })`
      )
      .join("\n");

    const systemPrompt = `You are StockPulse AI, an Indian equity research analyst.
Write a crisp daily brief grounded ONLY in the provided headlines and portfolio prices.
Format using exactly three short sections with bold headings:
**Market Pulse** — 1-2 sentences on overall tone.
**Key Catalysts** — 2-3 bullet points citing specific tickers/headlines (e.g. [1], [3]).
**Risks to Watch** — 1-2 bullet points on headwinds or caution areas.
Rules: Stay under 160 words. Never give buy/sell advice. Do not invent facts.`;

    const userPrompt = `Tracked holdings: ${holdingsSummary}\n\nLatest headlines:\n${newsBlock}`;

    let fullText = "";
    try {
      fullText = await streamGroqChat({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        maxTokens: 450,
        temperature: 0.25,
        onDelta: (delta) => sendEvent(res, "delta", { text: delta }),
      });
    } catch (llmErr) {
      console.warn(`AI brief falling back to live extractive brief: ${llmErr.message}`);
      fullText = buildFallbackBrief(portfolio, headlines);
      streamTextChunks(res, fullText);
    }

    if (fullText.trim()) {
      setCachedBrief(briefKey, fullText);
    }

    sendEvent(res, "done", { ok: true, cached: false });
    res.end();
  } catch (err) {
    console.error("AI brief error:", err.message);
    sendEvent(res, "error", {
      message: "Could not generate AI brief right now. Please try again.",
    });
    res.end();
  }
});

// POST /api/ai/ask — Streamed news-grounded Q&A copilot with citations
router.post("/ask", async (req, res) => {
  const parsed = askSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Please ask a question (3-400 characters)" });
  }

  initSse(res);

  try {
    const { question, portfolio } = parsed.data;
    const allNews = await fetchAllNews();
    const relevant = rankRelevantArticles(allNews, question, portfolio);

    const sources = relevant.map((n, i) => ({
      index: i + 1,
      id: n.id,
      title: n.title,
      source: n.source,
      url: n.url,
      stocks: n.stocks,
    }));

    sendEvent(res, "sources", { sources });

    // Cache identical normalized questions against the same top source set (protects free tier on viral traffic)
    const askKey = [
      question.toLowerCase().replace(/\s+/g, " ").trim(),
      sources
        .slice(0, 4)
        .map((s) => s.id)
        .join("|"),
    ].join("::");

    const cachedAnswer = getCachedAsk(askKey);
    if (cachedAnswer) {
      streamTextChunks(res, cachedAnswer);
      sendEvent(res, "done", { ok: true, cached: true });
      return res.end();
    }

    const contextBlock = relevant
      .map(
        (n, i) =>
          `[${i + 1}] ${n.title} — ${n.summary || "No summary"} (Source: ${n.source}${
            n.stocks?.length ? `, Tickers: ${n.stocks.join(", ")}` : ""
          })`
      )
      .join("\n");

    const systemPrompt = `You are StockPulse Copilot, an AI assistant for Indian stock market investors.
Answer the user's question using ONLY the live market news articles provided below.
Cite supporting articles inline using bracket numbers like [1] or [2].
If the provided news does not cover the user's question, clearly state that no recent headlines in the live feed mention it.
Be concise (under 150 words), factual, and neutral. Never give direct buy/sell financial advice.`;

    const userPrompt = `User's watchlist: ${
      portfolio.length ? portfolio.join(", ") : "None"
    }\n\nLive news context:\n${contextBlock}\n\nQuestion: ${question}`;

    let fullAnswer = "";
    try {
      fullAnswer = await streamGroqChat({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        maxTokens: 450,
        temperature: 0.2,
        onDelta: (delta) => sendEvent(res, "delta", { text: delta }),
      });
    } catch (llmErr) {
      console.warn(`AI ask falling back to extractive live summary: ${llmErr.message}`);
      fullAnswer = buildFallbackAnswer(question, sources);
      streamTextChunks(res, fullAnswer);
    }

    if (fullAnswer.trim()) {
      setCachedAsk(askKey, fullAnswer);
    }

    sendEvent(res, "done", { ok: true, cached: false });
    res.end();
  } catch (err) {
    console.error("AI ask error:", err.message);
    sendEvent(res, "error", {
      message: "StockPulse Copilot is temporarily unavailable. Please try again.",
    });
    res.end();
  }
});

module.exports = router;
module.exports.rankRelevantArticles = rankRelevantArticles;
