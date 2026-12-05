import { useState } from "react";
import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { sentimentConfig } from "./SentimentIndicator";
import type { SentimentLabel, SentimentSummaryItem } from "@/types/market";

interface SentimentBreakdownProps {
  items: SentimentSummaryItem[];
  loading?: boolean;
}

const SentimentBreakdown = ({
  items,
  loading = false,
}: SentimentBreakdownProps) => {
  const [filter, setFilter] = useState<"all" | SentimentLabel>("all");

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="animate-pulse bg-white dark:bg-zinc-900 rounded-xl border border-stone-200 dark:border-zinc-800 p-4 space-y-2.5"
          >
            <div className="h-3.5 bg-stone-200 dark:bg-zinc-800 rounded w-full" />
            <div className="h-3.5 bg-stone-200 dark:bg-zinc-800 rounded w-4/5" />
            <div className="flex items-center justify-between mt-3">
              <div className="h-4 bg-stone-100 dark:bg-zinc-800 rounded-full w-16" />
              <div className="h-3 bg-stone-100 dark:bg-zinc-800 rounded w-12" />
            </div>
            <div className="h-3 bg-stone-100 dark:bg-zinc-800 rounded w-3/4" />
          </div>
        ))}
      </div>
    );
  }

  if (items.length === 0) return null;

  const filtered =
    filter === "all" ? items : items.filter((item) => item.sentiment === filter);

  const counts = {
    all: items.length,
    positive: items.filter((i) => i.sentiment === "positive").length,
    neutral: items.filter((i) => i.sentiment === "neutral").length,
    negative: items.filter((i) => i.sentiment === "negative").length,
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        {(
          [
            { id: "all", label: "All" },
            { id: "positive", label: "Bullish" },
            { id: "neutral", label: "Neutral" },
            { id: "negative", label: "Bearish" },
          ] as const
        ).map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setFilter(pill.id)}
            className={`text-xs px-3 py-1 rounded-full border font-medium transition-colors ${
              filter === pill.id
                ? "bg-zinc-900 dark:bg-amber-500 text-white dark:text-zinc-950 border-zinc-900 dark:border-amber-500"
                : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-stone-200 dark:border-zinc-700 hover:border-amber-500"
            }`}
          >
            {pill.label} ({counts[pill.id]})
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((item, idx) => {
          const c = sentimentConfig[item.sentiment] ?? sentimentConfig.neutral;
          const Icon =
            item.sentiment === "positive"
              ? TrendingUp
              : item.sentiment === "negative"
                ? TrendingDown
                : Minus;

          return (
            <div
              key={`${item.headline}-${idx}`}
              className={`rounded-xl border p-4 flex flex-col gap-3 ${c.bg} ${c.border}`}
            >
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 leading-snug line-clamp-3 flex-1">
                {item.headline}
              </p>

              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold ${c.text}`}
                >
                  <span className={`w-2 h-2 rounded-full ${c.dot}`} />
                  <Icon className="h-3.5 w-3.5" />
                  <span>{c.label}</span>
                </span>
                <span className="text-xs font-mono font-semibold text-zinc-600 dark:text-zinc-300 bg-white/85 dark:bg-zinc-900/70 px-2 py-0.5 rounded-full border border-stone-200 dark:border-zinc-700">
                  {item.confidence}%
                </span>
              </div>

              {item.reason && (
                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed border-t border-black/5 dark:border-white/10 pt-2.5">
                  {item.reason}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SentimentBreakdown;
