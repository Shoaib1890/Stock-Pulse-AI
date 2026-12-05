import { Brain, Minus, TrendingDown, TrendingUp } from "lucide-react";
import type { SentimentLabel } from "@/types/market";

export type { SentimentSummaryItem } from "@/types/market";

interface SentimentIndicatorProps {
  sentiment: SentimentLabel;
  confidence?: number;
  counts?: {
    positive: number;
    neutral: number;
    negative: number;
  };
}

export const sentimentConfig = {
  positive: {
    icon: <TrendingUp className="h-4 w-4" />,
    iconSm: <TrendingUp className="h-3 w-3" />,
    bg: "bg-emerald-50 dark:bg-emerald-950/50",
    border: "border-emerald-200 dark:border-emerald-900",
    text: "text-emerald-700 dark:text-emerald-300",
    bar: "bg-emerald-500",
    dot: "bg-emerald-500",
    label: "Bullish",
  },
  negative: {
    icon: <TrendingDown className="h-4 w-4" />,
    iconSm: <TrendingDown className="h-3 w-3" />,
    bg: "bg-rose-50 dark:bg-rose-950/50",
    border: "border-rose-200 dark:border-rose-900",
    text: "text-rose-700 dark:text-rose-300",
    bar: "bg-rose-500",
    dot: "bg-rose-500",
    label: "Bearish",
  },
  neutral: {
    icon: <Minus className="h-4 w-4" />,
    iconSm: <Minus className="h-3 w-3" />,
    bg: "bg-neutral-100 dark:bg-neutral-800/70",
    border: "border-neutral-200 dark:border-neutral-700",
    text: "text-neutral-600 dark:text-neutral-300",
    bar: "bg-neutral-400",
    dot: "bg-neutral-400",
    label: "Neutral",
  },
};

const SentimentIndicator = ({
  sentiment,
  confidence = 70,
  counts,
}: SentimentIndicatorProps) => {
  const c = sentimentConfig[sentiment] ?? sentimentConfig.neutral;
  const total = counts
    ? counts.positive + counts.neutral + counts.negative
    : 0;

  return (
    <div className="space-y-2.5">
      <div
        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 ${c.bg} ${c.border}`}
      >
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4 text-neutral-500 dark:text-neutral-400" />
          <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
            Portfolio AI Mood
          </span>
        </div>
        <div className={`flex items-center gap-1.5 font-semibold text-sm ${c.text}`}>
          {c.icon}
          <span>{c.label}</span>
          <span className="text-xs font-normal opacity-75 font-mono">
            · {confidence}%
          </span>
        </div>
      </div>

      {total > 0 && counts ? (
        <div className="space-y-1.5">
          <div className="h-2 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden flex">
            {counts.positive > 0 && (
              <div
                className="bg-emerald-500 h-full transition-all duration-500"
                style={{ width: `${(counts.positive / total) * 100}%` }}
                title={`${counts.positive} bullish`}
              />
            )}
            {counts.neutral > 0 && (
              <div
                className="bg-neutral-300 dark:bg-neutral-600 h-full transition-all duration-500"
                style={{ width: `${(counts.neutral / total) * 100}%` }}
                title={`${counts.neutral} neutral`}
              />
            )}
            {counts.negative > 0 && (
              <div
                className="bg-rose-500 h-full transition-all duration-500"
                style={{ width: `${(counts.negative / total) * 100}%` }}
                title={`${counts.negative} bearish`}
              />
            )}
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400">
            <span className="text-emerald-600 dark:text-emerald-400">
              {counts.positive} Bullish
            </span>
            <span>{counts.neutral} Neutral</span>
            <span className="text-rose-500">{counts.negative} Bearish</span>
          </div>
        </div>
      ) : (
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-neutral-400">
            <span>Confidence</span>
            <span className="font-mono">{confidence}%</span>
          </div>
          <div className="h-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${c.bar}`}
              style={{ width: `${confidence}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default SentimentIndicator;
