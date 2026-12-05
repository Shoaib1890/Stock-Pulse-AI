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

  const parts = clean.split(/(\*\*[^*]+\*\*)/g).map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong
          key={idx}
          className="font-semibold text-zinc-900 dark:text-amber-300"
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
        className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed ml-4 list-disc"
      >
        {parts}
      </li>
    );
  }

  return (
    <p
      key={key}
      className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-200 leading-relaxed"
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
    <div className="relative overflow-hidden rounded-2xl border border-amber-200/90 dark:border-amber-900/50 bg-gradient-to-br from-white via-amber-50/40 to-orange-50/40 dark:from-zinc-900 dark:via-zinc-900 dark:to-amber-950/20 p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-zinc-900 dark:bg-amber-500 flex items-center justify-center shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-amber-400 dark:text-zinc-950" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-sm text-zinc-900 dark:text-white">
                AI Daily Portfolio Brief
              </h2>
              <Badge
                variant="outline"
                className="text-[10px] font-mono px-1.5 py-0 h-4 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60"
              >
                Live Stream
              </Badge>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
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
            className="h-8 text-xs border-stone-300 dark:border-zinc-700 hover:bg-amber-50 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200"
          >
            <Sparkles className="h-3.5 w-3.5 mr-1.5 text-amber-600 dark:text-amber-400" />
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
              className="h-8 text-xs bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600 text-white dark:text-zinc-950 font-semibold"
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
        <div className="rounded-xl border border-dashed border-amber-300/80 dark:border-amber-900/60 bg-white/75 dark:bg-zinc-950/50 px-4 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
            Synthesize today&apos;s top catalysts, sector movers, and key risks across{" "}
            <strong className="text-zinc-900 dark:text-zinc-100">
              ET Markets, Moneycontrol, Mint &amp; NDTV Profit
            </strong>{" "}
            in seconds.
          </p>
          <button
            type="button"
            onClick={generate}
            disabled={headlines.length === 0}
            className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline shrink-0 text-left sm:text-right disabled:opacity-50"
          >
            Stream live brief →
          </button>
        </div>
      )}

      {(content || streaming) && (
        <div className="rounded-xl bg-white/90 dark:bg-zinc-950/70 border border-stone-200/80 dark:border-zinc-800 p-4 space-y-2">
          {content ? (
            <div className="space-y-1.5">
              {content.split("\n").map((line, idx) => renderFormattedLine(line, idx))}
              {streaming && (
                <span className="inline-block w-2 h-4 bg-amber-500 animate-pulse align-middle ml-1 rounded-sm" />
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <RefreshCw className="h-3.5 w-3.5 animate-spin text-amber-600" />
              Synthesizing market headlines…
            </div>
          )}
          <p className="text-[10px] text-zinc-400 pt-2 border-t border-stone-100 dark:border-zinc-800">
            AI-generated summary from live RSS feeds for informational purposes only — not investment advice.
          </p>
        </div>
      )}
    </div>
  );
}
