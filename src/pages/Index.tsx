import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Brain,
  BriefcaseBusiness,
  ChevronDown,
  Compass,
  IndianRupee,
  LayoutGrid,
  Newspaper,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  TrendingDown,
  TrendingUp,
  WifiOff,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { analyzeSentiment } from "@/lib/api";
import { usePortfolio } from "@/hooks/usePortfolio";
import {
  useHealthCheck,
  useMarketIndices,
  useMarketNews,
  usePortfolioNews,
  usePortfolioSentiment,
  useTrendingStocks,
} from "@/hooks/useMarketData";
import { TickerMarquee } from "@/components/TickerMarquee";
import { BentoShowcase, type AppView } from "@/components/BentoShowcase";
import { TrendingStocksStrip } from "@/components/TrendingStocksStrip";
import { QuickTour, type TourStep } from "@/components/QuickTour";
import { ThemeToggle } from "@/components/ThemeToggle";
import { StockSearchCombobox } from "@/components/StockSearchCombobox";
import { StockDetailSheet } from "@/components/StockDetailSheet";
import { AiBriefCard } from "@/components/AiBriefCard";
import { AskCopilotDrawer } from "@/components/AskCopilotDrawer";
import NewsCard from "@/components/NewsCard";
import PortfolioStock from "@/components/PortfolioStock";
import SentimentIndicator from "@/components/SentimentIndicator";
import SentimentBreakdown from "@/components/SentimentBreakdown";
import type { NewsItem, SentimentSummaryItem } from "@/types/market";

const NAV_VIEWS: { id: AppView; label: string; icon: React.ElementType }[] = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "markets", label: "Markets", icon: Newspaper },
  { id: "portfolio", label: "Portfolio", icon: BriefcaseBusiness },
  { id: "ai", label: "AI Studio", icon: Brain },
];

const NewsSkeleton = () => (
  <div className="bg-white/90 dark:bg-[#0F1620] rounded-2xl border border-sky-200/60 dark:border-neutral-800 border-l-4 border-l-sky-200 dark:border-l-neutral-700 p-5 space-y-3">
    <Skeleton className="h-4 w-full" />
    <Skeleton className="h-4 w-4/5" />
    <Skeleton className="h-3 w-2/3" />
    <div className="flex justify-between">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-5 w-16 rounded-full" />
    </div>
  </div>
);

