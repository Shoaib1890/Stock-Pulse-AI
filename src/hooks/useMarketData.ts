import { useMemo } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  analyzeSentiment,
  fetchHealth,
  fetchMarketIndices,
  fetchNewsPage,
  fetchPortfolioNews,
  fetchStockDetail,
  fetchTrendingStocks,
  searchStocks,
} from "@/lib/api";
import type {
  ChartRange,
  NewsItem,
  SentimentAnalysis,
  SentimentSummaryItem,
} from "@/types/market";

export function useHealthCheck() {
  return useQuery({
    queryKey: ["api-health"],
    queryFn: fetchHealth,
    retry: 3,
    retryDelay: (attempt) => Math.min(2000 * (attempt + 1), 6000),
    staleTime: 60 * 1000,
    refetchInterval: 2 * 60 * 1000,
  });
}

export function useMarketIndices() {
  return useQuery({
    queryKey: ["market-indices"],
    queryFn: fetchMarketIndices,
    staleTime: 60 * 1000,
    refetchInterval: 90 * 1000,
    retry: 2,
  });
}

export function useMarketNews(filters: {
  source?: string;
  q?: string;
  symbol?: string;
}) {
  return useInfiniteQuery({
    queryKey: ["market-news", filters.source || "all", filters.q || "", filters.symbol || ""],
    queryFn: ({ pageParam = 1 }) =>
      fetchNewsPage({
        page: pageParam,
        source: filters.source,
        q: filters.q,
        symbol: filters.symbol,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    staleTime: 2 * 60 * 1000,
    retry: 2,
  });
}

export function usePortfolioNews(symbols: string[]) {
  const sortedSymbols = useMemo(() => [...symbols].sort(), [symbols]);

  return useQuery({
    queryKey: ["portfolio-news", sortedSymbols],
    enabled: sortedSymbols.length > 0,
    staleTime: 2 * 60 * 1000,
    retry: 2,
    queryFn: () => fetchPortfolioNews(sortedSymbols),
  });
}

export function computeSentimentAnalysis(
  items: SentimentSummaryItem[]
): SentimentAnalysis {
  const counts = { positive: 0, neutral: 0, negative: 0 };
  let score = 0;

  for (const item of items) {
    if (item.sentiment === "positive") {
      counts.positive++;
      score += 1;
    } else if (item.sentiment === "negative") {
      counts.negative++;
      score -= 1;
    } else {
      counts.neutral++;
    }
  }

  const overall =
    score > 0 ? "positive" : score < 0 ? "negative" : "neutral";
  const confidence = items.length
    ? Math.round(
        items.reduce((acc, item) => acc + (item.confidence || 70), 0) /
          items.length
      )
    : 70;

  return { overall, confidence, counts, summary: items };
}

export function usePortfolioSentiment(headlines: string[], enabled = false) {
  // Cap at 8 headlines so Groq classifies everything in 1 compact free-tier call
  const capped = useMemo(() => headlines.slice(0, 8), [headlines]);
  const key = useMemo(() => capped.join("||"), [capped]);

  const query = useQuery({
    queryKey: ["portfolio-sentiment", key],
    queryFn: () => analyzeSentiment(capped),
    enabled: enabled && capped.length > 0,
    staleTime: 30 * 60 * 1000,
    retry: 1,
  });

  const analysis = useMemo<SentimentAnalysis | null>(() => {
    if (!query.data || query.data.length === 0) return null;
    return computeSentimentAnalysis(query.data);
  }, [query.data]);

  const byHeadline = useMemo(() => {
    const map = new Map<string, SentimentSummaryItem>();
    for (const item of query.data || []) {
      map.set(item.headline.trim().toLowerCase(), item);
    }
    return map;
  }, [query.data]);

  return {
    ...query,
    analysis,
    byHeadline,
  };
}

export function useStockSearch(query: string) {
  return useQuery({
    queryKey: ["stock-search", query.trim().toLowerCase()],
    queryFn: () => searchStocks(query),
    staleTime: 5 * 60 * 1000,
  });
}

export function useStockDetail(symbol: string | null, range: ChartRange) {
  return useQuery({
    queryKey: ["stock-detail", symbol, range],
    queryFn: () => fetchStockDetail(symbol!, range),
    enabled: Boolean(symbol),
    staleTime: 2 * 60 * 1000,
    retry: 1,
  });
}

export function useTrendingStocks(limit = 8) {
  return useQuery({
    queryKey: ["trending-stocks", limit],
    queryFn: () => fetchTrendingStocks(limit),
    staleTime: 2 * 60 * 1000,
    retry: 2,
  });
}
