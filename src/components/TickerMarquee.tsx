import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import type { IndicesResponse, PortfolioHolding } from "@/types/market";

interface TickerMarqueeProps {
  indices?: IndicesResponse;
  holdings: PortfolioHolding[];
  onSelectStock: (symbol: string) => void;
}

interface MarqueeItem {
  key: string;
  label: string;
  price: number;
  changePercent: number;
  clickableSymbol?: string;
}

export function TickerMarquee({
  indices,
  holdings,
  onSelectStock,
}: TickerMarqueeProps) {
  const items: MarqueeItem[] = [
    ...(indices?.indices || []).map((idx) => ({
      key: `idx-${idx.id}`,
      label: idx.label,
      price: idx.price,
      changePercent: idx.changePercent,
    })),
    ...holdings.map((h) => ({
      key: `stk-${h.symbol}`,
      label: h.symbol,
      price: h.price,
      changePercent: h.changePercent,
      clickableSymbol: h.symbol,
    })),
  ];

  if (items.length === 0) return null;

  // Duplicate list once for seamless infinite CSS loop
  const doubled = [...items, ...items];

  return (
    <div className="relative overflow-hidden border-y border-sky-200/70 dark:border-sky-900/40 bg-white/60 dark:bg-[#0C121A]/80 backdrop-blur-md py-2">
      <div className="animate-marquee items-center gap-6 px-4">
        {doubled.map((item, idx) => {
          const up = item.changePercent >= 0;
          const Tag = item.clickableSymbol ? "button" : "div";
          return (
            <Tag
              key={`${item.key}-${idx}`}
              type={item.clickableSymbol ? "button" : undefined}
              onClick={
                item.clickableSymbol
                  ? () => onSelectStock(item.clickableSymbol!)
                  : undefined
              }
              className={`inline-flex items-center gap-2 text-xs whitespace-nowrap shrink-0 pr-6 border-r border-sky-200/60 dark:border-neutral-800 last:border-r-0 ${
                item.clickableSymbol
                  ? "hover:text-sky-600 dark:hover:text-sky-400 cursor-pointer transition-colors"
                  : ""
              }`}
            >
              <span className="font-mono font-bold text-neutral-800 dark:text-neutral-200 tracking-tight">
                {item.label}
              </span>
              <span className="font-mono text-neutral-600 dark:text-neutral-400">
                {item.clickableSymbol ? "₹" : ""}
                {item.price.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
              <span
                className={`inline-flex items-center font-mono text-[11px] font-semibold ${
                  up
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {up ? (
                  <ArrowUpRight className="h-3 w-3" />
                ) : (
                  <ArrowDownRight className="h-3 w-3" />
                )}
                {up ? "+" : ""}
                {item.changePercent.toFixed(2)}%
              </span>
            </Tag>
          );
        })}
      </div>
    </div>
  );
}
