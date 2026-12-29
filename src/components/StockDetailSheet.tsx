import { useState } from "react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { format, formatDistanceToNow } from "date-fns";
import {
  Check,
  Download,
  ExternalLink,
  Link2,
  Newspaper,
  Plus,
  Share2,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useStockDetail } from "@/hooks/useMarketData";
import { useQuery } from "@tanstack/react-query";
import { fetchStockNews } from "@/lib/api";
import { downloadStockShareCard } from "@/lib/shareCard";
import { useToast } from "@/hooks/use-toast";
import type { ChartRange } from "@/types/market";

interface StockDetailSheetProps {
  symbol: string | null;
  onClose: () => void;
  isTracked: boolean;
  onAddStock: (symbol: string) => Promise<void>;
  onRemoveStock: (symbol: string) => void;
  onAskAboutStock?: (symbol: string) => void;
}

const RANGES: { id: ChartRange; label: string }[] = [
  { id: "1d", label: "1D" },
  { id: "5d", label: "5D" },
  { id: "1mo", label: "1M" },
  { id: "6mo", label: "6M" },
  { id: "1y", label: "1Y" },
];

function formatAxisTime(iso: string, range: ChartRange) {
  const d = new Date(iso);
  if (range === "1d") return format(d, "HH:mm");
  return format(d, "d MMM");
}

function formatVolume(vol?: number | null) {
  if (!vol) return "—";
  if (vol >= 1e7) return `${(vol / 1e7).toFixed(2)} Cr`;
  if (vol >= 1e5) return `${(vol / 1e5).toFixed(2)} L`;
  return vol.toLocaleString("en-IN");
}

