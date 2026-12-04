import { TrendingUp, TrendingDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { IndicesResponse } from "@/types/market";

interface MarketPulseBarProps {
  data?: IndicesResponse;
  isLoading: boolean;
}

export function MarketPulseBar({ data, isLoading }: MarketPulseBarProps) {
  return (
    <div className="bg-slate-900 dark:bg-slate-950 text-slate-100 border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 py-2 overflow-x-auto no-scrollbar">
          {/* NSE Session Status */}
          <div className="flex items-center gap-2 shrink-0 pr-3 border-r border-slate-800">
            <span
              className={`w-2 h-2 rounded-full ${
                data?.marketOpen
                  ? "bg-emerald-400 animate-pulse"
                  : "bg-amber-400"
              }`}
            />
            <span className="text-[11px] font-semibold tracking-wider uppercase text-slate-300">
              NSE {data?.marketOpen ? "Open" : "Closed"}
            </span>
          </div>

          {/* Benchmark Indices */}
          <div className="flex items-center gap-5 sm:gap-7 shrink-0">
            {isLoading || !data ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Skeleton className="h-3 w-16 bg-slate-800" />
                  <Skeleton className="h-3 w-14 bg-slate-800" />
                </div>
              ))
            ) : (
              data.indices.map((idx) => {
                const up = idx.change >= 0;
                return (
                  <div
                    key={idx.id}
                    className="flex items-center gap-2 text-xs whitespace-nowrap"
                  >
                    <span className="font-semibold text-slate-400 tracking-tight">
                      {idx.label}
                    </span>
                    <span className="font-mono font-semibold text-white">
                      {idx.price.toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                    <span
                      className={`inline-flex items-center gap-0.5 font-mono text-[11px] font-medium ${
                        up ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {up ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )}
                      {up ? "+" : ""}
                      {idx.changePercent.toFixed(2)}%
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
