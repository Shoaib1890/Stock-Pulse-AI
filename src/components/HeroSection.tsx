import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Compass,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { IndicesResponse } from "@/types/market";

interface HeroSectionProps {
  indices?: IndicesResponse;
  loadingIndices: boolean;
  portfolioValue: number;
  dayPnl: number;
  dayPnlPercent: number;
  holdingsCount: number;
  onExploreWorkspace: () => void;
  onOpenCopilot: () => void;
  onJumpToPortfolio: () => void;
  onStartTour: () => void;
}

export function HeroSection({
  indices,
  loadingIndices,
  portfolioValue,
  dayPnl,
  dayPnlPercent,
  holdingsCount,
  onExploreWorkspace,
  onOpenCopilot,
  onJumpToPortfolio,
  onStartTour,
}: HeroSectionProps) {
  const dayUp = dayPnl >= 0;

  return (
    <section className="relative overflow-hidden border-b border-sky-200/70 dark:border-neutral-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: Startup Pitch & CTAs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/85 dark:bg-[#11161C]/90 border border-sky-200/80 dark:border-neutral-800 shadow-xs text-xs font-medium text-neutral-700 dark:text-neutral-300 backdrop-blur-sm">
              <span
                className={`w-2 h-2 rounded-full ${
                  indices?.marketOpen
                    ? "bg-emerald-500 animate-pulse"
                    : "bg-sky-500"
                }`}
              />
              <span>
                NSE {indices?.marketOpen ? "Market Live" : "Live Data"} · 9 Indian Financial Feeds · Groq AI
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight text-neutral-950 dark:text-white leading-[1.08]">
              Indian market intelligence,{" "}
              <span className="bg-gradient-to-r from-sky-600 via-teal-600 to-emerald-600 dark:from-sky-400 dark:via-teal-400 dark:to-emerald-400 bg-clip-text text-transparent">
                powered by real-time AI.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-neutral-600 dark:text-neutral-400 max-w-xl leading-relaxed">
              Follow live NSE equities, interactive 1D–1Y charts, and deduplicated
              news from ET Markets, Moneycontrol, Mint &amp; NDTV Profit — synthesized
              instantly by a citation-backed AI copilot.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                size="lg"
                onClick={onExploreWorkspace}
                className="h-11 px-6 rounded-xl bg-neutral-950 hover:bg-neutral-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-neutral-950 font-semibold shadow-sm"
              >
                Explore Live Markets
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>

              <Button
                size="lg"
                variant="outline"
                onClick={onOpenCopilot}
                className="h-11 px-5 rounded-xl bg-white/85 dark:bg-[#11161C]/90 border-sky-200 dark:border-neutral-700 hover:bg-white dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-100 font-semibold backdrop-blur-sm"
              >
                <Sparkles className="h-4 w-4 mr-2 text-emerald-600 dark:text-emerald-400" />
                Ask AI Copilot
              </Button>

              <Button
                size="lg"
                variant="ghost"
                onClick={onStartTour}
                className="h-11 px-4 rounded-xl text-neutral-600 dark:text-neutral-300 hover:text-emerald-700 dark:hover:text-emerald-400 font-medium"
              >
                <Compass className="h-4 w-4 mr-1.5" />
                15s Tour
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-8 gap-y-3 pt-3 border-t border-sky-200/70 dark:border-neutral-800/80">
              <div>
                <p className="font-mono font-bold text-lg text-neutral-950 dark:text-white">
                  65+
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  NSE Equities Tracked
                </p>
              </div>
              <div>
                <p className="font-mono font-bold text-lg text-neutral-950 dark:text-white">
                  200+
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Live Deduplicated Articles
                </p>
              </div>
              <div>
                <p className="font-mono font-bold text-lg text-neutral-950 dark:text-white">
                  1D–1Y
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Interactive NSE Charts
                </p>
              </div>
            </div>
          </div>

          {/* Right: Live Market Snapshot Showcase Card */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl bg-white/90 dark:bg-[#11161C]/95 backdrop-blur-md border border-sky-200/80 dark:border-neutral-800 p-5 sm:p-6 shadow-[0_20px_50px_-15px_rgba(14,116,144,0.16)] dark:shadow-[0_20px_50px_-15px_rgba(0,0,0,0.65)] space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                    Indian Market Pulse
                  </p>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Live NSE &amp; BSE benchmarks
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full border ${
                    indices?.marketOpen
                      ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                      : "bg-sky-50 dark:bg-neutral-900 text-sky-700 dark:text-neutral-300 border-sky-200 dark:border-neutral-700"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      indices?.marketOpen
                        ? "bg-emerald-500 animate-pulse"
                        : "bg-sky-500"
                    }`}
                  />
                  {indices?.marketOpen ? "NSE OPEN" : "AFTER HOURS"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {loadingIndices || !indices ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="rounded-2xl bg-sky-50/60 dark:bg-[#0B0E11] border border-sky-100 dark:border-neutral-800 p-3.5 space-y-2"
                    >
                      <Skeleton className="h-3 w-16" />
                      <Skeleton className="h-5 w-24" />
                      <Skeleton className="h-3 w-14" />
                    </div>
                  ))
                ) : (
                  indices.indices.map((idx) => {
                    const up = idx.change >= 0;
                    return (
                      <div
                        key={idx.id}
                        className="rounded-2xl bg-gradient-to-br from-sky-50/60 to-white dark:from-[#0D131A] dark:to-[#0B0E11] border border-sky-100/90 dark:border-neutral-800 p-3.5"
                      >
                        <p className="text-[11px] font-mono font-semibold text-neutral-500 dark:text-neutral-400">
                          {idx.label}
                        </p>
                        <p className="text-base sm:text-lg font-bold font-mono text-neutral-950 dark:text-white mt-1">
                          {idx.price.toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </p>
                        <div
                          className={`inline-flex items-center gap-0.5 text-xs font-mono font-semibold mt-1 ${
                            up
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {up ? (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowDownRight className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {up ? "+" : ""}
                            {idx.changePercent.toFixed(2)}%
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <button
                type="button"
                onClick={onJumpToPortfolio}
                className="w-full text-left rounded-2xl bg-neutral-950 dark:bg-[#090C10] hover:bg-neutral-900 border border-neutral-800 p-4 flex items-center justify-between gap-3 transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                    <BriefcaseBusiness className="h-4 w-4 text-emerald-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-neutral-400">
                      Your Watchlist ({holdingsCount} NSE)
                    </p>
                    <p className="font-mono font-bold text-sm sm:text-base text-white">
                      ₹
                      {portfolioValue.toLocaleString("en-IN", {
                        maximumFractionDigits: 0,
                      })}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p
                    className={`font-mono text-xs font-semibold ${
                      dayUp ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {dayUp ? "+" : "-"}₹
                    {Math.abs(dayPnl).toLocaleString("en-IN", {
                      maximumFractionDigits: 0,
                    })}
                  </p>
                  <p className="text-[11px] text-neutral-400 group-hover:text-emerald-400 transition-colors">
                    {dayUp ? "+" : ""}
                    {dayPnlPercent.toFixed(2)}% today →
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
