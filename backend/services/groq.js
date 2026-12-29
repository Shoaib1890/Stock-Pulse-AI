const axios = require("axios");

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-oss-20b";
const SENTIMENT_MODEL = process.env.GROQ_MODEL || DEFAULT_MODEL;
const CHAT_MODEL = process.env.GROQ_CHAT_MODEL || process.env.GROQ_MODEL || DEFAULT_MODEL;

// Aggressive free-tier-friendly caching: 60 min for sentiment, 30 min for briefs & Copilot Q&A
const SENTIMENT_CACHE_TTL_MS = 60 * 60 * 1000;
const BRIEF_CACHE_TTL_MS = 30 * 60 * 1000;
const ASK_CACHE_TTL_MS = 30 * 60 * 1000;

const sentimentCache = new Map();
const briefCache = new Map();
const askCache = new Map();

function cacheKey(headline) {
  return String(headline).replace(/\s+/g, " ").trim().toLowerCase();
}

function getCachedSentiment(headline) {
  const key = cacheKey(headline);
  const entry = sentimentCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    sentimentCache.delete(key);
    return null;
  }
  return entry.value;
}

function setCachedSentiment(headline, value) {
  const key = cacheKey(headline);
  if (sentimentCache.size > 1500) {
    const oldestKey = sentimentCache.keys().next().value;
    sentimentCache.delete(oldestKey);
  }
  sentimentCache.set(key, {
    value,
    expires: Date.now() + SENTIMENT_CACHE_TTL_MS,
  });
}

function clearSentimentCache() {
  sentimentCache.clear();
}

function getCachedBrief(key) {
  const entry = briefCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    briefCache.delete(key);
    return null;
  }
  return entry.value;
}

function setCachedBrief(key, value) {
  if (briefCache.size > 100) {
    const oldestKey = briefCache.keys().next().value;
    briefCache.delete(oldestKey);
  }
  briefCache.set(key, { value, expires: Date.now() + BRIEF_CACHE_TTL_MS });
}

function getCachedAsk(key) {
  const entry = askCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    askCache.delete(key);
    return null;
  }
  return entry.value;
}

function setCachedAsk(key, value) {
  if (askCache.size > 150) {
    const oldestKey = askCache.keys().next().value;
    askCache.delete(oldestKey);
  }
  askCache.set(key, { value, expires: Date.now() + ASK_CACHE_TTL_MS });
}

// Zero-cost financial lexicon fallback when Groq free-tier quota is exhausted or unavailable
const BULLISH_TERMS = [
  "surge", "surges", "rally", "rallies", "jump", "jumps", "soar", "soars",
  "profit rises", "profit jumps", "beats", "record high", "order win", "wins",
  "bags order", "upgrade", "upgraded", "outperform", "buy rating", "dividend",
  "expands", "expansion", "strong growth", "boost", "boosts", "bullish",
  "acquisition", "partnership", "rebound", "gains", "climbs", "all-time high",
];

const BEARISH_TERMS = [
  "slump", "slumps", "plunge", "plunges", "crash", "tumble", "tumbles",
  "falls", "drops", "decline", "loss widens", "net loss", "downgrade",
  "downgraded", "underperform", "sell rating", "probe", "penalty", "fine",
  "ban", "bans", "crackdown", "layoff", "layoffs", "weak", "miss", "misses",
  "warning", "headwind", "headwinds", "bearish", "fraud", "default", "cut",
];

function scoreHeadlineLexicon(headline) {
  const lower = String(headline).toLowerCase();
  let bull = 0;
  let bear = 0;
  for (const term of BULLISH_TERMS) {
    if (lower.includes(term)) bull++;
  }
  for (const term of BEARISH_TERMS) {
    if (lower.includes(term)) bear++;
  }

  if (bull > bear) {
    return {
      headline,
      sentiment: "positive",
      confidence: Math.min(82, 66 + bull * 6),
      reason: "Positive market catalyst detected in headline (lexicon fallback).",
    };
  }
  if (bear > bull) {
    return {
      headline,
      sentiment: "negative",
      confidence: Math.min(82, 66 + bear * 6),
      reason: "Potential risk or negative pressure signaled in headline (lexicon fallback).",
    };
  }
  return {
    headline,
    sentiment: "neutral",
    confidence: 65,
    reason: "Informational market update without strong directional bias.",
  };
}

