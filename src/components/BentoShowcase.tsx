import { useState, useMemo } from "react";
import {
  Area,
  AreaChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  YAxis,
} from "recharts";
import { formatDistanceToNow } from "date-fns";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Brain,
  Compass,
  ExternalLink,
  Maximize2,
  Send,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useStockDetail } from "@/hooks/useMarketData";
import SentimentIndicator from "@/components/SentimentIndicator";
import type {
  IndicesResponse,
  NewsItem,
  PortfolioHolding,
  SentimentAnalysis,
} from "@/types/market";

interface BentoShowcaseProps {
  indices?: IndicesResponse;
  loadingIndices: boolean;
  holdings: PortfolioHolding[];
  metrics: {
    totalValue: number;
    totalInvested: number;
    totalPnl: number;
    totalPnlPercent: number;
    dayPnl: number;
    dayPnlPercent: number;
    gainers: number;
    losers: number;
    sectorAllocation: { sector: string; value: number; percent: number }[];
  };
  latestNews: NewsItem[];
  loadingNews: boolean;
  newsTotal: number;
  sentiment: SentimentAnalysis | null;
  loadingSentiment: boolean;
  portfolioNewsCount: number;
  onAskQuestion: (question: string) => void;
  onSelectStock: (symbol: string) => void;
  onJumpToTab: (tab: string) => void;
  onStartTour: () => void;
  onEnableSentiment: () => void;
}

const DONUT_COLORS = [
  "#38bdf8",
  "#0284c7",
  "#22d3ee",
  "#0ea5e9",
  "#94a3b8",
  "#0369a1",
];

