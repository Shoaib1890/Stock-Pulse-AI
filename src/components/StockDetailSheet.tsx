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
  ExternalLink,
  Newspaper,
  Plus,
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
import type { ChartRange } from "@/types/market";

interface StockDetailSheetProps {
  symbol: string | null;
  onClose: () => void;
  isTracked: boolean;
  onAddStock: (symbol: string) => Promise<void>;
  onRemoveStock: (symbol: string) => void;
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
}: StockDetailSheetProps) {
  const [range, setRange] = useState<ChartRange>("1mo");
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
  const chartColor = isUp ? "#10b981" : "#f43f5e";

  const w52Low = quote?.fiftyTwoWeekLow;
  const w52High = quote?.fiftyTwoWeekHigh;
  const w52Pct =
    quote && w52Low != null && w52High != null && w52High > w52Low
      ? Math.max(0, Math.min(100, ((quote.price - w52Low) / (w52High - w52Low)) * 100))
      : null;

  return (
    <Sheet open={Boolean(symbol)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-xl overflow-y-auto bg-white dark:bg-zinc-950 border-stone-200 dark:border-zinc-800"
      >
        <SheetHeader className="text-left pb-4 border-b border-stone-100 dark:border-zinc-800">
          <div className="flex items-start justify-between gap-3 pr-6">
            <div>
              <div className="flex items-center gap-2">
                <SheetTitle className="font-mono text-xl font-bold text-zinc-900 dark:text-white">
                  {symbol}
                </SheetTitle>
                {quote?.sector && (
                  <Badge variant="outline" className="text-xs border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/50">
                    {quote.sector}
                  </Badge>
                )}
              </div>
              <SheetDescription className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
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
                    ? "border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400"
                    : "bg-zinc-900 hover:bg-zinc-800 dark:bg-amber-500 dark:hover:bg-amber-600 text-white dark:text-zinc-950 font-semibold"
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
                  <p className="text-3xl font-bold font-mono text-zinc-900 dark:text-white">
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
                    <span className="text-xs text-zinc-400 uppercase font-mono">
                      {range} return
                    </span>
                  </div>
                </div>

                {/* Timeframe Pills */}
                <div className="flex items-center gap-1 bg-stone-100 dark:bg-zinc-900 p-1 rounded-lg border border-stone-200/70 dark:border-zinc-800">
                  {RANGES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRange(r.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors ${
                        range === r.id
                          ? "bg-zinc-900 dark:bg-amber-500 text-white dark:text-zinc-950 shadow-sm"
                          : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Area Chart */}
              <div className="h-56 w-full rounded-xl bg-stone-50 dark:bg-zinc-900/70 border border-stone-200/80 dark:border-zinc-800 p-3">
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
                      tick={{ fontSize: 11, fill: "#71717a" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={["auto", "auto"]}
                      width={58}
                      tickFormatter={(v) => `₹${v}`}
                      tick={{ fontSize: 11, fill: "#71717a" }}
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
                        backgroundColor: "#09090b",
                        border: "1px solid #27272a",
                        borderRadius: "10px",
                        fontSize: "12px",
                        color: "#fafaf9",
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
                <div className="rounded-xl bg-stone-50 dark:bg-zinc-900 p-3 border border-stone-200/70 dark:border-zinc-800">
                  <p className="text-[11px] text-zinc-400">Prev Close</p>
                  <p className="font-mono font-semibold text-sm text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {quote.previousClose ? `₹${quote.previousClose.toLocaleString("en-IN")}` : "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-stone-50 dark:bg-zinc-900 p-3 border border-stone-200/70 dark:border-zinc-800">
                  <p className="text-[11px] text-zinc-400">Day High</p>
                  <p className="font-mono font-semibold text-sm text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {quote.dayHigh ? `₹${quote.dayHigh.toLocaleString("en-IN")}` : "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-stone-50 dark:bg-zinc-900 p-3 border border-stone-200/70 dark:border-zinc-800">
                  <p className="text-[11px] text-zinc-400">Day Low</p>
                  <p className="font-mono font-semibold text-sm text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {quote.dayLow ? `₹${quote.dayLow.toLocaleString("en-IN")}` : "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-stone-50 dark:bg-zinc-900 p-3 border border-stone-200/70 dark:border-zinc-800">
                  <p className="text-[11px] text-zinc-400">Volume</p>
                  <p className="font-mono font-semibold text-sm text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {formatVolume(quote.volume)}
                  </p>
                </div>
              </div>

              {/* 52-Week Range Bar */}
              {w52Pct !== null && w52Low != null && w52High != null && (
                <div className="rounded-xl bg-stone-50 dark:bg-zinc-900 p-3.5 border border-stone-200/70 dark:border-zinc-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-500 dark:text-zinc-400 font-medium">52-Week Range</span>
                    <span className="font-mono text-zinc-700 dark:text-zinc-300">
                      ₹{w52Low.toLocaleString("en-IN")} — ₹{w52High.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="relative h-2 bg-stone-200 dark:bg-zinc-800 rounded-full">
                    <div
                      className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-amber-500 border-2 border-white dark:border-zinc-950 shadow"
                      style={{ left: `calc(${w52Pct}% - 7px)` }}
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {/* Related News */}
          <div className="space-y-3 pt-2 border-t border-stone-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <Newspaper className="h-4 w-4 text-amber-600 dark:text-amber-500" />
              <h3 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                Latest {symbol} Headlines
              </h3>
            </div>
            {newsQuery.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
              </div>
            ) : !newsQuery.data || newsQuery.data.length === 0 ? (
              <p className="text-xs text-zinc-400 py-4 text-center">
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
                    className="block rounded-xl border border-stone-200 dark:border-zinc-800 p-3 hover:border-amber-400 dark:hover:border-amber-500/70 transition-colors group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-100 group-hover:text-amber-700 dark:group-hover:text-amber-400 line-clamp-2">
                        {item.title}
                      </p>
                      <ExternalLink className="h-3.5 w-3.5 text-zinc-400 shrink-0 mt-0.5" />
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1.5">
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