function retryDelayMs(err) {
  const msg = err.response?.data?.error?.message || err.message || "";
  const match = msg.match(/try again in ([\d.]+)\s*(ms|s)/i);
  if (!match) return 1200;
  const amount = Number(match[1]);
  return match[2].toLowerCase() === "ms" ? amount : amount * 1000;
}

async function withRetry(fn, attempts = 3) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const status = err.response?.status;
      const msg = err.response?.data?.error?.message || err.message;
      const retryable = status === 429 || /rate limit/i.test(msg);
      if (!retryable || i === attempts - 1) throw err;
      const wait = Math.min(retryDelayMs(err) + 150, 6000);
      await new Promise((r) => setTimeout(r, wait));
    }
  }
  throw lastErr;
}

function parseBatchPayload(aiText, count) {
  const greedy = aiText.match(/\{[\s\S]*\}/);
  const parsed = JSON.parse(greedy ? greedy[0] : aiText);
  const items = Array.isArray(parsed.items)
    ? parsed.items
    : Array.isArray(parsed.sentiment)
      ? parsed.sentiment
      : null;
  if (!items || items.length === 0) {
    throw new Error("No items in model JSON");
  }
  if (count && items.length !== count) {
    console.warn(`  ! Model returned ${items.length} item(s) for ${count} headline(s)`);
  }
  return items;
}

function normalizeSentimentItem(headline, parsed) {
  const raw = String(parsed?.sentiment || "neutral").toLowerCase().trim();
  const sentiment =
    raw === "positive" || raw === "bullish"
      ? "positive"
      : raw === "negative" || raw === "bearish"
        ? "negative"
        : "neutral";
  const rawConf = Number(parsed?.confidence);
  const confidence = Number.isFinite(rawConf)
    ? Math.max(50, Math.min(99, Math.round(rawConf)))
    : 70;
  return {
    headline,
    sentiment,
    confidence,
    reason: String(parsed?.reason || "").trim(),
  };
}

async function groqJsonChat(messages, maxCompletionTokens = 900) {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is not configured");
  }
  const body = {
    model: SENTIMENT_MODEL,
    messages,
    max_completion_tokens: maxCompletionTokens,
    temperature: 0.2,
    response_format: { type: "json_object" },
  };
  if (/gpt-oss/i.test(SENTIMENT_MODEL)) {
    body.reasoning_effort = "low";
  }

  const response = await axios.post(GROQ_URL, body, {
    headers: {
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      "Content-Type": "application/json",
    },
    timeout: 25000,
  });

  const message = response.data.choices?.[0]?.message;
  const aiText = String(message?.content || message?.reasoning || "").trim();
  if (!aiText) throw new Error("Empty model response");
  return aiText;
}

async function streamGroqChat({ messages, maxTokens = 550, temperature = 0.25, onDelta }) {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is not configured");
  }

  const body = {
    model: CHAT_MODEL,
    messages,
    max_completion_tokens: maxTokens,
    temperature,
    stream: true,
  };
  if (/gpt-oss/i.test(CHAT_MODEL)) {
    body.reasoning_effort = "low";
  }

  const response = await axios.post(GROQ_URL, body, {
    headers: {
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      "Content-Type": "application/json",
    },
    responseType: "stream",
    timeout: 30000,
  });

  return new Promise((resolve, reject) => {
    let buffer = "";
    let fullText = "";

    response.data.on("data", (chunk) => {
      buffer += chunk.toString("utf8");
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith("data:")) continue;
        const payload = trimmed.slice(5).trim();
        if (payload === "[DONE]") continue;
        try {
          const parsed = JSON.parse(payload);
          const delta = parsed.choices?.[0]?.delta?.content;
          if (delta) {
            fullText += delta;
            onDelta(delta);
          }
        } catch {
          // Ignore malformed keep-alive or partial SSE lines
        }
      }
    });

    response.data.on("end", () => resolve(fullText));
    response.data.on("error", reject);
  });
}

module.exports = {
  SENTIMENT_MODEL,
  CHAT_MODEL,
  cacheKey,
  getCachedSentiment,
  setCachedSentiment,
  clearSentimentCache,
  getCachedBrief,
  setCachedBrief,
  getCachedAsk,
  setCachedAsk,
  scoreHeadlineLexicon,
  withRetry,
  parseBatchPayload,
  normalizeSentimentItem,
  groqJsonChat,
  streamGroqChat,
};