const EmptyState = ({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  action?: React.ReactNode;
}) => (
  <div className="col-span-full flex flex-col items-center justify-center py-14 text-center">
    <div className="w-14 h-14 rounded-2xl bg-sky-50 dark:bg-neutral-800 flex items-center justify-center mb-4">
      <Icon className="h-7 w-7 text-sky-500/70 dark:text-neutral-400" />
    </div>
    <p className="font-semibold text-neutral-700 dark:text-neutral-200 mb-1">
      {title}
    </p>
    <p className="text-sm text-neutral-400 max-w-xs">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

const Index = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { symbol: routeSymbol } = useParams<{ symbol?: string }>();

  // --- clean view navigation ---
  const [activeView, setActiveView] = useState<AppView>("overview");
  const [newsScope, setNewsScope] = useState<"all" | "portfolio">("all");
  const [sentimentEnabled, setSentimentEnabled] = useState(false);

  // --- overlays & filters ---
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(() =>
    routeSymbol ? routeSymbol.trim().toUpperCase() : null
  );
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [tourOpen, setTourOpen] = useState(false);

  // Sync direct /stock/:symbol route links with StockDetailSheet
  useEffect(() => {
    const clean = routeSymbol ? routeSymbol.trim().toUpperCase() : null;
    setSelectedSymbol(clean);
  }, [routeSymbol]);

  const openStock = (sym: string) => {
    const clean = sym.trim().toUpperCase();
    setSelectedSymbol(clean);
    navigate(`/stock/${encodeURIComponent(clean)}`);
  };

  const closeStock = () => {
    setSelectedSymbol(null);
    if (routeSymbol) navigate("/", { replace: true });
  };
  const [newsSearch, setNewsSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [onDemandScores, setOnDemandScores] = useState<
    Record<string, SentimentSummaryItem>
  >({});
  const [scoringHeadline, setScoringHeadline] = useState<string | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(newsSearch.trim()), 280);
    return () => clearTimeout(t);
  }, [newsSearch]);

  const navigateView = (view: AppView) => {
    setActiveView(view);
    if (view === "ai") setSentimentEnabled(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --- data hooks ---
  const healthQuery = useHealthCheck();
  const indicesQuery = useMarketIndices();
  const trendingQuery = useTrendingStocks(8);
  const portfolio = usePortfolio();

  const marketNewsQuery = useMarketNews({
    source: sourceFilter,
    q: debouncedSearch,
  });

  const portfolioNewsQuery = usePortfolioNews(portfolio.symbols);
  const portfolioNewsItems = useMemo(
    () => portfolioNewsQuery.data || [],
    [portfolioNewsQuery.data]
  );

  const portfolioHeadlines = useMemo(
    () => portfolioNewsItems.map((item) => item.title),
    [portfolioNewsItems]
  );

  const sentimentQuery = usePortfolioSentiment(
    portfolioHeadlines,
    sentimentEnabled || activeView === "ai"
  );

  const allNews = useMemo(
    () => marketNewsQuery.data?.pages.flatMap((p) => p.items) || [],
    [marketNewsQuery.data]
  );
  const newsTotal = marketNewsQuery.data?.pages[0]?.total ?? 0;
  const availableSources = marketNewsQuery.data?.pages[0]?.sources ?? [];

  const enrichWithSentiment = (item: NewsItem): NewsItem => {
    const key = item.title.trim().toLowerCase();
    const match = sentimentQuery.byHeadline.get(key) || onDemandScores[key];
    if (!match) return item;
    return {
      ...item,
      sentiment: match.sentiment,
      confidence: match.confidence,
      sentimentReason: match.reason,
    };
  };

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = marketNewsQuery;

  useEffect(() => {
    if (activeView !== "markets" || newsScope !== "all" || !hasNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 }
    );
    if (loadMoreRef.current) observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [activeView, newsScope, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleAddStock = async (symbol: string, quantity = 1) => {
    try {
      const quote = await portfolio.addHolding(symbol, quantity);
      toast({
        title: `${quote.symbol} added`,
        description: `${quote.name} · ₹${quote.price.toLocaleString("en-IN")}`,
      });
    } catch (err) {
      toast({
        title: "Could not add stock",
        description: (err as Error).message,
        variant: "destructive",
      });
    }
  };

  const handleRemoveStock = (symbol: string) => {
    portfolio.removeHolding(symbol);
    toast({
      title: "Removed",
      description: `${symbol} removed from your portfolio.`,
    });
  };

  const handleScoreSingleHeadline = async (headline: string) => {
    setScoringHeadline(headline);
    try {
      const results = await analyzeSentiment([headline]);
      if (results[0]) {
        setOnDemandScores((prev) => ({
          ...prev,
          [headline.trim().toLowerCase()]: results[0],
        }));
      }
    } catch (err) {
      toast({
        title: "AI scoring unavailable",
        description: (err as Error).message,
        variant: "destructive",
      });
    } finally {
      setScoringHeadline(null);
    }
  };

  const handleRefreshAll = async () => {
    await queryClient.invalidateQueries();
    toast({ title: "Refreshed", description: "Synced live NSE quotes & news feeds." });
  };

  const handleAskFromSpotlight = (question: string) => {
    setPendingQuestion(question);
    setCopilotOpen(true);
  };

  const tourSteps: TourStep[] = useMemo(
    () => [
      {
        targetId: "tour-spotlight",
        badge: "Step 1",
        title: "Ask AI Anything from the Bento Spotlight",
        description:
          "Type any question about Indian markets or your holdings directly here — StockPulse streams a grounded answer with clickable live source citations.",
        actionLabel: "Try Ask AI Copilot",
        onAction: () => setCopilotOpen(true),
      },
      {
        targetId: "tour-chart",
        badge: "Step 2",
        title: "Live NSE Interactive Charts (1D–1Y)",
        description:
          "Switch tickers right inside this tile or click 1D–1Y to open the full interactive Recharts drawer with 52-week range, shareable PNG cards, and stock-specific news.",
        actionLabel: "Open TCS 1D–1Y Drawer",
        onAction: () => openStock("TCS"),
      },
      {
        targetId: "tour-portfolio",
        badge: "Step 3",
        title: "Live Portfolio Cockpit & Sector Breakdown",
        description:
          "Tracks real NSE quotes, live Day's P&L, Total Return %, and sector allocation. Switch to the Portfolio view in the top pill bar to add or edit holdings.",
        actionLabel: "Go to Portfolio View",
        onAction: () => navigateView("portfolio"),
      },
      {
        targetId: "tour-wire",
        badge: "Step 4",
        title: "9 Financial Feeds & Dedicated AI Studio",
        description:
          "Click Markets for all 200+ searchable articles, or AI Studio for the SSE-streamed Daily Portfolio Brief and Groq sentiment scoring.",
        actionLabel: "Go to AI Studio",
        onAction: () => navigateView("ai"),
      },
    ],
    []
  );

  const apiOnline = healthQuery.isSuccess || marketNewsQuery.isSuccess;
  const apiOffline =
    !apiOnline &&
    (healthQuery.isError || (marketNewsQuery.isError && indicesQuery.isError));
  const isWakingUp = !apiOnline && !apiOffline;
  const isRefreshingAny =
    marketNewsQuery.isFetching ||
    portfolio.isRefreshingQuotes ||
    indicesQuery.isFetching;

  const { metrics } = portfolio;
  const dayPositive = metrics.dayPnl >= 0;
  const totalPositive = metrics.totalPnl >= 0;

  return (
    <div className="min-h-screen bg-fintech-canvas text-neutral-900 dark:text-neutral-100 flex flex-col">
      {/* Floating Dynamic-Island Glass Pill Navbar (True View Switcher) */}
      <header className="sticky top-3 z-40 px-4 sm:px-6 pointer-events-none">
        <nav className="pointer-events-auto max-w-4xl mx-auto rounded-full bg-white/85 dark:bg-[#0D141F]/90 backdrop-blur-xl border border-sky-200/80 dark:border-sky-900/60 shadow-[0_10px_34px_-10px_rgba(2,132,199,0.22)] dark:shadow-[0_12px_36px_-10px_rgba(0,0,0,0.7)] px-3 sm:px-4 py-1.5 flex items-center justify-between gap-2">
          {/* Brand Pill */}
          <button
            type="button"
            onClick={() => navigateView("overview")}
            className="flex items-center gap-2 pl-0.5 pr-1 shrink-0"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-sky-600 to-cyan-500 flex items-center justify-center shadow-sm">
              <BarChart3 className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="font-extrabold text-neutral-950 dark:text-white text-sm tracking-tight">
              StockPulse
            </span>
          </button>

          {/* Center Segmented View Switcher */}
          <div className="hidden md:flex items-center gap-0.5 bg-sky-50/90 dark:bg-neutral-900/90 rounded-full p-1 border border-sky-100 dark:border-neutral-800 text-xs font-semibold">
            {NAV_VIEWS.map((v) => {
              const active = activeView === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => navigateView(v.id)}
                  className={`px-3.5 py-1 rounded-full transition-all ${
                    active
                      ? "bg-sky-600 dark:bg-sky-500 text-white dark:text-neutral-950 shadow-xs"
                      : "text-neutral-600 dark:text-neutral-300 hover:text-sky-700 dark:hover:text-sky-400"
                  }`}
                >
                  {v.label}
                </button>
              );
            })}
          </div>

          {/* Right Pill Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (activeView !== "overview") navigateView("overview");
                setTimeout(() => setTourOpen(true), 120);
              }}
              className="h-7 px-2 rounded-full text-xs text-neutral-600 dark:text-neutral-300 hover:text-sky-700 dark:hover:text-sky-400"
              title="Take a 15-second guided tour"
            >
              <Compass className="h-3.5 w-3.5 sm:mr-1" />
              <span className="hidden sm:inline">Tour</span>
            </Button>

            <Button
              size="sm"
              onClick={() => setCopilotOpen(true)}
              className="h-7 px-3 rounded-full text-xs bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-neutral-950 font-semibold shadow-xs"
            >
              <Sparkles className="h-3 w-3 sm:mr-1.5" />
              <span className="hidden sm:inline">Ask AI</span>
            </Button>

            <div
              className="flex items-center gap-1 text-[11px] px-2 py-1 rounded-full bg-sky-50/90 dark:bg-neutral-900 border border-sky-100 dark:border-neutral-800"
              title={apiOffline ? "API Offline" : isWakingUp ? "Connecting" : "Live"}
            >
              {apiOffline ? (
                <WifiOff className="h-3 w-3 text-rose-500" />
              ) : isWakingUp ? (
                <RefreshCw className="h-3 w-3 text-sky-600 animate-spin" />
              ) : (
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              )}
              <span className="hidden lg:inline font-medium text-neutral-700 dark:text-neutral-300">
                {apiOffline ? "Off" : isWakingUp ? "Sync" : "Live"}
              </span>
            </div>

            <ThemeToggle />

            <Button
              variant="ghost"
              size="sm"
              onClick={handleRefreshAll}
              disabled={isRefreshingAny}
              className="h-7 w-7 p-0 rounded-full text-neutral-500 dark:text-neutral-400 hover:text-sky-600 dark:hover:text-sky-400"
              aria-label="Refresh market data"
              title="Refresh live quotes & news"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshingAny ? "animate-spin" : ""}`}
              />
            </Button>
          </div>
        </nav>

        {/* Mobile View Switcher Pills */}
        <div className="pointer-events-auto md:hidden mt-2 max-w-md mx-auto flex items-center justify-center gap-1 bg-white/85 dark:bg-[#0D141F]/90 backdrop-blur-xl rounded-full p-1 border border-sky-200/80 dark:border-sky-900/60 shadow-sm">
          {NAV_VIEWS.map((v) => {
            const active = activeView === v.id;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => navigateView(v.id)}
                className={`flex-1 py-1.5 rounded-full text-[11px] font-semibold transition-all ${
                  active
                    ? "bg-sky-600 dark:bg-sky-500 text-white dark:text-neutral-950"
                    : "text-neutral-600 dark:text-neutral-300"
                }`}
              >
                {v.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Live Scrolling NSE Ticker Ribbon */}
      <div className="mt-5">
        <TickerMarquee
          indices={indicesQuery.data}
          holdings={portfolio.holdings}
          onSelectStock={openStock}
        />
      </div>

      {/* Cold-start / Offline Notice Banner */}
      {apiOffline && (
        <div className="bg-sky-50 dark:bg-sky-950/40 border-b border-sky-200 dark:border-sky-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3 text-xs text-sky-900 dark:text-sky-200">
            <span>
              Market data server is waking up or unreachable. Free cloud instances can take 20–40 seconds on first visit.
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={handleRefreshAll}
              className="h-7 text-xs border-sky-300 dark:border-sky-700 shrink-0"
            >
              Retry Now
            </Button>
          </div>
        </div>
      )}

      {/* ACTIVE VIEW CONTENT (Clean, focused, zero duplication!) */}
      <main className="flex-1">
        {/* VIEW 1: OVERVIEW (Spacious 4-tile Bento — fits cleanly with breathing room) */}
        {activeView === "overview" && (
          <BentoShowcase
            indices={indicesQuery.data}
            holdings={portfolio.holdings}
            metrics={metrics}
            latestNews={allNews}
            loadingNews={marketNewsQuery.isLoading}
            newsTotal={newsTotal}
            onAskQuestion={handleAskFromSpotlight}
            onSelectStock={openStock}
            onNavigateView={navigateView}
            onStartTour={() => setTourOpen(true)}
          />
        )}

        {/* VIEW 2: MARKETS (Benchmarks + Trending + Dedicated News Explorer) */}
        {activeView === "markets" && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
            {/* Benchmarks Header Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {indicesQuery.isLoading || !indicesQuery.data
                ? Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-24 rounded-2xl" />
                  ))
                : indicesQuery.data.indices.map((idx) => {
                    const up = idx.change >= 0;
                    return (
                      <div
                        key={idx.id}
                        className="rounded-2xl bg-white/90 dark:bg-[#0F1620]/95 backdrop-blur-xl border border-sky-200/80 dark:border-sky-900/50 p-4 shadow-sm"
                      >
                        <p className="text-[11px] font-mono font-semibold text-neutral-500 dark:text-neutral-400">
                          {idx.label}
                        </p>
                        <p className="text-xl font-bold font-mono text-neutral-950 dark:text-white mt-1">
                          {idx.price.toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </p>
                        <span
                          className={`inline-flex items-center gap-0.5 text-xs font-mono font-semibold mt-1 ${
                            up
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {up ? (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowDownRight className="h-3.5 w-3.5" />
                          )}
                          {up ? "+" : ""}
                          {idx.changePercent.toFixed(2)}%
                        </span>
                      </div>
                    );
                  })}
            </div>

            {/* Trending in Today's News */}
            <TrendingStocksStrip
              items={trendingQuery.data?.trending || []}
              isLoading={trendingQuery.isLoading}
              onSelectStock={openStock}
              onAskWhy={(sym) =>
                handleAskFromSpotlight(
                  `Why is ${sym} trending in today's Indian market news?`
                )
              }
            />

            {/* News Controls Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="inline-flex bg-white/90 dark:bg-[#0F1620] p-1 rounded-xl border border-sky-200/70 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setNewsScope("all")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      newsScope === "all"
                        ? "bg-sky-600 dark:bg-sky-500 text-white dark:text-neutral-950"
                        : "text-neutral-600 dark:text-neutral-300"
                    }`}
                  >
                    All Market News ({newsTotal || allNews.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewsScope("portfolio")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      newsScope === "portfolio"
                        ? "bg-sky-600 dark:bg-sky-500 text-white dark:text-neutral-950"
                        : "text-neutral-600 dark:text-neutral-300"
                    }`}
                  >
                    My Holdings ({portfolioNewsItems.length})
                  </button>
                </div>
              </div>

              {newsScope === "all" && (
                <div className="relative w-full md:w-72">
                  <Search className="h-3.5 w-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    value={newsSearch}
                    onChange={(e) => setNewsSearch(e.target.value)}
                    placeholder="Filter headlines or tickers…"
                    className="pl-8 pr-8 h-9 text-xs bg-white/90 dark:bg-[#0F1620] border-sky-200/70 dark:border-neutral-800 rounded-xl"
                  />
                  {newsSearch && (
                    <button
                      type="button"
                      onClick={() => setNewsSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                      aria-label="Clear search"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Source Filter Pills */}
            {newsScope === "all" && availableSources.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {["all", ...availableSources].map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setSourceFilter(src)}
                    className={`text-xs px-2.5 py-1 rounded-full border font-medium transition-colors ${
                      sourceFilter === src
                        ? "bg-neutral-900 dark:bg-sky-500 text-white dark:text-neutral-950 border-neutral-900 dark:border-sky-500"
                        : "bg-white/90 dark:bg-[#0F1620] text-neutral-600 dark:text-neutral-300 border-sky-200/70 dark:border-neutral-800 hover:border-sky-500"
                    }`}
                  >
                    {src === "all" ? "All Sources" : src}
                  </button>
                ))}
              </div>
            )}

            {/* News Grid */}
            {newsScope === "all" ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {marketNewsQuery.isLoading ? (
                    Array.from({ length: 6 }).map((_, i) => <NewsSkeleton key={i} />)
                  ) : allNews.length === 0 ? (
                    <EmptyState
                      icon={AlertCircle}
                      title="No matching articles"
                      description="Try clearing your search or selecting another news source."
                      action={
                        (debouncedSearch || sourceFilter !== "all") && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setNewsSearch("");
                              setSourceFilter("all");
                            }}
                          >
                            Reset Filters
                          </Button>
                        )
                      }
                    />
                  ) : (
                    allNews.map((item) => (
                      <NewsCard
                        key={item.id}
                        news={enrichWithSentiment(item)}
                        showStocks
                        onSelectStock={openStock}
                        onAnalyzeHeadline={handleScoreSingleHeadline}
                        isAnalyzing={scoringHeadline === item.title}
                      />
                    ))
                  )}
                </div>

                {!marketNewsQuery.isLoading && (
                  <div
                    ref={loadMoreRef}
                    className="mt-6 flex flex-col items-center gap-3"
                  >
                    {marketNewsQuery.isFetchingNextPage && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                        {Array.from({ length: 4 }).map((_, i) => (
                          <NewsSkeleton key={`more-${i}`} />
                        ))}
                      </div>
                    )}
                    {marketNewsQuery.hasNextPage &&
                      !marketNewsQuery.isFetchingNextPage && (
                        <Button
                          variant="outline"
                          onClick={() => marketNewsQuery.fetchNextPage()}
                          className="rounded-xl border-sky-200 dark:border-neutral-700 hover:border-sky-500 bg-white/80 dark:bg-[#0F1620]"
                        >
                          <ChevronDown className="h-4 w-4 mr-1.5" />
                          Load more ({Math.max(0, newsTotal - allNews.length)}{" "}
                          remaining)
                        </Button>
                      )}
                  </div>
                )}
              </>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {portfolioNewsQuery.isLoading ? (
                  Array.from({ length: 4 }).map((_, i) => <NewsSkeleton key={i} />)
                ) : portfolio.holdings.length === 0 ? (
                  <EmptyState
                    icon={BriefcaseBusiness}
                    title="No portfolio stocks"
                    description="Add NSE stocks in the Portfolio view to filter relevant news here."
                    action={
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigateView("portfolio")}
                      >
                        Go to Portfolio
                      </Button>
                    }
                  />
                ) : portfolioNewsItems.length === 0 ? (
                  <EmptyState
                    icon={Newspaper}
                    title="No matching articles yet"
                    description="None of the latest RSS items directly mentioned your holdings."
                  />
                ) : (
                  portfolioNewsItems.map((item) => (
                    <NewsCard
                      key={item.id}
                      news={enrichWithSentiment(item)}
                      showStocks
                      onSelectStock={openStock}
                      onAnalyzeHeadline={handleScoreSingleHeadline}
                      isAnalyzing={scoringHeadline === item.title}
                    />
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* VIEW 3: PORTFOLIO (Watchlist Manager + Live Sparkline Cards) */}
        {activeView === "portfolio" && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Portfolio KPI Summary */}
              <div className="lg:col-span-7 rounded-[24px] bg-white/90 dark:bg-[#0F1620]/95 backdrop-blur-xl border border-sky-200/80 dark:border-sky-900/50 p-6 flex flex-col justify-between gap-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-bold text-lg text-neutral-950 dark:text-white">
                      My NSE Portfolio
                    </h2>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      Click any holding card for 1D–1Y live charts · Hover to edit quantity or avg price
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={portfolio.resetStarter}
                    className="h-8 text-xs text-neutral-500 hover:text-sky-600"
                  >
                    <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                    Reset Demo
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-sky-50/50 dark:bg-[#090D12] rounded-2xl p-4 border border-sky-100/90 dark:border-neutral-800">
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mb-1">
                      Current Value
                    </p>
                    <div className="flex items-center gap-1">
                      <IndianRupee className="h-4 w-4 text-neutral-700 dark:text-neutral-300" />
                      <span className="font-bold font-mono text-neutral-950 dark:text-white text-xl">
                        {metrics.totalValue.toLocaleString("en-IN", {
                          maximumFractionDigits: 0,
                        })}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-400 font-mono mt-1">
                      Invested ₹
                      {metrics.totalInvested.toLocaleString("en-IN", {
                        maximumFractionDigits: 0,
                      })}
                    </p>
                  </div>

                  <div
                    className={`rounded-2xl p-4 border ${
                      dayPositive
                        ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200/80 dark:border-emerald-900/60"
                        : "bg-rose-50/70 dark:bg-rose-950/30 border-rose-200/80 dark:border-rose-900/60"
                    }`}
                  >
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mb-1">
                      Today&apos;s P&amp;L
                    </p>
                    <div
                      className={`flex items-center gap-1 font-bold font-mono text-xl ${
                        dayPositive
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {dayPositive ? (
                        <TrendingUp className="h-4 w-4" />
                      ) : (
                        <TrendingDown className="h-4 w-4" />
                      )}
                      <span>
                        {dayPositive ? "+" : "-"}₹
                        {Math.abs(metrics.dayPnl).toLocaleString("en-IN", {
                          maximumFractionDigits: 0,
                        })}
                      </span>
                    </div>
                    <p
                      className={`text-[11px] font-mono mt-1 ${
                        dayPositive
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-500"
                      }`}
                    >
                      {dayPositive ? "+" : ""}
                      {metrics.dayPnlPercent.toFixed(2)}% today
                    </p>
                  </div>

                  <div className="bg-sky-50/50 dark:bg-[#090D12] rounded-2xl p-4 border border-sky-100/90 dark:border-neutral-800">
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mb-1">
                      Total Return
                    </p>
                    <span
                      className={`font-bold font-mono text-xl ${
                        totalPositive
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {totalPositive ? "+" : "-"}₹
                      {Math.abs(metrics.totalPnl).toLocaleString("en-IN", {
                        maximumFractionDigits: 0,
                      })}
                    </span>
                    <p
                      className={`text-[11px] font-mono mt-1 ${
                        totalPositive
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-500"
                      }`}
                    >
                      {totalPositive ? "+" : ""}
                      {metrics.totalPnlPercent.toFixed(2)}% overall
                    </p>
                  </div>
                </div>
              </div>

              {/* Search & Track NSE Stock */}
              <div className="lg:col-span-5">
                <StockSearchCombobox
                  trackedSymbols={portfolio.symbols}
                  addingSymbol={portfolio.addingSymbol}
                  onAddStock={handleAddStock}
                />
              </div>
            </div>

            {portfolio.holdings.length === 0 ? (
              <EmptyState
                icon={TrendingUp}
                title="Your portfolio is empty"
                description="Search any NSE ticker above to start tracking live prices, sparklines, and P&L."
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={portfolio.resetStarter}
                  >
                    Load Starter Watchlist
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {portfolio.holdings.map((stock) => (
                  <PortfolioStock
                    key={stock.symbol}
                    stock={stock}
                    onSelect={() => openStock(stock.symbol)}
                    onRemove={() => handleRemoveStock(stock.symbol)}
                    onUpdate={(patch) =>
                      portfolio.updateHolding(stock.symbol, patch)
                    }
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* VIEW 4: AI STUDIO (Streamed Daily Brief + Structured Sentiment Breakdown) */}
        {activeView === "ai" && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
            <AiBriefCard
              holdings={portfolio.holdings}
              headlines={portfolioNewsItems.length > 0 ? portfolioNewsItems : allNews}
              onOpenCopilot={() => setCopilotOpen(true)}
            />

            <div className="rounded-[24px] bg-white/90 dark:bg-[#0F1620]/95 backdrop-blur-xl border border-sky-200/80 dark:border-sky-900/50 p-6 space-y-5 shadow-sm">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Brain className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                    <h2 className="font-bold text-neutral-950 dark:text-white">
                      Portfolio AI Sentiment Analysis
                    </h2>
                  </div>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                    {portfolioNewsQuery.isLoading || sentimentQuery.isLoading
                      ? "Scoring portfolio headlines with Groq…"
                      : sentimentQuery.analysis
                        ? `${sentimentQuery.analysis.summary.length} headlines analyzed · ${
                            healthQuery.data?.models.sentiment || "Groq AI"
                          } (60m cached)`
                        : "Track NSE holdings to see headline-level AI sentiment"}
                  </p>
                </div>

                {sentimentQuery.analysis && (
                  <div className="w-full sm:w-80">
                    <SentimentIndicator
                      sentiment={sentimentQuery.analysis.overall}
                      confidence={sentimentQuery.analysis.confidence}
                      counts={sentimentQuery.analysis.counts}
                    />
                  </div>
                )}
              </div>

              <SentimentBreakdown
                items={sentimentQuery.analysis?.summary ?? []}
                loading={portfolioNewsQuery.isLoading || sentimentQuery.isLoading}
              />

              {!portfolioNewsQuery.isLoading &&
                !sentimentQuery.isLoading &&
                (!sentimentQuery.analysis ||
                  sentimentQuery.analysis.summary.length === 0) && (
                  <EmptyState
                    icon={Brain}
                    title="No sentiment data yet"
                    description="Add NSE stocks with recent headlines to see structured AI sentiment and rationales."
                  />
                )}
            </div>
          </div>
        )}
      </main>

      {/* Optional 4-step Guided Tour */}
      <QuickTour
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        steps={tourSteps}
      />

      {/* Slide-over Drawers */}
      <StockDetailSheet
        symbol={selectedSymbol}
        onClose={closeStock}
        isTracked={
          selectedSymbol ? portfolio.symbols.includes(selectedSymbol) : false
        }
        onAddStock={(sym) => handleAddStock(sym, 1)}
        onRemoveStock={handleRemoveStock}
        onAskAboutStock={(sym) =>
          handleAskFromSpotlight(
            `Why is ${sym} moving in today's Indian market news?`
          )
        }
      />

      <AskCopilotDrawer
        open={copilotOpen}
        onOpenChange={setCopilotOpen}
        portfolioSymbols={portfolio.symbols}
        onSelectStock={openStock}
        pendingQuestion={pendingQuestion}
        onConsumePendingQuestion={() => setPendingQuestion(null)}
      />

      {/* Footer */}
      <footer className="mt-8 border-t border-sky-200/70 dark:border-neutral-800 bg-white/70 dark:bg-[#0B0E11]/90 backdrop-blur-md py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
          <span>
            © {new Date().getFullYear()} StockPulse India · Live NSE Intelligence &amp; AI Copilot
          </span>
          <span>
            Quotes: NSE via Yahoo Finance · News: ET, Moneycontrol, Mint, NDTV Profit · AI: Groq
          </span>
        </div>
      </footer>
    </div>
  );
};

export default Index;
