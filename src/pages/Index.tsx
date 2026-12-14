import { useState, useEffect, useRef, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  BarChart3,
  Brain,
  BriefcaseBusiness,
  ChevronDown,
  Compass,
  Newspaper,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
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
import { TickerMarquee } from "@/components/TickerMarquee";
import { BentoShowcase } from "@/components/BentoShowcase";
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

  // --- interactive UI state ---
  const [activeTab, setActiveTab] = useState("all-news");
  const [sentimentEnabled, setSentimentEnabled] = useState(false);
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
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

  const handleAskFromSpotlight = (question: string) => {
    setPendingQuestion(question);
    setCopilotOpen(true);
  };

  const scrollToWorkspace = (targetTab?: string) => {
    if (targetTab) {
      setActiveTab(targetTab);
      if (targetTab === "ai-sentiment") setSentimentEnabled(true);
    }
    document
      .getElementById("workspace-tabs")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const tourSteps: TourStep[] = useMemo(
    () => [
      {
        targetId: "tour-portfolio",
        badge: "Step 1",
        title: "Live NSE Portfolio Cockpit",
        description:
          "Tracks real-time NSE quotes (auto-refreshed via TanStack Query), Day's P&L, Total Return %, and a Recharts sector allocation donut.",
      },
      {
        targetId: "tour-ai-brief",
        badge: "Step 2",
        title: "SSE-Streamed AI Daily Brief & Copilot",
        description:
          "Stream an executive daily brief grounded in live headlines, or ask free-form questions in the citation-backed RAG Copilot.",
        actionLabel: "Open Ask AI Copilot",
        onAction: () => setCopilotOpen(true),
      },
      {
        targetId: "tour-search",
        badge: "Step 3",
        title: "Search 65+ NSE Equities",
        description:
          "Instant NSE autocomplete (plus Yahoo NSE fallback), custom share quantity, and one-click watchlist additions.",
      },
      {
        targetId: "workspace-tabs",
        badge: "Step 4",
        title: "9 Financial Feeds, 1D–1Y Charts & Sentiment",
        description:
          "Browse 200+ deduplicated Indian market articles, click any ticker chip or holding card for 1D–1Y Recharts charts, and view batched Groq sentiment.",
        actionLabel: "Preview TCS 1D–1Y Live Chart",
        onAction: () => setSelectedSymbol("TCS"),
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

  return (
    <div className="min-h-screen bg-fintech-canvas text-neutral-900 dark:text-neutral-100 flex flex-col">
      {/* Floating Dynamic-Island Glass Pill Navbar */}
      <header className="sticky top-3 z-40 px-4 sm:px-6 pointer-events-none">
        <nav className="pointer-events-auto max-w-4xl mx-auto rounded-full bg-white/80 dark:bg-[#0D141F]/85 backdrop-blur-xl border border-sky-200/80 dark:border-sky-900/60 shadow-[0_10px_34px_-10px_rgba(2,132,199,0.22)] dark:shadow-[0_12px_36px_-10px_rgba(0,0,0,0.7)] px-3 sm:px-4 h-13 py-1.5 flex items-center justify-between gap-2">
          {/* Brand Pill */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex items-center gap-2 pl-0.5 pr-1 shrink-0"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-sky-600 to-cyan-500 flex items-center justify-center shadow-sm">
              <BarChart3 className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="font-extrabold text-neutral-950 dark:text-white text-sm tracking-tight">
              StockPulse
            </span>
            <Badge
              variant="outline"
              className="hidden sm:inline-flex text-[9px] font-mono px-1.5 py-0 h-4 border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 bg-sky-50/90 dark:bg-sky-950/60 font-semibold"
            >
              IN
            </Badge>
          </button>

          {/* Center Segmented Nav */}
          <div className="hidden md:flex items-center gap-0.5 bg-sky-50/80 dark:bg-neutral-900/90 rounded-full p-1 border border-sky-100 dark:border-neutral-800 text-xs font-semibold">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="px-3 py-1 rounded-full text-neutral-700 dark:text-neutral-200 hover:bg-white dark:hover:bg-neutral-800 hover:text-sky-700 dark:hover:text-sky-400 transition-all"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => scrollToWorkspace("all-news")}
              className="px-3 py-1 rounded-full text-neutral-600 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-800 hover:text-sky-700 dark:hover:text-sky-400 transition-all"
            >
              News
            </button>
            <button
              type="button"
              onClick={() => scrollToWorkspace("portfolio")}
              className="px-3 py-1 rounded-full text-neutral-600 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-800 hover:text-sky-700 dark:hover:text-sky-400 transition-all"
            >
              Portfolio
            </button>
            <button
              type="button"
              onClick={() => scrollToWorkspace("ai-sentiment")}
              className="px-3 py-1 rounded-full text-neutral-600 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-800 hover:text-sky-700 dark:hover:text-sky-400 transition-all"
            >
              Sentiment
            </button>
          </div>

          {/* Right Pill Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setTourOpen(true)}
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
      </header>

      {/* Infinite Live Scrolling NSE Marquee */}
      <div className="mt-5">
        <TickerMarquee
          indices={indicesQuery.data}
          holdings={portfolio.holdings}
          onSelectStock={setSelectedSymbol}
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

      {/* Asymmetric Interlocking Bento OS Showcase */}
      <BentoShowcase
        indices={indicesQuery.data}
        loadingIndices={indicesQuery.isLoading}
        holdings={portfolio.holdings}
        metrics={metrics}
        latestNews={allNews}
        loadingNews={marketNewsQuery.isLoading}
        newsTotal={newsTotal}
        sentiment={sentimentQuery.analysis}
        loadingSentiment={sentimentQuery.isFetching}
        portfolioNewsCount={portfolioNewsItems.length}
        onAskQuestion={handleAskFromSpotlight}
        onSelectStock={setSelectedSymbol}
        onJumpToTab={scrollToWorkspace}
        onStartTour={() => setTourOpen(true)}
        onEnableSentiment={() => setSentimentEnabled(true)}
      />

      {/* Streamlined Workspace Below Bento */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-6 flex-1">
        {/* Action Bento Row: AI Daily Brief (8 cols) + Track NSE Stock (4 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div id="tour-ai-brief" className="lg:col-span-8">
            <AiBriefCard
              holdings={portfolio.holdings}
              headlines={portfolioNewsItems.length > 0 ? portfolioNewsItems : allNews}
              onOpenCopilot={() => setCopilotOpen(true)}
            />
          </div>
          <div id="tour-search" className="lg:col-span-4">
            <StockSearchCombobox
              trackedSymbols={portfolio.symbols}
              addingSymbol={portfolio.addingSymbol}
              onAddStock={handleAddStock}
            />
          </div>
        </div>

        {/* Workspace Tabs */}
        <div id="workspace-tabs" className="scroll-mt-20">
          <Tabs
            value={activeTab}
            onValueChange={(val) => {
              setActiveTab(val);
              if (val === "ai-sentiment") setSentimentEnabled(true);
            }}
          >
            <TabsList className="bg-white/85 dark:bg-[#0F1620] backdrop-blur-sm border border-sky-200/70 dark:border-neutral-800 rounded-2xl p-1 h-auto gap-1 flex-wrap shadow-sm">
              <TabsTrigger
                value="all-news"
                className="rounded-xl text-sm data-[state=active]:bg-sky-600 dark:data-[state=active]:bg-sky-500 data-[state=active]:text-white dark:data-[state=active]:text-neutral-950 data-[state=active]:font-semibold data-[state=active]:shadow-sm"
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
                className="rounded-xl text-sm data-[state=active]:bg-sky-600 dark:data-[state=active]:bg-sky-500 data-[state=active]:text-white dark:data-[state=active]:text-neutral-950 data-[state=active]:font-semibold data-[state=active]:shadow-sm"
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
                className="rounded-xl text-sm data-[state=active]:bg-sky-600 dark:data-[state=active]:bg-sky-500 data-[state=active]:text-white dark:data-[state=active]:text-neutral-950 data-[state=active]:font-semibold data-[state=active]:shadow-sm"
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
                className="rounded-xl text-sm data-[state=active]:bg-sky-600 dark:data-[state=active]:bg-sky-500 data-[state=active]:text-white dark:data-[state=active]:text-neutral-950 data-[state=active]:font-semibold data-[state=active]:shadow-sm"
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
                          ? "bg-neutral-900 dark:bg-sky-500 text-white dark:text-neutral-950 border-neutral-900 dark:border-sky-500"
                          : "bg-white/90 dark:bg-[#0F1620] text-neutral-600 dark:text-neutral-300 border-sky-200/70 dark:border-neutral-800 hover:border-sky-500"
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
                        className="rounded-xl border-sky-200 dark:border-neutral-700 hover:border-sky-500 bg-white/80 dark:bg-[#0F1620]"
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
                  <Badge variant="outline" className="text-xs font-mono border-sky-200 dark:border-neutral-700">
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
        pendingQuestion={pendingQuestion}
        onConsumePendingQuestion={() => setPendingQuestion(null)}
      />

      {/* Footer */}
      <footer className="mt-10 border-t border-sky-200/70 dark:border-neutral-800 bg-white/70 dark:bg-[#0B0E11]/90 backdrop-blur-md py-4">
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
