const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, ".env") });

const newsRoute = require("./routes/news");
const sentimentRoute = require("./routes/sentiment");
const stockRoute = require("./routes/stock");
const portfolioRoute = require("./routes/portfolio");
const aiRoute = require("./routes/ai");
const { SENTIMENT_MODEL, CHAT_MODEL } = require("./services/groq");

const app = express();

app.set("trust proxy", 1);
app.use(helmet());

const allowedOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : "*",
  })
);
app.use(express.json({ limit: "100kb" }));

const isTest = process.env.NODE_ENV === "test";

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: isTest ? 1000 : 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Please slow down and try again shortly." },
});

const aiLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: isTest ? 1000 : 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "AI rate limit reached. Please wait a few minutes before trying again." },
});

app.use("/api", apiLimiter);

// Health & uptime check (useful for Render health probes and cold-start detection)
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    uptimeSeconds: Math.round(process.uptime()),
    models: {
      sentiment: SENTIMENT_MODEL,
      copilot: CHAT_MODEL,
    },
    aiConfigured: Boolean(process.env.GROQ_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/news", newsRoute);
app.use("/api/sentiment", aiLimiter, sentimentRoute);
app.use("/api/ai", aiLimiter, aiRoute);
app.use("/api/stock", stockRoute);
app.use("/api/portfolio", portfolioRoute);

// 404 handler for unknown API routes
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API endpoint not found" });
});

// Centralized error handler
app.use((err, _req, res, _next) => {
  console.error("Unhandled server error:", err.message);
  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
});

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`StockPulse API running on port ${PORT}`);
  });
}

module.exports = app;
