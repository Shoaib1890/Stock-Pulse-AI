const express = require("express");
const { z } = require("zod");
const {
  cacheKey,
  getCachedSentiment,
  setCachedSentiment,
  scoreHeadlineLexicon,
  withRetry,
  parseBatchPayload,
  normalizeSentimentItem,
  groqJsonChat,
} = require("../services/groq");

const router = express.Router();
const BATCH_SIZE = 8;

const sentimentRequestSchema = z.object({
  headlines: z
    .array(z.string().trim().min(3).max(300))
    .min(1, "At least one headline is required")
    .max(20, "Maximum 20 headlines per request"),
});

const SYSTEM_PROMPT = `You are an Indian equity sentiment engine.
Return ONLY valid JSON:
{"items":[{"sentiment":"positive","confidence":85,"reason":"short reason"}]}
Rules:
- One object per headline in exact order.
- sentiment: positive, negative, or neutral.
- confidence: integer 60-98.
- reason: concise, under 15 words.`;

async function analyzeBatch(headlines) {
  const numbered = headlines.map((h, i) => `${i + 1}. ${h}`).join("\n");
  const aiText = await withRetry(() =>
    groqJsonChat(
      [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `Headlines:\n${numbered}` },
      ],
      900
    )
  );
  const items = parseBatchPayload(aiText, headlines.length);
  return headlines.map((headline, i) => normalizeSentimentItem(headline, items[i]));
}

router.post("/", async (req, res) => {
  const parsed = sentimentRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "Invalid headlines payload",
      details: parsed.error.flatten().fieldErrors,
    });
  }

  const unique = [];
  const seen = new Set();
  for (const headline of parsed.data.headlines) {
    const key = cacheKey(headline);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(headline);
  }

  try {
    const pending = [];
    const resultsByKey = new Map();

    for (const headline of unique) {
      const cached = getCachedSentiment(headline);
      if (cached) {
        resultsByKey.set(cacheKey(headline), cached);
      } else {
        pending.push(headline);
      }
    }

    let usedFallback = false;

    for (let i = 0; i < pending.length; i += BATCH_SIZE) {
      const chunk = pending.slice(i, i + BATCH_SIZE);
      try {
        const analyzed = await analyzeBatch(chunk);
        analyzed.forEach((item) => {
          setCachedSentiment(item.headline, item);
          resultsByKey.set(cacheKey(item.headline), item);
        });
      } catch (err) {
        const msg = err.response?.data?.error?.message || err.message;
        console.warn(`Sentiment batch fallback to lexicon: ${msg}`);
        usedFallback = true;
        chunk.forEach((headline) => {
          resultsByKey.set(cacheKey(headline), scoreHeadlineLexicon(headline));
        });
      }
    }

    const results = unique.map(
      (headline) =>
        resultsByKey.get(cacheKey(headline)) || scoreHeadlineLexicon(headline)
    );

    res.json({
      sentiment: results,
      engine: usedFallback ? "lexicon-fallback" : "groq",
      cachedCount: unique.length - pending.length,
    });
  } catch (error) {
    console.error("Sentiment route error:", error.message);
    res.status(500).json({ error: "Sentiment analysis failed" });
  }
});

module.exports = router;
