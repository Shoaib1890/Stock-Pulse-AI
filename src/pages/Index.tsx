import { useState, useEffect, useRef, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  BarChart3,
  Brain,
  BriefcaseBusiness,
  ChevronDown,
  Compass,
  IndianRupee,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
} from "@/hooks/useMarketData";
import { HeroSection } from "@/components/HeroSection";
import { QuickTour, type TourStep } from "@/components/QuickTour";
import { ThemeToggle } from "@/components/ThemeToggle";
import { StockSearchCombobox } from "@/components/StockSearchCombobox";
import { PortfolioAllocationChart } from "@/components/PortfolioAllocationChart";
import { StockDetailSheet } from "@/components/StockDetailSheet";
import { AiBriefCard } from "@/components/AiBriefCard";
import { AskCopilotDrawer } from "@/components/AskCopilotDrawer";
import NewsCard from "@/components/NewsCard";
import PortfolioStock from "@/components/PortfolioStock";
import SentimentIndicator from "@/components/SentimentIndicator";
import SentimentBreakdown from "@/components/SentimentBreakdown";
import type { NewsItem, SentimentSummaryItem } from "@/types/market";

const NewsSkeleton = () => (
  <div className="bg-white dark:bg-[#11161C] rounded-xl border border-neutral-200 dark:border-neutral-800 border-l-4 border-l-neutral-200 dark:border-l-neutral-700 p-5 space-y-3">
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
    <div className="w-14 h-14 rounded-2xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mb-4">
      <Icon className="h-7 w-7 text-neutral-400" />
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

  // --- interactive UI state ---
  const [activeTab, setActiveTab] = useState("all-news");
  const [sentimentEnabled, setSentimentEnabled] = useState(false);
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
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

  // --- data hooks ---
  const healthQuery = useHealthCheck();
  const indicesQuery = useMarketIndices();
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
    sentimentEnabled || activeTab === "ai-sentiment"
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
    if (!hasNextPage) return;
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
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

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

  const scrollToWorkspace = (targetTab?: string) => {
    if (targetTab) {
      setActiveTab(targetTab);
      if (targetTab === "ai-sentiment") setSentimentEnabled(true);
    }
    document
      .getElementById("workspace")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const tourSteps: TourStep[] = useMemo(
    () => [
      {
        targetId: "tour-portfolio",
        badge: "Step 1",
        title: "Live NSE Portfolio & Sector Breakdown",
        description:
          "Tracks real-time NSE quotes (auto-refreshed via TanStack Query), live Day's P&L, Total Return %, a Recharts sector allocation donut, and on-demand portfolio AI mood.",
      },
      {
        targetId: "tour-search",
        badge: "Step 2",
        title: "Search 65+ NSE Equities & Add Holdings",
        description:
          "Search by ticker or company name with instant autocomplete (plus Yahoo NSE fallback), set share quantity, or one-click add popular NIFTY stocks.",
      },
      {
        targetId: "tour-ai-brief",
        badge: "Step 3",
        title: "SSE-Streamed AI Brief & RAG Copilot",
        description:
          "Stream an executive daily portfolio brief or ask free-form questions grounded in live RSS headlines with clickable inline [1] source citations.",
        actionLabel: "Open Ask AI Copilot",
        onAction: () => setCopilotOpen(true),
      },
      {
        targetId: "tour-workspace-tabs",
        badge: "Step 4",
        title: "9 Financial Feeds, 1D–1Y Charts & Sentiment",
        description:
          "Browse 200+ deduplicated Indian market articles, click any ticker badge or portfolio card for interactive 1D–1Y Recharts charts, and view batched Groq sentiment.",
        actionLabel: "Preview TCS 1D–1Y Live Chart",
        onAction: () => setSelectedSymbol("TCS"),
      },
    ],
    []
  );

  return (
    <div className="min-h-screen bg-fintech-canvas text-neutral-900 dark:text-neutral-100 flex flex-col">
      {/* Clean Public SaaS Navbar */}
      <nav className="sticky top-0 z-30 bg-white/80 dark:bg-[#0B0E11]/90 backdrop-blur-md border-b border-sky-200/70 dark:border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-3">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-600 to-emerald-500 flex items-center justify-center shadow-sm">
                  <BarChart3 className="h-4 w-4 text-white" />
                </div>
                <span className="font-extrabold text-neutral-950 dark:text-white text-base tracking-tight">
                  StockPulse
                </span>
                <Badge
                  variant="outline"
                  className="text-[10px] font-mono border-sky-200 dark:border-emerald-800 text-sky-700 dark:text-emerald-300 bg-sky-50 dark:bg-emerald-950/60 font-semibold"
                >
                  INDIA
                </Badge>
              </div>

              <div className="hidden md:flex items-center gap-1 text-sm font-medium text-neutral-600 dark:text-neutral-300">
                <button
                  type="button"
                  onClick={() => scrollToWorkspace("all-news")}
                  className="px-3 py-1.5 rounded-lg hover:bg-sky-50 dark:hover:bg-neutral-800/80 hover:text-neutral-950 dark:hover:text-white transition-colors"
                >
                  Markets
                </button>
                <button
                  type="button"
                  onClick={() => scrollToWorkspace("portfolio")}
                  className="px-3 py-1.5 rounded-lg hover:bg-sky-50 dark:hover:bg-neutral-800/80 hover:text-neutral-950 dark:hover:text-white transition-colors"
                >
                  Portfolio
                </button>
                <button
                  type="button"
                  onClick={() => scrollToWorkspace("ai-sentiment")}
                  className="px-3 py-1.5 rounded-lg hover:bg-sky-50 dark:hover:bg-neutral-800/80 hover:text-neutral-950 dark:hover:text-white transition-colors"
                >
                  AI Sentiment
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setTourOpen(true)}
                className="h-8 text-xs text-neutral-600 dark:text-neutral-300 hover:text-emerald-700 dark:hover:text-emerald-400"
                title="Take a 15-second guided tour"
              >
                <Compass className="h-3.5 w-3.5 sm:mr-1.5" />
                <span className="hidden sm:inline">Tour</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setCopilotOpen(true)}
                className="h-8 text-xs border-sky-200 dark:border-emerald-800/80 bg-white/90 dark:bg-emerald-950/40 text-neutral-800 dark:text-emerald-300 hover:bg-sky-50 dark:hover:bg-emerald-950/80 font-semibold"
              >
                <Sparkles className="h-3.5 w-3.5 sm:mr-1.5 text-emerald-600 dark:text-emerald-400" />
                <span className="hidden sm:inline">Ask AI</span>
              </Button>

              <div className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-white/80 dark:bg-neutral-900 border border-sky-200/70 dark:border-neutral-800">
                {apiOffline ? (
                  <>
                    <WifiOff className="h-3 w-3 text-rose-500" />
                    <span className="text-rose-500 font-medium hidden sm:inline">
                      Offline
                    </span>
                  </>
                ) : isWakingUp ? (
                  <>
                    <RefreshCw className="h-3 w-3 text-sky-600 animate-spin" />
                    <span className="text-sky-700 dark:text-emerald-400 font-medium hidden sm:inline">
                      Connecting
                    </span>
                  </>
                ) : (
                  <>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-neutral-700 dark:text-neutral-300 font-medium hidden sm:inline">
                      Live
                    </span>
                  </>
                )}
              </div>

              <ThemeToggle />

              <Button
                variant="ghost"
                size="sm"
                onClick={handleRefreshAll}
                disabled={isRefreshingAny}
                className="h-8 w-8 p-0 text-neutral-500 dark:text-neutral-400 hover:text-sky-600 dark:hover:text-emerald-400"
                aria-label="Refresh market data"
                title="Refresh live quotes & news"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isRefreshingAny ? "animate-spin" : ""}`}
                />
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Cold-start / Offline Notice Banner */}
      {apiOffline && (
        <div className="bg-sky-50 dark:bg-emerald-950/40 border-b border-sky-200 dark:border-emerald-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3 text-xs text-sky-900 dark:text-emerald-200">
            <span>
              Market data server is waking up or unreachable. Free cloud instances can take 20–40 seconds on first visit.
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={handleRefreshAll}
              className="h-7 text-xs border-sky-300 dark:border-emerald-700 shrink-0"
            >
              Retry Now
            </Button>
          </div>
        </div>
      )}

      {/* Startup-Grade Live Hero Section */}
      <HeroSection
        indices={indicesQuery.data}
        loadingIndices={indicesQuery.isLoading}
        portfolioValue={metrics.totalValue}
        dayPnl={metrics.dayPnl}
        dayPnlPercent={metrics.dayPnlPercent}
        holdingsCount={portfolio.holdings.length}
        onExploreWorkspace={() => scrollToWorkspace()}
        onOpenCopilot={() => setCopilotOpen(true)}
        onJumpToPortfolio={() => scrollToWorkspace("portfolio")}
        onStartTour={() => setTourOpen(true)}
      />

      {/* Interactive Workspace */}
      <main
        id="workspace"
        className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 flex-1 scroll-mt-16"
      >
        {/* Top Overview + Search Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Portfolio Overview Card */}
          <div
            id="tour-portfolio"
            className="lg:col-span-2 bg-white/90 dark:bg-[#11161C]/95 backdrop-blur-sm rounded-2xl border border-sky-200/60 dark:border-neutral-800 p-5 flex flex-col justify-between gap-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BriefcaseBusiness className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span className="font-semibold text-neutral-900 dark:text-neutral-100 text-sm">
                  Portfolio Overview
                </span>
              </div>
              {portfolio.holdings.length > 0 && (
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs font-mono border-neutral-200 dark:border-neutral-700">
                    {portfolio.holdings.length}{" "}
                    {portfolio.holdings.length === 1 ? "holding" : "holdings"}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="text-xs font-mono text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/40"
                  >
                    {metrics.gainers}↑ · {metrics.losers}↓
                  </Badge>
                </div>
              )}
            </div>

            {portfolio.holdings.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="w-12 h-12 rounded-xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mb-3">
                  <BriefcaseBusiness className="h-6 w-6 text-neutral-400" />
                </div>
                <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                  No NSE stocks tracked yet
                </p>
                <p className="text-xs text-neutral-400 mt-1 mb-3">
                  Search any NSE symbol on the right or load a sample NIFTY portfolio
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={portfolio.resetStarter}
                  className="text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                  Load Starter NIFTY Watchlist
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-[#F7F9FA] dark:bg-[#0D1116] rounded-xl p-3.5 border border-neutral-200/80 dark:border-neutral-800/80">
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mb-1">
                      Current Value
                    </p>
                    <div className="flex items-center gap-1">
                      <IndianRupee className="h-4 w-4 text-neutral-700 dark:text-neutral-300" />
                      <span className="font-bold font-mono text-neutral-950 dark:text-white text-lg">
                        {metrics.totalValue.toLocaleString("en-IN", {
                          maximumFractionDigits: 0,
                        })}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-400 font-mono mt-0.5">
                      Invested ₹
                      {metrics.totalInvested.toLocaleString("en-IN", {
                        maximumFractionDigits: 0,
                      })}
                    </p>
                  </div>

                  <div
                    className={`rounded-xl p-3.5 border ${
                      dayPositive
                        ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200/80 dark:border-emerald-900/60"
                        : "bg-rose-50/70 dark:bg-rose-950/30 border-rose-200/80 dark:border-rose-900/60"
                    }`}
                  >
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mb-1">
                      Today&apos;s P&amp;L
                    </p>
                    <div
                      className={`flex items-center gap-1 font-bold font-mono text-lg ${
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
                      className={`text-[11px] font-mono mt-0.5 ${
                        dayPositive
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-500"
                      }`}
                    >
                      {dayPositive ? "+" : ""}
                      {metrics.dayPnlPercent.toFixed(2)}% today
                    </p>
                  </div>

                  <div className="bg-[#F7F9FA] dark:bg-[#0D1116] rounded-xl p-3.5 border border-neutral-200/80 dark:border-neutral-800/80">
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mb-1">
                      Total Return
                    </p>
                    <span
                      className={`font-bold font-mono text-lg ${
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
                      className={`text-[11px] font-mono mt-0.5 ${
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

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                  <PortfolioAllocationChart data={metrics.sectorAllocation} />
                  {sentimentQuery.isFetching ? (
                    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-2.5">
                      <Skeleton className="h-5 w-36" />
                      <Skeleton className="h-2.5 w-full rounded-full" />
                      <Skeleton className="h-3 w-48" />
                    </div>
                  ) : sentimentQuery.analysis ? (
                    <SentimentIndicator
                      sentiment={sentimentQuery.analysis.overall}
                      confidence={sentimentQuery.analysis.confidence}
                      counts={sentimentQuery.analysis.counts}
                    />
                  ) : (
                    <div className="rounded-xl border border-dashed border-neutral-300 dark:border-neutral-800 bg-[#F7F9FA] dark:bg-[#0D1116] p-4 flex flex-col items-center justify-center gap-2 text-center">
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        {portfolioNewsItems.length > 0
                          ? `${portfolioNewsItems.length} portfolio headlines ready for AI scoring`
                          : "AI mood analyzes headlines matching your holdings"}
                      </p>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={portfolioNewsItems.length === 0}
                        onClick={() => setSentimentEnabled(true)}
                        className="h-7 text-xs border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                      >
                        <Brain className="h-3.5 w-3.5 mr-1.5" />
                        Analyze Portfolio Mood
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Search & Add NSE Stock */}
          <div id="tour-search" className="h-full">
            <StockSearchCombobox
              trackedSymbols={portfolio.symbols}
              addingSymbol={portfolio.addingSymbol}
              onAddStock={handleAddStock}
            />
          </div>
        </div>

        {/* Streamed AI Daily Portfolio Brief */}
        <div id="tour-ai-brief">
          <AiBriefCard
            holdings={portfolio.holdings}
            headlines={portfolioNewsItems.length > 0 ? portfolioNewsItems : allNews}
            onOpenCopilot={() => setCopilotOpen(true)}
          />
        </div>

        {/* Workspace Tabs */}
        <div id="tour-workspace-tabs">
        <Tabs
          value={activeTab}
          onValueChange={(val) => {
            setActiveTab(val);
            if (val === "ai-sentiment") setSentimentEnabled(true);
          }}
        >
          <TabsList className="bg-white/85 dark:bg-[#11161C] backdrop-blur-sm border border-sky-200/70 dark:border-neutral-800 rounded-xl p-1 h-auto gap-1 flex-wrap shadow-sm">
            <TabsTrigger
              value="all-news"
              className="rounded-lg text-sm data-[state=active]:bg-emerald-600 dark:data-[state=active]:bg-emerald-500 data-[state=active]:text-white dark:data-[state=active]:text-neutral-950 data-[state=active]:font-semibold data-[state=active]:shadow-sm"
            >
              <Newspaper className="h-3.5 w-3.5 mr-1.5" />
              Market News
              {!marketNewsQuery.isLoading && newsTotal > 0 && (
                <span className="ml-1.5 text-xs font-mono opacity-85">
                  ({allNews.length}/{newsTotal})
                </span>
              )}
            </TabsTrigger>

            <TabsTrigger
              value="portfolio-news"
              className="rounded-lg text-sm data-[state=active]:bg-emerald-600 dark:data-[state=active]:bg-emerald-500 data-[state=active]:text-white dark:data-[state=active]:text-neutral-950 data-[state=active]:font-semibold data-[state=active]:shadow-sm"
            >
              <Newspaper className="h-3.5 w-3.5 mr-1.5" />
              Portfolio News
              {portfolioNewsItems.length > 0 && (
                <span className="ml-1.5 text-xs font-mono opacity-85">
                  ({portfolioNewsItems.length})
                </span>
              )}
            </TabsTrigger>

            <TabsTrigger
              value="portfolio"
              className="rounded-lg text-sm data-[state=active]:bg-emerald-600 dark:data-[state=active]:bg-emerald-500 data-[state=active]:text-white dark:data-[state=active]:text-neutral-950 data-[state=active]:font-semibold data-[state=active]:shadow-sm"
            >
              <BriefcaseBusiness className="h-3.5 w-3.5 mr-1.5" />
              My Portfolio
              {portfolio.holdings.length > 0 && (
                <span className="ml-1.5 text-xs font-mono opacity-85">
                  ({portfolio.holdings.length})
                </span>
              )}
            </TabsTrigger>

            <TabsTrigger
              value="ai-sentiment"
              className="rounded-lg text-sm data-[state=active]:bg-emerald-600 dark:data-[state=active]:bg-emerald-500 data-[state=active]:text-white dark:data-[state=active]:text-neutral-950 data-[state=active]:font-semibold data-[state=active]:shadow-sm"
            >
              <Brain className="h-3.5 w-3.5 mr-1.5" />
              AI Sentiment
              {sentimentQuery.analysis && (
                <span className="ml-1.5 text-xs font-mono opacity-85">
                  ({sentimentQuery.analysis.summary.length})
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: Market News */}
          <TabsContent value="all-news" className="mt-4 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-neutral-950 dark:text-white">
                  Latest Indian Market News
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  {marketNewsQuery.isLoading
                    ? "Loading live RSS feeds…"
                    : `${allNews.length} of ${newsTotal} deduplicated articles · Click any ticker for live chart`}
                </p>
              </div>

              <div className="relative w-full md:w-72">
                <Search className="h-3.5 w-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  value={newsSearch}
                  onChange={(e) => setNewsSearch(e.target.value)}
                  placeholder="Filter headlines or tickers…"
                  className="pl-8 pr-8 h-9 text-xs bg-white dark:bg-[#11161C] border-neutral-200 dark:border-neutral-800"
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
            </div>

            {availableSources.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {["all", ...availableSources].map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setSourceFilter(src)}
                    className={`text-xs px-2.5 py-1 rounded-full border font-medium transition-colors ${
                      sourceFilter === src
                        ? "bg-neutral-900 dark:bg-emerald-500 text-white dark:text-neutral-950 border-neutral-900 dark:border-emerald-500"
                        : "bg-white dark:bg-[#11161C] text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-emerald-500"
                    }`}
                  >
                    {src === "all" ? "All Sources" : src}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {marketNewsQuery.isLoading ? (
                Array.from({ length: 6 }).map((_, i) => <NewsSkeleton key={i} />)
              ) : allNews.length === 0 ? (
                <EmptyState
                  icon={AlertCircle}
                  title="No matching articles"
                  description={
                    debouncedSearch || sourceFilter !== "all"
                      ? "Try clearing your search or selecting another news source."
                      : "Could not load market news. Check your connection or try refreshing."
                  }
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
                    onSelectStock={setSelectedSymbol}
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
                      className="border-neutral-300 dark:border-neutral-700 hover:border-emerald-500"
                    >
                      <ChevronDown className="h-4 w-4 mr-1.5" />
                      Load more ({Math.max(0, newsTotal - allNews.length)}{" "}
                      remaining)
                    </Button>
                  )}
                {!marketNewsQuery.hasNextPage && allNews.length > 0 && (
                  <p className="text-xs text-neutral-400">
                    All {newsTotal} articles loaded
                  </p>
                )}
              </div>
            )}
          </TabsContent>

          {/* Tab 2: Portfolio News */}
          <TabsContent value="portfolio-news" className="mt-4">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-bold text-neutral-950 dark:text-white">
                  Portfolio News
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  {portfolioNewsQuery.isLoading
                    ? "Searching full feed corpus…"
                    : portfolioNewsItems.length > 0
                      ? `${portfolioNewsItems.length} articles matched across your holdings`
                      : "Articles related to your tracked NSE holdings"}
                </p>
              </div>
              {portfolioNewsItems.length > 0 && (
                <Badge variant="outline" className="text-xs font-mono border-neutral-200 dark:border-neutral-700">
                  {portfolioNewsItems.length} found
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {portfolioNewsQuery.isLoading ? (
                Array.from({ length: 4 }).map((_, i) => <NewsSkeleton key={i} />)
              ) : portfolio.holdings.length === 0 ? (
                <EmptyState
                  icon={BriefcaseBusiness}
                  title="No portfolio stocks"
                  description="Add NSE stocks to your watchlist to filter relevant coverage here."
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
                    onSelectStock={setSelectedSymbol}
                    onAnalyzeHeadline={handleScoreSingleHeadline}
                    isAnalyzing={scoringHeadline === item.title}
                  />
                ))
              )}
            </div>
          </TabsContent>

          {/* Tab 3: My Portfolio */}
          <TabsContent value="portfolio" className="mt-4">
            <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
              <div>
                <h2 className="font-bold text-neutral-950 dark:text-white">
                  My Portfolio
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Click any stock card for interactive 1D–1Y charts · Hover to edit quantity or avg price
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={portfolio.resetStarter}
                  className="h-8 text-xs text-neutral-500 hover:text-emerald-600"
                >
                  <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                  Reset Demo
                </Button>
              </div>
            </div>

            {portfolio.holdings.length === 0 ? (
              <EmptyState
                icon={TrendingUp}
                title="Your portfolio is empty"
                description="Search any NSE ticker above to start tracking live prices, P&L, and AI sentiment."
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
                    onSelect={() => setSelectedSymbol(stock.symbol)}
                    onRemove={() => handleRemoveStock(stock.symbol)}
                    onUpdate={(patch) =>
                      portfolio.updateHolding(stock.symbol, patch)
                    }
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Tab 4: AI Sentiment */}
          <TabsContent value="ai-sentiment" className="mt-4">
            <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
              <div>
                <h2 className="font-bold text-neutral-950 dark:text-white">
                  AI Sentiment Analysis
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  {portfolioNewsQuery.isLoading || sentimentQuery.isLoading
                    ? "Scoring portfolio headlines with Groq…"
                    : sentimentQuery.analysis
                      ? `${sentimentQuery.analysis.summary.length} headlines analyzed · ${
                          healthQuery.data?.models.sentiment || "Groq AI"
                        }`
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
          </TabsContent>
        </Tabs>
        </div>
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
        onClose={() => setSelectedSymbol(null)}
        isTracked={
          selectedSymbol ? portfolio.symbols.includes(selectedSymbol) : false
        }
        onAddStock={(sym) => handleAddStock(sym, 1)}
        onRemoveStock={handleRemoveStock}
      />

      <AskCopilotDrawer
        open={copilotOpen}
        onOpenChange={setCopilotOpen}
        portfolioSymbols={portfolio.symbols}
        onSelectStock={(sym) => setSelectedSymbol(sym)}
      />

      {/* Footer */}
      <footer className="mt-10 border-t border-sky-200/70 dark:border-neutral-800 bg-white/75 dark:bg-[#0B0E11]/90 backdrop-blur-md py-4">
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
