import { TrendingUp, TrendingDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { IndicesResponse } from "@/types/market";

interface MarketPulseBarProps {
  data?: IndicesResponse;
  isLoading: boolean;
}

export function MarketPulseBar({ data, isLoading }: MarketPulseBarProps) {
  return (
    <div className="bg-[#0B0E11] text-neutral-100 border-b border-neutral-800/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 py-2 overflow-x-auto no-scrollbar">
          {/* NSE Session Status */}
          <div className="flex items-center gap-2 shrink-0 pr-3.5 border-r border-neutral-800">
            <span
              className={`w-2 h-2 rounded-full ${
                data?.marketOpen
                  ? "bg-emerald-400 animate-pulse"
                  : "bg-neutral-500"
              }`}
            />
            <span
              className={`text-[11px] font-mono font-semibold tracking-wider uppercase ${
                data?.marketOpen ? "text-emerald-400" : "text-neutral-400"
              }`}
            >
              NSE {data?.marketOpen ? "OPEN" : "CLOSED"}
            </span>
          </div>

          {/* Benchmark Indices */}
          <div className="flex items-center gap-5 sm:gap-7 shrink-0">
            {isLoading || !data ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Skeleton className="h-3 w-16 bg-neutral-800" />
                  <Skeleton className="h-3 w-14 bg-neutral-800" />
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
                    <span className="font-mono font-semibold text-neutral-400 tracking-tight text-[11px]">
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
