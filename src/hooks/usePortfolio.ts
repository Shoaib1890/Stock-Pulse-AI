import { useState, useEffect, useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchBatchQuotes, fetchStockQuote } from "@/lib/api";
import type { PortfolioHolding, StockQuote } from "@/types/market";

const STORAGE_KEY = "stockpulse_portfolio_v2";

interface StoredPosition {
  symbol: string;
  name: string;
  sector: string;
  quantity: number;
  avgPrice: number;
  lastPrice?: number;
  lastChange?: number;
  lastChangePercent?: number;
}

const STARTER_POSITIONS: StoredPosition[] = [
  { symbol: "RELIANCE", name: "Reliance Industries Ltd", sector: "Energy & Telecom", quantity: 10, avgPrice: 1290 },
  { symbol: "TCS", name: "Tata Consultancy Services Ltd", sector: "IT Services", quantity: 5, avgPrice: 3820 },
  { symbol: "HDFCBANK", name: "HDFC Bank Ltd", sector: "Banking", quantity: 15, avgPrice: 1640 },
  { symbol: "INFY", name: "Infosys Ltd", sector: "IT Services", quantity: 12, avgPrice: 1580 },
];

function readStoredPositions(): StoredPosition[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return STARTER_POSITIONS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return STARTER_POSITIONS;
    return parsed.filter(
      (p) => p && typeof p.symbol === "string" && p.symbol.trim().length > 0
    );
  } catch {
    return STARTER_POSITIONS;
  }
}

function saveStoredPositions(positions: StoredPosition[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(positions));
  } catch {
    // ignore storage quota errors
  }
}

export function usePortfolio() {
  const [positions, setPositions] = useState<StoredPosition[]>(readStoredPositions);
  const [addingSymbol, setAddingSymbol] = useState<string | null>(null);

  useEffect(() => {
    saveStoredPositions(positions);
  }, [positions]);

  const symbols = useMemo(
    () => positions.map((p) => p.symbol),
    [positions]
  );

  const quotesQuery = useQuery({
    queryKey: ["portfolio-quotes", symbols],
    queryFn: () => fetchBatchQuotes(symbols),
    enabled: symbols.length > 0,
    staleTime: 90 * 1000,
    refetchInterval: 2 * 60 * 1000,
    retry: 2,
  });

  const quoteMap = useMemo(() => {
    const map = new Map<string, StockQuote>();
    for (const q of quotesQuery.data?.quotes || []) {
      map.set(q.symbol, q);
    }
    return map;
  }, [quotesQuery.data]);

  const holdings: PortfolioHolding[] = useMemo(() => {
    return positions.map((pos) => {
      const live = quoteMap.get(pos.symbol);
      const price = live?.price ?? pos.lastPrice ?? pos.avgPrice;
      const avgPrice = pos.avgPrice > 0 ? pos.avgPrice : price;
      return {
        symbol: pos.symbol,
        name: live?.name || pos.name,
        sector: live?.sector || pos.sector || "NSE Equity",
        price,
        previousClose: live?.previousClose,
        change: live?.change ?? pos.lastChange ?? 0,
        changePercent: live?.changePercent ?? pos.lastChangePercent ?? 0,
        dayHigh: live?.dayHigh,
        dayLow: live?.dayLow,
        fiftyTwoWeekHigh: live?.fiftyTwoWeekHigh,
        fiftyTwoWeekLow: live?.fiftyTwoWeekLow,
        volume: live?.volume,
        sparkline: live?.sparkline,
        updatedAt: live?.updatedAt,
        quantity: pos.quantity,
        avgPrice,
      };
    });
  }, [positions, quoteMap]);

  const addHolding = useCallback(
    async (rawSymbol: string, quantity = 1, customAvgPrice?: number) => {
      const normalized = rawSymbol.trim().toUpperCase().replace(/\.NS$/i, "");
      if (!normalized) throw new Error("Enter a valid NSE symbol");
      if (positions.some((p) => p.symbol === normalized)) {
        throw new Error(`${normalized} is already in your portfolio`);
      }

      setAddingSymbol(normalized);
      try {
        const quote = await fetchStockQuote(normalized);
        const avgPrice =
          typeof customAvgPrice === "number" && customAvgPrice > 0
            ? customAvgPrice
            : quote.price;

        const nextPos: StoredPosition = {
          symbol: quote.symbol,
          name: quote.name,
          sector: quote.sector || "NSE Equity",
          quantity: Math.max(1, Math.round(quantity)),
          avgPrice,
          lastPrice: quote.price,
          lastChange: quote.change,
          lastChangePercent: quote.changePercent,
        };

        setPositions((prev) => {
          if (prev.some((p) => p.symbol === quote.symbol)) return prev;
          return [...prev, nextPos];
        });
        return quote;
      } finally {
        setAddingSymbol(null);
      }
    },
    [positions]
  );

  const updateHolding = useCallback(
    (symbol: string, patch: { quantity?: number; avgPrice?: number }) => {
      setPositions((prev) =>
        prev.map((p) =>
          p.symbol === symbol
            ? {
                ...p,
                quantity:
                  typeof patch.quantity === "number" && patch.quantity > 0
                    ? patch.quantity
                    : p.quantity,
                avgPrice:
                  typeof patch.avgPrice === "number" && patch.avgPrice > 0
                    ? patch.avgPrice
                    : p.avgPrice,
              }
            : p
        )
      );
    },
    []
  );

  const removeHolding = useCallback((symbol: string) => {
    setPositions((prev) => prev.filter((p) => p.symbol !== symbol));
  }, []);

  const resetStarter = useCallback(() => {
    setPositions(STARTER_POSITIONS);
  }, []);

  const metrics = useMemo(() => {
    let totalValue = 0;
    let totalInvested = 0;
    let dayPnl = 0;
    let gainers = 0;
    let losers = 0;
    const sectorMap = new Map<string, number>();

    for (const h of holdings) {
      const value = h.price * h.quantity;
      const invested = h.avgPrice * h.quantity;
      totalValue += value;
      totalInvested += invested;
      dayPnl += h.change * h.quantity;
      if (h.change >= 0) gainers++;
      else losers++;

      sectorMap.set(h.sector, (sectorMap.get(h.sector) || 0) + value);
    }

    const totalPnl = totalValue - totalInvested;
    const totalPnlPercent =
      totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;
    const prevValue = totalValue - dayPnl;
    const dayPnlPercent = prevValue > 0 ? (dayPnl / prevValue) * 100 : 0;

    const sectorAllocation = Array.from(sectorMap.entries())
      .map(([sector, value]) => ({
        sector,
        value: +value.toFixed(2),
        percent: totalValue > 0 ? +((value / totalValue) * 100).toFixed(1) : 0,
      }))
      .sort((a, b) => b.value - a.value);

    return {
      totalValue,
      totalInvested,
      totalPnl,
      totalPnlPercent,
      dayPnl,
      dayPnlPercent,
      gainers,
      losers,
      sectorAllocation,
    };
  }, [holdings]);

  return {
    holdings,
    symbols,
    metrics,
    addingSymbol,
    isLoadingQuotes: quotesQuery.isLoading,
    isRefreshingQuotes: quotesQuery.isFetching,
    quotesError: quotesQuery.error,
    refetchQuotes: quotesQuery.refetch,
    addHolding,
    updateHolding,
    removeHolding,
    resetStarter,
  };
}