export function StockDetailSheet({
  symbol,
  onClose,
  isTracked,
  onAddStock,
  onRemoveStock,
  onAskAboutStock,
}: StockDetailSheetProps) {
  const [range, setRange] = useState<ChartRange>("1mo");
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const detailQuery = useStockDetail(symbol, range);
  const newsQuery = useQuery({
    queryKey: ["stock-sheet-news", symbol],
    queryFn: () => fetchStockNews(symbol!),
    enabled: Boolean(symbol),
    staleTime: 2 * 60 * 1000,
  });

  const detail = detailQuery.data;
  const quote = detail?.quote;
  const isUp = (detail?.rangeChange ?? quote?.change ?? 0) >= 0;
  const chartColor = isUp ? "#059669" : "#f43f5e";

  const w52Low = quote?.fiftyTwoWeekLow;
  const w52High = quote?.fiftyTwoWeekHigh;
  const w52Pct =
    quote && w52Low != null && w52High != null && w52High > w52Low
      ? Math.max(0, Math.min(100, ((quote.price - w52Low) / (w52High - w52Low)) * 100))
      : null;

  const shareUrl = symbol
    ? `${window.location.origin}/stock/${encodeURIComponent(symbol)}`
    : window.location.origin;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast({
        title: "Link copied",
        description: `Direct link for ${symbol} copied to clipboard.`,
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        title: "Could not copy link",
        description: shareUrl,
      });
    }
  };

  const handleDownloadCard = () => {
    if (!detail) return;
    downloadStockShareCard(detail);
    toast({
      title: "Share card saved",
      description: `Downloaded StockPulse-${detail.quote.symbol}-${detail.range}.png`,
    });
  };

  const handlePostOnX = () => {
    if (!detail || !quote) return;
    const sign = detail.rangeChange >= 0 ? "+" : "";
    const text = `${quote.symbol} (NSE): ₹${quote.price.toLocaleString("en-IN")} (${sign}${detail.rangeChangePercent.toFixed(2)}% · ${detail.range.toUpperCase()}) — Live chart & AI news pulse on StockPulse India #Nifty50 #StockMarketIndia`;
    const intent = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      text
    )}&url=${encodeURIComponent(shareUrl)}`;
    window.open(intent, "_blank", "noopener,noreferrer");
  };

  return (
    <Sheet open={Boolean(symbol)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-xl overflow-y-auto bg-white dark:bg-[#090C10] border-neutral-200 dark:border-neutral-800"
      >
        <SheetHeader className="text-left pb-4 border-b border-neutral-100 dark:border-neutral-800">
          <div className="flex items-start justify-between gap-3 pr-6">
            <div>
              <div className="flex items-center gap-2">
                <SheetTitle className="font-mono text-xl font-bold text-neutral-900 dark:text-white">
                  {symbol}
                </SheetTitle>
                {quote?.sector && (
                  <Badge variant="outline" className="text-xs border-sky-200 dark:border-sky-900 text-sky-700 dark:text-sky-300 bg-sky-50/70 dark:bg-sky-950/50">
                    {quote.sector}
                  </Badge>
                )}
              </div>
              <SheetDescription className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                {quote?.name || "Loading NSE quote…"} · NSE
              </SheetDescription>
            </div>
            {symbol && (
              <Button
                size="sm"
                variant={isTracked ? "outline" : "default"}
                onClick={() =>
                  isTracked ? onRemoveStock(symbol) : onAddStock(symbol)
                }
                className={
                  isTracked
                    ? "border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-400"
                    : "bg-sky-600 hover:bg-sky-700 text-white font-semibold"
                }
              >
                {isTracked ? (
                  <>
                    <Check className="h-3.5 w-3.5 mr-1.5" />
                    Watching
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5 mr-1.5" />
                    Watch
                  </>
                )}
              </Button>
            )}
          </div>
        </SheetHeader>

        <div className="py-5 space-y-6">
          {detailQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-9 w-40" />
              <Skeleton className="h-52 w-full rounded-xl" />
            </div>
          ) : detailQuery.isError || !detail || !quote ? (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-700 dark:text-rose-300">
              Could not load live NSE chart for {symbol}.
            </div>
          ) : (
            <>
              <div className="flex items-end justify-between flex-wrap gap-3">
                <div>
                  <p className="text-3xl font-bold font-mono text-neutral-900 dark:text-white">
                    ₹
                    {quote.price.toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span
                      className={`inline-flex items-center gap-1 text-sm font-semibold font-mono ${
                        isUp ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"
                      }`}
                    >
                      {isUp ? (
                        <TrendingUp className="h-4 w-4" />
                      ) : (
                        <TrendingDown className="h-4 w-4" />
                      )}
                      {detail.rangeChange >= 0 ? "+" : ""}
                      ₹{detail.rangeChange.toFixed(2)} ({detail.rangeChangePercent >= 0 ? "+" : ""}
                      {detail.rangeChangePercent.toFixed(2)}%)
                    </span>
                    <span className="text-xs text-neutral-400 uppercase font-mono">
                      {range} return
                    </span>
                  </div>
                </div>

                {/* Timeframe Pills */}
                <div className="flex items-center gap-1 bg-neutral-100 dark:bg-[#11161C] p-1 rounded-lg border border-neutral-200/70 dark:border-neutral-800">
                  {RANGES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRange(r.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors ${
                        range === r.id
                          ? "bg-sky-600 dark:bg-sky-500 text-white dark:text-neutral-950 shadow-sm"
                          : "text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Area Chart */}
              <div className="h-56 w-full rounded-xl bg-[#F7F9FA] dark:bg-[#11161C] border border-neutral-200/80 dark:border-neutral-800 p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={detail.history}>
                    <defs>
                      <linearGradient id="stockAreaFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={chartColor} stopOpacity={0.28} />
                        <stop offset="95%" stopColor={chartColor} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="time"
                      tickFormatter={(v) => formatAxisTime(v, range)}
                      minTickGap={32}
                      tick={{ fontSize: 11, fill: "#737373" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={["auto", "auto"]}
                      width={58}
                      tickFormatter={(v) => `₹${v}`}
                      tick={{ fontSize: 11, fill: "#737373" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      labelFormatter={(iso) =>
                        format(new Date(String(iso)), range === "1d" ? "d MMM, HH:mm" : "d MMM yyyy")
                      }
                      formatter={(val: number) => [
                        `₹${val.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
                        "Price",
                      ]}
                      contentStyle={{
                        backgroundColor: "#0B0E11",
                        border: "1px solid #262626",
                        borderRadius: "10px",
                        fontSize: "12px",
                        color: "#fafafa",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="price"
                      stroke={chartColor}
                      strokeWidth={2}
                      fill="url(#stockAreaFill)"
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Key Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl bg-[#F7F9FA] dark:bg-[#11161C] p-3 border border-neutral-200/70 dark:border-neutral-800">
                  <p className="text-[11px] text-neutral-400">Prev Close</p>
                  <p className="font-mono font-semibold text-sm text-neutral-900 dark:text-neutral-100 mt-0.5">
                    {quote.previousClose ? `₹${quote.previousClose.toLocaleString("en-IN")}` : "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F7F9FA] dark:bg-[#11161C] p-3 border border-neutral-200/70 dark:border-neutral-800">
                  <p className="text-[11px] text-neutral-400">Day High</p>
                  <p className="font-mono font-semibold text-sm text-neutral-900 dark:text-neutral-100 mt-0.5">
                    {quote.dayHigh ? `₹${quote.dayHigh.toLocaleString("en-IN")}` : "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F7F9FA] dark:bg-[#11161C] p-3 border border-neutral-200/70 dark:border-neutral-800">
                  <p className="text-[11px] text-neutral-400">Day Low</p>
                  <p className="font-mono font-semibold text-sm text-neutral-900 dark:text-neutral-100 mt-0.5">
                    {quote.dayLow ? `₹${quote.dayLow.toLocaleString("en-IN")}` : "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F7F9FA] dark:bg-[#11161C] p-3 border border-neutral-200/70 dark:border-neutral-800">
                  <p className="text-[11px] text-neutral-400">Volume</p>
                  <p className="font-mono font-semibold text-sm text-neutral-900 dark:text-neutral-100 mt-0.5">
                    {formatVolume(quote.volume)}
                  </p>
                </div>
              </div>

              {/* 52-Week Range Bar */}
              {w52Pct !== null && w52Low != null && w52High != null && (
                <div className="rounded-xl bg-[#F7F9FA] dark:bg-[#11161C] p-3.5 border border-neutral-200/70 dark:border-neutral-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-neutral-500 dark:text-neutral-400 font-medium">52-Week Range</span>
                    <span className="font-mono text-neutral-700 dark:text-neutral-300">
                      ₹{w52Low.toLocaleString("en-IN")} — ₹{w52High.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="relative h-2 bg-neutral-200 dark:bg-neutral-800 rounded-full">
                    <div
                      className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-sky-600 dark:bg-sky-400 border-2 border-white dark:border-[#090C10] shadow"
                      style={{ left: `calc(${w52Pct}% - 7px)` }}
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {/* Share & Ask AI Action Bar */}
          {detail && quote && (
            <div className="flex items-center gap-2 flex-wrap pt-1">
              <Button
                size="sm"
                variant="outline"
                onClick={handleDownloadCard}
                className="h-8 text-xs rounded-xl border-sky-200 dark:border-neutral-700 hover:border-sky-500"
              >
                <Download className="h-3.5 w-3.5 mr-1.5 text-sky-600 dark:text-sky-400" />
                Save PNG Card
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleCopyLink}
                className="h-8 text-xs rounded-xl border-sky-200 dark:border-neutral-700 hover:border-sky-500"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 mr-1.5 text-emerald-600" />
                ) : (
                  <Link2 className="h-3.5 w-3.5 mr-1.5 text-sky-600 dark:text-sky-400" />
                )}
                {copied ? "Copied!" : "Copy Link"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handlePostOnX}
                className="h-8 text-xs rounded-xl border-sky-200 dark:border-neutral-700 hover:border-sky-500"
              >
                <Share2 className="h-3.5 w-3.5 mr-1.5 text-sky-600 dark:text-sky-400" />
                Share on X
              </Button>
              {onAskAboutStock && (
                <Button
                  size="sm"
                  onClick={() => {
                    onClose();
                    onAskAboutStock(quote.symbol);
                  }}
                  className="h-8 text-xs rounded-xl bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-neutral-950 font-semibold ml-auto"
                >
                  <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                  Ask AI Why
                </Button>
              )}
            </div>
          )}

          {/* Related News */}
          <div className="space-y-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
            <div className="flex items-center gap-2">
              <Newspaper className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              <h3 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100">
                Latest {symbol} Headlines
              </h3>
            </div>
            {newsQuery.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
              </div>
            ) : !newsQuery.data || newsQuery.data.length === 0 ? (
              <p className="text-xs text-neutral-400 py-4 text-center">
                No recent headlines matched {symbol} across active feeds.
              </p>
            ) : (
              <div className="space-y-2.5">
                {newsQuery.data.slice(0, 6).map((item) => (
                  <a
                    key={item.id}
                    href={item.url || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 hover:border-sky-400 dark:hover:border-sky-500/70 transition-colors group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-100 group-hover:text-sky-700 dark:group-hover:text-sky-400 line-clamp-2">
                        {item.title}
                      </p>
                      <ExternalLink className="h-3.5 w-3.5 text-neutral-400 shrink-0 mt-0.5" />
                    </div>
                    <p className="text-[11px] text-neutral-400 mt-1.5">
                      {item.source}
                      {item.pubDate
                        ? ` · ${formatDistanceToNow(new Date(item.pubDate), { addSuffix: true })}`
                        : ""}
                    </p>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
