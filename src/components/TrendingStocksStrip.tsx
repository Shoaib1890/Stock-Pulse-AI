import { Flame, Sparkles } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { TrendingStock } from "@/types/market";

interface TrendingStocksStripProps {
  items: TrendingStock[];
  isLoading: boolean;
  onSelectStock: (symbol: string) => void;
  onAskWhy: (symbol: string) => void;
}

export function TrendingStocksStrip({
  items,
  isLoading,
  onSelectStock,
  onAskWhy,
}: TrendingStocksStripProps) {
  if (!isLoading && items.length === 0) return null;

  return (
    <div className="rounded-2xl bg-white/90 dark:bg-[#0F1620]/95 backdrop-blur-xl border border-sky-200/80 dark:border-sky-900/50 p-4 shadow-sm space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-sky-50 dark:bg-sky-950/70 border border-sky-200 dark:border-sky-800 flex items-center justify-center">
            <Flame className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
          </div>
          <span className="text-xs font-bold text-neutral-900 dark:text-white tracking-tight">
            Trending in Today&apos;s News
          </span>
          <span className="text-[11px] text-neutral-400 hidden sm:inline">
            · Most-mentioned NSE stocks across 9 live feeds
          </span>
        </div>
        <span className="text-[10px] font-mono uppercase tracking-wider text-sky-700 dark:text-sky-400">
          Click ticker for chart · ✨ for AI summary
        </span>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-36 rounded-xl shrink-0" />
            ))
          : items.map((stock, idx) => (
              <div
                key={stock.symbol}
                className="inline-flex items-center rounded-xl bg-sky-50/60 dark:bg-[#090D12] border border-sky-200/70 dark:border-neutral-800 hover:border-sky-400 dark:hover:border-sky-600 transition-colors shrink-0 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => onSelectStock(stock.symbol)}
                  className="px-3 py-1.5 flex items-center gap-2 text-left hover:bg-sky-100/60 dark:hover:bg-sky-950/40 transition-colors"
                  title={stock.latestHeadline}
                >
                  <span className="text-[10px] font-mono text-neutral-400">
                    #{idx + 1}
                  </span>
                  <span className="font-mono font-bold text-xs text-neutral-900 dark:text-white">
                    {stock.symbol}
                  </span>
                  <span className="text-[10px] font-mono font-semibold text-sky-700 dark:text-sky-300 bg-sky-100/90 dark:bg-sky-950/80 px-1.5 py-0.5 rounded-md">
                    {stock.mentions}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onAskWhy(stock.symbol)}
                  className="px-2 py-1.5 border-l border-sky-200/60 dark:border-neutral-800 text-sky-600 dark:text-sky-400 hover:bg-sky-600 hover:text-white dark:hover:bg-sky-500 dark:hover:text-neutral-950 transition-colors"
                  title={`Ask AI why ${stock.symbol} is trending today`}
                  aria-label={`Ask AI why ${stock.symbol} is trending`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
      </div>
    </div>
  );
}
