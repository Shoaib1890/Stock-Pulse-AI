import { useState, useRef, useEffect } from "react";
import { Check, Plus, RefreshCw, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useStockSearch } from "@/hooks/useMarketData";

interface StockSearchComboboxProps {
  trackedSymbols: string[];
  addingSymbol: string | null;
  onAddStock: (symbol: string, quantity?: number) => Promise<void>;
}

const POPULAR_TICKERS = ["RELIANCE", "TCS", "INFY", "HDFCBANK", "SBIN", "TATAMOTORS", "ITC", "BHARTIARTL"];

export function StockSearchCombobox({
  trackedSymbols,
  addingSymbol,
  onAddStock,
}: StockSearchComboboxProps) {
  const [query, setQuery] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { data: results = [], isFetching } = useStockSearch(query);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const trackedSet = new Set(trackedSymbols);

  const handleSelect = async (symbol: string) => {
    const qty = Math.max(1, parseInt(quantity, 10) || 1);
    setOpen(false);
    await onAddStock(symbol, qty);
    setQuery("");
    setQuantity("1");
  };

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-stone-200 dark:border-zinc-800 p-5 flex flex-col justify-between shadow-sm">
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-amber-600 dark:text-amber-500" />
            <span className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm">
              Track NSE Stock
            </span>
          </div>
          <span className="text-[11px] font-mono text-zinc-400">Live NSE quotes</span>
        </div>

        <div ref={containerRef} className="relative space-y-2.5">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                placeholder="Search NSE (e.g. Reliance, TCS, Zomato…)"
                value={query}
                onFocus={() => setOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && query.trim() && !addingSymbol) {
                    const topMatch = results[0]?.symbol || query.trim();
                    handleSelect(topMatch);
                  } else if (e.key === "Escape") {
                    setOpen(false);
                  }
                }}
                className="pl-8 text-sm border-stone-300 dark:border-zinc-700 bg-stone-50/50 dark:bg-zinc-950 focus:border-amber-500"
                disabled={Boolean(addingSymbol)}
                aria-label="Search NSE stock symbol or name"
              />
            </div>
            <Input
              type="number"
              min={1}
              max={100000}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-20 text-sm font-mono text-center border-stone-300 dark:border-zinc-700 bg-stone-50/50 dark:bg-zinc-950"
              title="Number of shares"
              aria-label="Share quantity"
              disabled={Boolean(addingSymbol)}
            />
          </div>

          {open && (
            <div className="absolute left-0 right-0 top-[44px] z-40 bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-xl shadow-lg max-h-60 overflow-y-auto py-1">
              {isFetching && results.length === 0 ? (
                <div className="px-3 py-4 text-xs text-zinc-400 text-center">
                  Searching NSE equities…
                </div>
              ) : results.length === 0 ? (
                <div className="px-3 py-4 text-xs text-zinc-400 text-center">
                  No matching NSE ticker found for &ldquo;{query}&rdquo;
                </div>
              ) : (
                results.map((item) => {
                  const isAdded = trackedSet.has(item.symbol);
                  return (
                    <button
                      key={item.symbol}
                      type="button"
                      disabled={isAdded || Boolean(addingSymbol)}
                      onClick={() => handleSelect(item.symbol)}
                      className="w-full px-3 py-2 text-left flex items-center justify-between gap-2 hover:bg-stone-50 dark:hover:bg-zinc-800/80 disabled:opacity-50 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-xs text-zinc-900 dark:text-zinc-100">
                            {item.symbol}
                          </span>
                          <Badge
                            variant="outline"
                            className="text-[10px] px-1.5 py-0 h-4 border-stone-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400"
                          >
                            {item.sector}
                          </Badge>
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                          {item.name}
                        </p>
                      </div>
                      {isAdded ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
                          <Check className="h-3.5 w-3.5" />
                          Added
                        </span>
                      ) : (
                        <Plus className="h-3.5 w-3.5 text-amber-600 dark:text-amber-500 shrink-0" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          )}

          <Button
            onClick={() => {
              if (query.trim()) {
                const topMatch = results[0]?.symbol || query.trim();
                handleSelect(topMatch);
              }
            }}
            disabled={Boolean(addingSymbol) || !query.trim()}
            className="w-full bg-zinc-900 hover:bg-zinc-800 dark:bg-amber-500 dark:hover:bg-amber-600 text-white dark:text-zinc-950 font-semibold"
          >
            {addingSymbol ? (
              <RefreshCw className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Plus className="h-4 w-4 mr-2" />
            )}
            {addingSymbol ? `Fetching ${addingSymbol}…` : "Add to Watchlist"}
          </Button>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-stone-100 dark:border-zinc-800">
        <p className="text-[11px] text-zinc-400 mb-2">One-click add</p>
        <div className="flex flex-wrap gap-1.5">
          {POPULAR_TICKERS.map((sym) => {
            const added = trackedSet.has(sym);
            const isAddingThis = addingSymbol === sym;
            return (
              <button
                key={sym}
                type="button"
                disabled={added || Boolean(addingSymbol)}
                onClick={() => onAddStock(sym, 1)}
                className={`inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-md font-mono transition-colors ${
                  added
                    ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900 cursor-default"
                    : "bg-stone-100 dark:bg-zinc-800 hover:bg-amber-100 dark:hover:bg-amber-950/70 hover:text-amber-800 dark:hover:text-amber-300 text-zinc-700 dark:text-zinc-300"
                }`}
              >
                {isAddingThis ? (
                  <RefreshCw className="h-2.5 w-2.5 animate-spin" />
                ) : added ? (
                  <Check className="h-2.5 w-2.5" />
                ) : (
                  <Plus className="h-2.5 w-2.5 opacity-60" />
                )}
                {sym}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
