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
  if (range === "5d") return format(d, "d MMM");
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
        className="w-full sm:max-w-xl overflow-y-auto bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800"
      >
        <SheetHeader className="text-left pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-start justify-between gap-3 pr-6">
            <div>
              <div className="flex items-center gap-2">
                <SheetTitle className="font-mono text-xl font-bold text-slate-900 dark:text-white">
                  {symbol}
                </SheetTitle>
                {quote?.sector && (
                  <Badge variant="outline" className="text-xs">
                    {quote.sector}
                  </Badge>
                )}
              </div>
              <SheetDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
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
                    : "bg-blue-600 hover:bg-blue-700 text-white"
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
          {/* Price Header */}
          {detailQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-9 w-40" />
              <Skeleton className="h-52 w-full rounded-xl" />
            </div>
          ) : detailQuery.isError || !detail || !quote ? (
            <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-700 dark:text-red-300">
              Could not load live NSE chart for {symbol}.
            </div>
          ) : (
            <>
              <div className="flex items-end justify-between flex-wrap gap-3">
                <div>
                  <p className="text-3xl font-bold font-mono text-slate-900 dark:text-white">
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
                    <span className="text-xs text-slate-400 uppercase">
                      {range} return
                    </span>
                  </div>
                </div>

                {/* Timeframe Pills */}
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-lg">
                  {RANGES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRange(r.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                        range === r.id
                          ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm"
                          : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Area Chart */}
              <div className="h-56 w-full rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800 p-3">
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
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={["auto", "auto"]}
                      width={58}
                      tickFormatter={(v) => `₹${v}`}
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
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
                        backgroundColor: "#0f172a",
                        border: "1px solid #334155",
                        borderRadius: "10px",
                        fontSize: "12px",
                        color: "#f8fafc",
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
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3 border border-slate-100 dark:border-slate-800">
                  <p className="text-[11px] text-slate-400">Prev Close</p>
                  <p className="font-mono font-semibold text-sm text-slate-900 dark:text-slate-100 mt-0.5">
                    {quote.previousClose ? `₹${quote.previousClose.toLocaleString("en-IN")}` : "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3 border border-slate-100 dark:border-slate-800">
                  <p className="text-[11px] text-slate-400">Day High</p>
                  <p className="font-mono font-semibold text-sm text-slate-900 dark:text-slate-100 mt-0.5">
                    {quote.dayHigh ? `₹${quote.dayHigh.toLocaleString("en-IN")}` : "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3 border border-slate-100 dark:border-slate-800">
                  <p className="text-[11px] text-slate-400">Day Low</p>
                  <p className="font-mono font-semibold text-sm text-slate-900 dark:text-slate-100 mt-0.5">
                    {quote.dayLow ? `₹${quote.dayLow.toLocaleString("en-IN")}` : "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3 border border-slate-100 dark:border-slate-800">
                  <p className="text-[11px] text-slate-400">Volume</p>
                  <p className="font-mono font-semibold text-sm text-slate-900 dark:text-slate-100 mt-0.5">
                    {formatVolume(quote.volume)}
                  </p>
                </div>
              </div>

              {/* 52-Week Range Bar */}
              {w52Pct !== null && w52Low != null && w52High != null && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3.5 border border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-medium">52-Week Range</span>
                    <span className="font-mono text-slate-600 dark:text-slate-300">
                      ₹{w52Low.toLocaleString("en-IN")} — ₹{w52High.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="relative h-2 bg-slate-200 dark:bg-slate-800 rounded-full">
                    <div
                      className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-blue-600 border-2 border-white dark:border-slate-950 shadow"
                      style={{ left: `calc(${w52Pct}% - 6px)` }}
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {/* Related News for This Stock */}
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Newspaper className="h-4 w-4 text-slate-500" />
              <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                Latest {symbol} Headlines
              </h3>
            </div>
            {newsQuery.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
              </div>
            ) : !newsQuery.data || newsQuery.data.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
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
                    className="block rounded-xl border border-slate-200 dark:border-slate-800 p-3 hover:border-blue-400 dark:hover:border-blue-600 transition-colors group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 line-clamp-2">
                        {item.title}
                      </p>
                      <ExternalLink className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1.5">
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
