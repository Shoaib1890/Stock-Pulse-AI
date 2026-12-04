import { useState, useRef, useCallback, useEffect } from "react";
import { RefreshCw, Sparkles, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { streamAiBrief } from "@/lib/api";
import type { NewsItem, PortfolioHolding } from "@/types/market";

interface AiBriefCardProps {
  holdings: PortfolioHolding[];
  headlines: NewsItem[];
  onOpenCopilot: () => void;
}

function renderFormattedLine(line: string, key: number) {
  const trimmed = line.trim();
  if (!trimmed) return null;

  const isBullet = /^[-*•]\s+/.test(trimmed);
  const clean = isBullet ? trimmed.replace(/^[-*•]\s+/, "") : trimmed;

  // Render **bold** inline segments safely without dangerouslySetInnerHTML
  const parts = clean.split(/(\*\*[^*]+\*\*)/g).map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong
          key={idx}
          className="font-semibold text-slate-900 dark:text-white"
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });

  if (isBullet) {
    return (
      <li
        key={key}
        className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed ml-4 list-disc"
      >
        {parts}
      </li>
    );
  }

  return (
    <p
      key={key}
      className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed"
    >
      {parts}
    </p>
  );
}

export function AiBriefCard({
  holdings,
  headlines,
  onOpenCopilot,
}: AiBriefCardProps) {
  const [content, setContent] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const generate = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setContent("");
    setError(null);
    setStreaming(true);

    try {
      await streamAiBrief({
        portfolio: holdings.map((h) => ({
          symbol: h.symbol,
          price: h.price,
          changePercent: h.changePercent,
        })),
        headlines: headlines.slice(0, 14).map((h) => ({
          title: h.title,
          source: h.source,
          stocks: h.stocks,
        })),
        onDelta: (chunk) => setContent((prev) => prev + chunk),
        signal: controller.signal,
      });
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setError(
          (err as Error).message || "Could not generate AI brief right now."
        );
      }
    } finally {
      setStreaming(false);
    }
  }, [holdings, headlines]);

  const stop = () => {
    abortRef.current?.abort();
    setStreaming(false);
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-indigo-200/80 dark:border-indigo-900/70 bg-gradient-to-br from-white via-blue-50/40 to-indigo-50/50 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/40 p-5">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-sm text-slate-900 dark:text-white">
                AI Daily Portfolio Brief
              </h2>
              <Badge
                variant="outline"
                className="text-[10px] px-1.5 py-0 h-4 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 bg-indigo-50/80 dark:bg-indigo-950/60"
              >
                Live Stream
              </Badge>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Grounded in today&apos;s Indian market feeds &amp; your{" "}
              {holdings.length > 0
                ? `${holdings.length} tracked holdings`
                : "NIFTY watchlist"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenCopilot}
            className="h-8 text-xs border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60"
          >
            <Sparkles className="h-3.5 w-3.5 mr-1.5 text-indigo-600 dark:text-indigo-400" />
            Ask Copilot
          </Button>
          {streaming ? (
            <Button
              size="sm"
              variant="destructive"
              onClick={stop}
              className="h-8 text-xs"
            >
              <Square className="h-3 w-3 mr-1.5 fill-current" />
              Stop
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={generate}
              disabled={headlines.length === 0}
              className="h-8 text-xs bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              {content ? "Regenerate" : "Generate Brief"}
            </Button>
          )}
        </div>
      </div>

      {error && (
        <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 rounded-lg px-3 py-2 border border-rose-200 dark:border-rose-900">
          {error}
        </p>
      )}

      {!content && !streaming && !error && (
        <div className="rounded-xl border border-dashed border-indigo-200 dark:border-indigo-900/70 bg-white/60 dark:bg-slate-950/40 px-4 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Synthesize today&apos;s top catalysts, sector movers, and key risks across{" "}
            <strong>ET Markets, Moneycontrol &amp; NDTV Profit</strong> in seconds.
          </p>
          <button
            type="button"
            onClick={generate}
            disabled={headlines.length === 0}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0 text-left sm:text-right disabled:opacity-50"
          >
            Stream live brief →
          </button>
        </div>
      )}

      {(content || streaming) && (
        <div className="rounded-xl bg-white/85 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2">
          {content ? (
            <div className="space-y-1.5">
              {content.split("\n").map((line, idx) => renderFormattedLine(line, idx))}
              {streaming && (
                <span className="inline-block w-2 h-4 bg-indigo-500 animate-pulse align-middle ml-1 rounded-sm" />
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <RefreshCw className="h-3.5 w-3.5 animate-spin text-indigo-500" />
              Synthesizing market headlines…
            </div>
          )}
          <p className="text-[10px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            AI-generated summary from live RSS feeds for informational purposes only — not investment advice.
          </p>
        </div>
      )}
    </div>
  );
}
