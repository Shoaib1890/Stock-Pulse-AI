import { formatDistanceToNow } from "date-fns";
import { Badge } from "@/components/ui/badge";
import {
  Clock,
  ExternalLink,
  Minus,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { NewsItem, SentimentLabel } from "@/types/market";

interface NewsCardProps {
  news: NewsItem;
  showStocks?: boolean;
  onSelectStock?: (symbol: string) => void;
  onAnalyzeHeadline?: (headline: string) => void;
  isAnalyzing?: boolean;
}

const sentimentConfig: Record<
  SentimentLabel,
  {
    icon: JSX.Element;
    badge: string;
    border: string;
    label: string;
  }
> = {
  positive: {
    icon: <TrendingUp className="h-3 w-3" />,
    badge:
      "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    border: "border-l-emerald-500",
    label: "Bullish",
  },
  negative: {
    icon: <TrendingDown className="h-3 w-3" />,
    badge:
      "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800",
    border: "border-l-rose-500",
    label: "Bearish",
  },
  neutral: {
    icon: <Minus className="h-3 w-3" />,
    badge:
      "bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700",
    border: "border-l-neutral-400 dark:border-l-neutral-600",
    label: "Neutral",
  },
};

function formatTime(news: NewsItem) {
  if (news.pubDate) {
    const parsed = new Date(news.pubDate);
    if (!Number.isNaN(parsed.getTime())) {
      return formatDistanceToNow(parsed, { addSuffix: true });
    }
  }
  return news.time || "Recently";
}

const NewsCard = ({
  news,
  showStocks = false,
  onSelectStock,
  onAnalyzeHeadline,
  isAnalyzing = false,
}: NewsCardProps) => {
  const scored = news.sentiment ? sentimentConfig[news.sentiment] : null;
  const borderClass = scored ? scored.border : "border-l-emerald-500/40 dark:border-l-emerald-500/50";
  const hasLink = Boolean(news.url);

  const handleOpen = () => {
    if (news.url) window.open(news.url, "_blank", "noopener,noreferrer");
  };

  return (
    <div
      onClick={hasLink ? handleOpen : undefined}
      role={hasLink ? "link" : undefined}
      tabIndex={hasLink ? 0 : undefined}
      onKeyDown={hasLink ? (e) => e.key === "Enter" && handleOpen() : undefined}
      aria-label={hasLink ? `Read full article: ${news.title}` : undefined}
      className={`group bg-white/90 dark:bg-[#11161C]/95 backdrop-blur-sm rounded-xl border border-sky-200/60 dark:border-neutral-800 border-l-4 ${borderClass} p-5 transition-all duration-200 flex flex-col justify-between shadow-[0_1px_3px_rgba(14,116,144,0.04)] ${
        hasLink
          ? "cursor-pointer hover:shadow-md hover:border-neutral-300 dark:hover:border-neutral-700"
          : ""
      }`}
    >
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <h3
            className={`font-semibold text-neutral-900 dark:text-neutral-100 text-sm leading-snug line-clamp-2 flex-1 ${
              hasLink
                ? "group-hover:text-emerald-700 dark:group-hover:text-emerald-400"
                : ""
            } transition-colors`}
          >
            {news.title}
          </h3>
          {hasLink && (
            <ExternalLink
              className="h-3.5 w-3.5 text-neutral-300 dark:text-neutral-600 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 shrink-0 mt-0.5 transition-colors"
              aria-hidden="true"
            />
          )}
        </div>

        {/* Summary */}
        {news.summary && (
          <p className="text-neutral-500 dark:text-neutral-400 text-xs leading-relaxed line-clamp-2 mb-3">
            {news.summary}
          </p>
        )}

        {/* AI rationale snippet when analyzed */}
        {news.sentimentReason && (
          <p className="text-[11px] text-neutral-700 dark:text-neutral-300 bg-emerald-50/60 dark:bg-neutral-800/80 rounded-lg px-2.5 py-1.5 mb-3 border border-emerald-200/60 dark:border-neutral-700/70">
            <span className="font-semibold text-emerald-700 dark:text-emerald-400 mr-1">
              AI:
            </span>
            {news.sentimentReason}
          </p>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
        <div className="flex items-center gap-2 text-xs text-neutral-400">
          <span className="font-medium text-neutral-600 dark:text-neutral-300">
            {news.source}
          </span>
          <span>·</span>
          <div className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            <span>{formatTime(news)}</span>
          </div>
        </div>

        <div
          className="flex items-center gap-1.5 flex-wrap"
          onClick={(e) => e.stopPropagation()}
        >
          {showStocks && news.stocks && news.stocks.length > 0 && (
            <>
              {news.stocks.slice(0, 3).map((stock) => (
                <Badge
                  key={stock}
                  variant="outline"
                  onClick={() => onSelectStock?.(stock)}
                  className="text-[11px] px-1.5 py-0 h-5 font-mono text-neutral-700 dark:text-neutral-200 border-neutral-300 dark:border-neutral-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:border-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 cursor-pointer transition-colors"
                >
                  {stock}
                </Badge>
              ))}
              {news.stocks.length > 3 && (
                <span className="text-[11px] text-neutral-400">
                  +{news.stocks.length - 3}
                </span>
              )}
            </>
          )}

          {scored ? (
            <span
              className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border font-medium ${scored.badge}`}
              title={
                news.confidence
                  ? `${scored.label} (${news.confidence}% AI confidence)`
                  : scored.label
              }
            >
              {scored.icon}
              {scored.label}
              {news.confidence ? ` · ${news.confidence}%` : ""}
            </span>
          ) : (
            onAnalyzeHeadline && (
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => onAnalyzeHeadline(news.title)}
                className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border border-neutral-200 dark:border-neutral-700 text-neutral-500 dark:text-neutral-400 hover:border-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors disabled:opacity-50"
              >
                <Sparkles className={`h-2.5 w-2.5 ${isAnalyzing ? "animate-spin" : ""}`} />
                {isAnalyzing ? "Scoring…" : "Score AI"}
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default NewsCard;