export function BentoShowcase({
  indices,
  loadingIndices,
  holdings,
  metrics,
  latestNews,
  loadingNews,
  newsTotal,
  sentiment,
  loadingSentiment,
  portfolioNewsCount,
  onAskQuestion,
  onSelectStock,
  onJumpToTab,
  onStartTour,
  onEnableSentiment,
}: BentoShowcaseProps) {
  const [spotlightQuery, setSpotlightQuery] = useState("");
  const chartSymbols = useMemo(
    () =>
      holdings.length > 0
        ? holdings.slice(0, 4).map((h) => h.symbol)
        : ["RELIANCE", "TCS", "HDFCBANK", "INFY"],
    [holdings]
  );
  const [activeChartSymbol, setActiveChartSymbol] = useState<string>(
    chartSymbols[0] || "RELIANCE"
  );

  const selectedChartSym = chartSymbols.includes(activeChartSymbol)
    ? activeChartSymbol
    : chartSymbols[0] || "RELIANCE";

  const chartQuery = useStockDetail(selectedChartSym, "1mo");
  const chartDetail = chartQuery.data;
  const chartUp = (chartDetail?.rangeChange ?? 0) >= 0;
  const chartStroke = chartUp ? "#10b981" : "#f43f5e";

  const dayUp = metrics.dayPnl >= 0;
  const totalUp = metrics.totalPnl >= 0;

  const handleSpotlightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = spotlightQuery.trim();
    if (!q) return;
    setSpotlightQuery("");
    onAskQuestion(q);
  };

  return (
    <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* TILE 1 (Cols 1-7, Row 1): Editorial Monument + Embedded AI Spotlight Bar */}
        <div className="lg:col-span-7 relative overflow-hidden rounded-[28px] bg-white/85 dark:bg-[#0F1620]/90 backdrop-blur-xl border border-sky-200/80 dark:border-sky-900/50 p-6 sm:p-8 shadow-[0_12px_40px_-14px_rgba(2,132,199,0.14)] flex flex-col justify-between gap-6">
          {/* Architectural dot grid + subtle ocean glow */}
          <div className="pointer-events-none absolute inset-0 bg-bento-dots opacity-50" />
          <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-sky-400/20 dark:bg-sky-500/15 blur-3xl" />

          <div className="relative space-y-5">
            {/* Top Meta Bar */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-sky-50/90 dark:bg-sky-950/70 border border-sky-200/90 dark:border-sky-800/80 text-sky-700 dark:text-sky-300">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    indices?.marketOpen
                      ? "bg-emerald-500 animate-pulse"
                      : "bg-sky-500"
                  }`}
                />
                NSE {indices?.marketOpen ? "LIVE SESSION" : "MARKET INTEL"} · 9 FEEDS
              </span>

              <button
                type="button"
                onClick={onStartTour}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
              >
                <Compass className="h-3.5 w-3.5" />
                15s guided tour
              </button>
            </div>

            {/* Oversized Mixed Editorial Headline (Sans + Instrument Serif Italic) */}
            <div className="space-y-2.5">
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-neutral-950 dark:text-white leading-[1.05]">
                Every tick on the NSE,{" "}
                <span className="font-serif italic font-normal text-[1.12em] bg-gradient-to-r from-sky-600 via-cyan-600 to-sky-500 dark:from-sky-400 dark:via-cyan-300 dark:to-sky-400 bg-clip-text text-transparent">
                  decoded in real time.
                </span>
              </h1>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 max-w-xl leading-relaxed">
                Live Indian equities, interactive 1D–1Y charts, deduplicated news across
                9 financial feeds, and a citation-backed Groq AI copilot.
              </p>
            </div>
          </div>

          {/* Embedded Interactive AI Spotlight Command Input */}
          <div className="relative space-y-3">
            <form
              onSubmit={handleSpotlightSubmit}
              className="flex items-center gap-2 p-1.5 pl-4 rounded-2xl bg-white dark:bg-[#090D12] border border-sky-200 dark:border-sky-800/70 shadow-sm focus-within:ring-2 focus-within:ring-sky-500/40 focus-within:border-sky-500 transition-all"
            >
              <Sparkles className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <input
                type="text"
                value={spotlightQuery}
                onChange={(e) => setSpotlightQuery(e.target.value)}
                placeholder="Ask AI anything… e.g. Why is RELIANCE or TCS in the news today?"
                className="flex-1 bg-transparent text-xs sm:text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none min-w-0 py-2"
              />
              <Button
                type="submit"
                size="sm"
                className="h-9 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-neutral-950 font-semibold shrink-0"
              >
                <span className="hidden sm:inline mr-1.5">Ask AI</span>
                <Send className="h-3.5 w-3.5" />
              </Button>
            </form>

            {/* Quick Interactive Launchers */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-neutral-400 mr-1">
                  Live charts:
                </span>
                {chartSymbols.map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => onSelectStock(sym)}
                    className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full bg-sky-50/90 dark:bg-sky-950/50 border border-sky-200/80 dark:border-sky-900 text-sky-800 dark:text-sky-300 hover:bg-sky-600 hover:text-white dark:hover:bg-sky-500 dark:hover:text-neutral-950 transition-colors"
                  >
                    {sym} ↗
                  </button>
                ))}
              </div>
              <span className="text-[11px] font-mono text-neutral-400">
                65+ NSE · {newsTotal || "200+"} articles
              </span>
            </div>
          </div>
        </div>

        {/* TILE 2 (Cols 8-12, Row 1): Live Interactive Recharts AreaChart Bento Tile */}
        <div className="lg:col-span-5 rounded-[28px] bg-white/90 dark:bg-[#0F1620]/95 backdrop-blur-xl border border-sky-200/80 dark:border-sky-900/50 p-5 sm:p-6 shadow-[0_12px_40px_-14px_rgba(2,132,199,0.14)] flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-base text-neutral-950 dark:text-white">
                  {selectedChartSym}
                </span>
                <Badge
                  variant="outline"
                  className="text-[10px] font-mono border-sky-200 dark:border-sky-900 text-sky-700 dark:text-sky-300 bg-sky-50/80 dark:bg-sky-950/50"
                >
                  1M LIVE
                </Badge>
              </div>
              <p className="text-[11px] text-neutral-400 truncate max-w-[200px] mt-0.5">
                {chartDetail?.quote.name || "Fetching live NSE chart…"}
              </p>
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={() => onSelectStock(selectedChartSym)}
              className="h-8 text-[11px] rounded-xl border-sky-200 dark:border-neutral-700 hover:border-sky-500 text-neutral-700 dark:text-neutral-200 shrink-0"
            >
              <Maximize2 className="h-3 w-3 mr-1.5 text-sky-600 dark:text-sky-400" />
              1D–1Y
            </Button>
          </div>

          {/* Live Price Readout */}
          {chartQuery.isLoading || !chartDetail ? (
            <div className="space-y-3">
              <Skeleton className="h-8 w-36" />
              <Skeleton className="h-36 w-full rounded-2xl" />
            </div>
          ) : (
            <>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-2xl sm:text-3xl font-bold font-mono text-neutral-950 dark:text-white">
                  ₹
                  {chartDetail.quote.price.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
                <span
                  className={`inline-flex items-center gap-0.5 text-xs font-mono font-semibold px-2 py-0.5 rounded-full ${
                    chartUp
                      ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400"
                      : "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400"
                  }`}
                >
                  {chartUp ? (
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  ) : (
                    <ArrowDownRight className="h-3.5 w-3.5" />
                  )}
                  {chartUp ? "+" : ""}
                  {chartDetail.rangeChangePercent.toFixed(2)}%
                </span>
              </div>

              {/* Embedded Real Live Recharts Area Graph */}
              <div className="h-36 w-full rounded-2xl bg-sky-50/40 dark:bg-[#090D12]/80 border border-sky-100/90 dark:border-neutral-800/80 px-2 py-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartDetail.history}>
                    <defs>
                      <linearGradient id="bentoChartFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={chartStroke} stopOpacity={0.32} />
                        <stop offset="95%" stopColor={chartStroke} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <YAxis domain={["auto", "auto"]} hide />
                    <Tooltip
                      formatter={(val: number) => [
                        `₹${val.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
                        selectedChartSym,
                      ]}
                      labelFormatter={(iso) =>
                        new Date(String(iso)).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })
                      }
                      contentStyle={{
                        backgroundColor: "#090D12",
                        border: "1px solid #1e293b",
                        borderRadius: "10px",
                        fontSize: "11px",
                        color: "#f8fafc",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="price"
                      stroke={chartStroke}
                      strokeWidth={2.2}
                      fill="url(#bentoChartFill)"
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </>
          )}

          {/* Switcher Pills inside Chart Tile */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {chartSymbols.map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => setActiveChartSymbol(sym)}
                className={`text-[11px] font-mono font-semibold px-2.5 py-1 rounded-lg transition-colors ${
                  selectedChartSym === sym
                    ? "bg-sky-600 dark:bg-sky-500 text-white dark:text-neutral-950 shadow-xs"
                    : "bg-sky-50/70 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 hover:text-sky-700 dark:hover:text-sky-300"
                }`}
              >
                {sym}
              </button>
            ))}
          </div>
        </div>

        {/* TILE 3 (Cols 1-4, Row 2): High-Contrast Matte Obsidian Portfolio Cockpit */}
        <div
          id="tour-portfolio"
          className="lg:col-span-4 rounded-[28px] bg-[#0B121B] text-white border border-sky-900/50 p-6 shadow-[0_16px_44px_-14px_rgba(9,13,18,0.45)] flex flex-col justify-between gap-4 relative overflow-hidden"
        >
          <div className="pointer-events-none absolute -bottom-16 -right-16 w-48 h-48 rounded-full bg-sky-500/15 blur-3xl" />

          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-sky-400 font-semibold">
                Portfolio Cockpit
              </p>
              <p className="text-xs text-neutral-400 mt-0.5">
                {holdings.length} NSE {holdings.length === 1 ? "holding" : "holdings"} · {metrics.gainers}↑ {metrics.losers}↓
              </p>
            </div>
            <button
              type="button"
              onClick={() => onJumpToTab("portfolio")}
              className="text-[11px] font-semibold text-sky-400 hover:text-sky-300 inline-flex items-center gap-1"
            >
              Manage <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="relative flex items-center justify-between gap-3">
            <div className="space-y-2">
              <div>
                <p className="text-[11px] text-neutral-400">Current Value</p>
                <p className="text-2xl sm:text-3xl font-bold font-mono text-white">
                  ₹
                  {metrics.totalValue.toLocaleString("en-IN", {
                    maximumFractionDigits: 0,
                  })}
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono">
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    dayUp ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {dayUp ? (
                    <TrendingUp className="h-3.5 w-3.5" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5" />
                  )}
                  {dayUp ? "+" : "-"}₹
                  {Math.abs(metrics.dayPnl).toLocaleString("en-IN", {
                    maximumFractionDigits: 0,
                  })}{" "}
                  ({dayUp ? "+" : ""}
                  {metrics.dayPnlPercent.toFixed(2)}%)
                </span>
              </div>
              <p className="text-[11px] font-mono text-neutral-400">
                Overall:{" "}
                <span className={totalUp ? "text-emerald-400" : "text-rose-400"}>
                  {totalUp ? "+" : "-"}₹
                  {Math.abs(metrics.totalPnl).toLocaleString("en-IN", {
                    maximumFractionDigits: 0,
                  })}{" "}
                  ({totalUp ? "+" : ""}
                  {metrics.totalPnlPercent.toFixed(1)}%)
                </span>
              </p>
            </div>

            {metrics.sectorAllocation.length > 0 && (
              <div className="w-24 h-24 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={metrics.sectorAllocation}
                      dataKey="value"
                      nameKey="sector"
                      innerRadius={26}
                      outerRadius={42}
                      paddingAngle={3}
                      strokeWidth={0}
                    >
                      {metrics.sectorAllocation.map((entry, idx) => (
                        <Cell
                          key={entry.sector}
                          fill={DONUT_COLORS[idx % DONUT_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: number) =>
                        `₹${val.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`
                      }
                      contentStyle={{
                        fontSize: "11px",
                        borderRadius: "8px",
                        border: "1px solid #1e293b",
                        backgroundColor: "#090D12",
                        color: "#f8fafc",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Sector Pills */}
          {metrics.sectorAllocation.length > 0 && (
            <div className="relative flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
              {metrics.sectorAllocation.slice(0, 3).map((s, idx) => (
                <span
                  key={s.sector}
                  className="inline-flex items-center gap-1.5 text-[10px] font-mono text-neutral-300 bg-white/5 px-2 py-0.5 rounded-full border border-white/10"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{
                      backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length],
                    }}
                  />
                  {s.sector} {s.percent}%
                </span>
              ))}
            </div>
          )}
        </div>

        {/* TILE 4 (Cols 5-8, Row 2): Benchmarks 2x2 Matrix + Portfolio AI Mood */}
        <div className="lg:col-span-4 rounded-[28px] bg-white/90 dark:bg-[#0F1620]/95 backdrop-blur-xl border border-sky-200/80 dark:border-sky-900/50 p-5 sm:p-6 shadow-[0_12px_40px_-14px_rgba(2,132,199,0.12)] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-mono uppercase tracking-wider text-sky-700 dark:text-sky-400 font-semibold">
              Indian Benchmarks
            </p>
            <span className="text-[11px] font-mono text-neutral-400">
              NSE · BSE
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {loadingIndices || !indices
              ? Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="rounded-2xl bg-sky-50/50 dark:bg-[#090D12] p-3 space-y-1.5"
                  >
                    <Skeleton className="h-3 w-14" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                ))
              : indices.indices.map((idx) => {
                  const up = idx.change >= 0;
                  return (
                    <div
                      key={idx.id}
                      className="rounded-2xl bg-sky-50/50 dark:bg-[#090D12]/80 border border-sky-100/90 dark:border-neutral-800 p-3"
                    >
                      <p className="text-[10px] font-mono font-semibold text-neutral-500 dark:text-neutral-400">
                        {idx.label}
                      </p>
                      <p className="text-sm font-bold font-mono text-neutral-950 dark:text-white mt-0.5">
                        {idx.price.toLocaleString("en-IN", {
                          maximumFractionDigits: 2,
                        })}
                      </p>
                      <span
                        className={`inline-flex items-center text-[11px] font-mono font-semibold ${
                          up
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {up ? "+" : ""}
                        {idx.changePercent.toFixed(2)}%
                      </span>
                    </div>
                  );
                })}
          </div>

          {/* Embedded AI Mood Compact Strip */}
          {loadingSentiment ? (
            <Skeleton className="h-14 w-full rounded-xl" />
          ) : sentiment ? (
            <SentimentIndicator
              sentiment={sentiment.overall}
              confidence={sentiment.confidence}
              counts={sentiment.counts}
            />
          ) : (
            <button
              type="button"
              disabled={portfolioNewsCount === 0}
              onClick={onEnableSentiment}
              className="w-full rounded-2xl border border-dashed border-sky-300/80 dark:border-sky-800/80 bg-sky-50/50 dark:bg-sky-950/30 hover:bg-sky-50 dark:hover:bg-sky-950/50 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs transition-colors disabled:opacity-50"
            >
              <span className="inline-flex items-center gap-2 font-medium text-sky-800 dark:text-sky-300">
                <Brain className="h-4 w-4" />
                Score Portfolio AI Mood
              </span>
              <span className="font-mono text-[11px] text-sky-600 dark:text-sky-400">
                {portfolioNewsCount} headlines →
              </span>
            </button>
          )}
        </div>

        {/* TILE 5 (Cols 9-12, Row 2): Live Breaking Market Wire */}
        <div className="lg:col-span-4 rounded-[28px] bg-white/90 dark:bg-[#0F1620]/95 backdrop-blur-xl border border-sky-200/80 dark:border-sky-900/50 p-5 sm:p-6 shadow-[0_12px_40px_-14px_rgba(2,132,199,0.12)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <p className="text-[11px] font-mono uppercase tracking-wider text-sky-700 dark:text-sky-400 font-semibold">
                Breaking Wire
              </p>
            </div>
            <button
              type="button"
              onClick={() => onJumpToTab("all-news")}
              className="text-[11px] font-semibold text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
            >
              All {newsTotal || "200+"} <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="space-y-2.5 flex-1">
            {loadingNews
              ? Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-xl" />
                ))
              : latestNews.slice(0, 3).map((article) => (
                  <a
                    key={article.id}
                    href={article.url || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block rounded-2xl bg-sky-50/40 dark:bg-[#090D12]/80 border border-sky-100/80 dark:border-neutral-800 hover:border-sky-400 dark:hover:border-sky-600 p-3 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 group-hover:text-sky-700 dark:group-hover:text-sky-400 line-clamp-2 leading-snug">
                        {article.title}
                      </p>
                      <ExternalLink className="h-3 w-3 text-neutral-400 shrink-0 mt-0.5" />
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1.5">
                      <span className="text-[10px] text-neutral-400">
                        {article.source}
                        {article.pubDate
                          ? ` · ${formatDistanceToNow(new Date(article.pubDate), { addSuffix: true })}`
                          : ""}
                      </span>
                      {article.stocks[0] && (
                        <span className="text-[10px] font-mono font-semibold text-sky-700 dark:text-sky-300 bg-sky-100/70 dark:bg-sky-950/70 px-1.5 py-0.5 rounded">
                          {article.stocks[0]}
                        </span>
                      )}
                    </div>
                  </a>
                ))}
          </div>
        </div>
      </div>
    </section>
  );
}
