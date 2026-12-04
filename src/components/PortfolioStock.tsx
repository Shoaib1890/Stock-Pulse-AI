import { useState } from "react";
import { Line, LineChart, ResponsiveContainer } from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Pencil, TrendingDown, TrendingUp, X } from "lucide-react";
import type { PortfolioHolding } from "@/types/market";

interface PortfolioStockProps {
  stock: PortfolioHolding;
  onRemove: () => void;
  onSelect: () => void;
  onUpdate: (patch: { quantity?: number; avgPrice?: number }) => void;
}

const PortfolioStock = ({
  stock,
  onRemove,
  onSelect,
  onUpdate,
}: PortfolioStockProps) => {
  const isPositive = stock.change >= 0;
  const totalValue = stock.price * stock.quantity;
  const totalCost = stock.avgPrice * stock.quantity;
  const pnl = totalValue - totalCost;
  const pnlPct = totalCost > 0 ? (pnl / totalCost) * 100 : 0;

  const [editOpen, setEditOpen] = useState(false);
  const [qtyInput, setQtyInput] = useState(String(stock.quantity));
  const [avgInput, setAvgInput] = useState(String(stock.avgPrice.toFixed(2)));

  const sparkData = (stock.sparkline || []).map((v, i) => ({ i, v }));

  const saveEdit = () => {
    const qty = parseInt(qtyInput, 10);
    const avg = parseFloat(avgInput);
    onUpdate({
      quantity: Number.isFinite(qty) && qty > 0 ? qty : stock.quantity,
      avgPrice: Number.isFinite(avg) && avg > 0 ? avg : stock.avgPrice,
    });
    setEditOpen(false);
  };

  return (
    <div
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onSelect()}
      className="group relative bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700 transition-all duration-200 cursor-pointer flex flex-col justify-between"
    >
      {/* Top-right action buttons (always visible on mobile, hover-reveal on desktop) */}
      <div
        className="absolute top-2.5 right-2.5 flex items-center gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
        onClick={(e) => e.stopPropagation()}
      >
        <Popover
          open={editOpen}
          onOpenChange={(open) => {
            setEditOpen(open);
            if (open) {
              setQtyInput(String(stock.quantity));
              setAvgInput(String(stock.avgPrice.toFixed(2)));
            }
          }}
        >
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-slate-400 hover:bg-blue-50 dark:hover:bg-blue-950 hover:text-blue-600 rounded-lg"
              aria-label={`Edit ${stock.symbol} position`}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-60 p-3 space-y-3" align="end">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              Edit {stock.symbol} Position
            </p>
            <div className="space-y-2">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  Quantity (shares)
                </label>
                <Input
                  type="number"
                  min={1}
                  value={qtyInput}
                  onChange={(e) => setQtyInput(e.target.value)}
                  className="h-8 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  Avg Buy Price (₹)
                </label>
                <Input
                  type="number"
                  step="0.05"
                  min={0.05}
                  value={avgInput}
                  onChange={(e) => setAvgInput(e.target.value)}
                  className="h-8 text-xs font-mono"
                />
              </div>
              <Button
                size="sm"
                onClick={saveEdit}
                className="w-full h-8 text-xs bg-blue-600 hover:bg-blue-700 text-white"
              >
                Save Position
              </Button>
            </div>
          </PopoverContent>
        </Popover>

        <Button
          variant="ghost"
          size="sm"
          onClick={onRemove}
          className="h-7 w-7 p-0 text-slate-400 hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-500 rounded-lg"
          aria-label={`Remove ${stock.symbol}`}
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Header */}
      <div className="mb-3 pr-14">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shrink-0 shadow-sm">
            <span className="text-white text-xs font-bold font-mono">
              {stock.symbol.slice(0, 2)}
            </span>
          </div>
          <div className="min-w-0">
            <p className="font-bold font-mono text-slate-900 dark:text-slate-100 text-sm leading-none">
              {stock.symbol}
            </p>
            <p className="text-xs text-slate-400 mt-1 truncate">{stock.name}</p>
          </div>
        </div>
      </div>

      {/* Sparkline + Price */}
      <div className="flex items-end justify-between gap-2 my-1">
        <div>
          <span className="text-lg font-bold font-mono text-slate-900 dark:text-white">
            ₹
            {stock.price.toLocaleString("en-IN", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
          <div
            className={`flex items-center gap-1 mt-0.5 text-xs font-mono font-semibold ${
              isPositive
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-500"
            }`}
          >
            {isPositive ? (
              <TrendingUp className="h-3 w-3" />
            ) : (
              <TrendingDown className="h-3 w-3" />
            )}
            <span>
              {isPositive ? "+" : ""}
              {stock.changePercent.toFixed(2)}%
            </span>
          </div>
        </div>

        {sparkData.length > 2 && (
          <div className="w-20 h-10 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sparkData}>
                <Line
                  type="monotone"
                  dataKey="v"
                  stroke={isPositive ? "#10b981" : "#f43f5e"}
                  strokeWidth={1.75}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Holding Position Footer */}
      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
        <span className="text-slate-400 font-mono">
          {stock.quantity} sh · ₹
          {totalValue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
        </span>
        <span
          className={`font-mono font-semibold ${
            pnl >= 0
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-rose-500"
          }`}
        >
          {pnl >= 0 ? "+" : ""}₹
          {Math.abs(pnl).toLocaleString("en-IN", { maximumFractionDigits: 0 })} (
          {pnlPct >= 0 ? "+" : ""}
          {pnlPct.toFixed(1)}%)
        </span>
      </div>

      {/* Bottom accent */}
      <div
        className={`absolute bottom-0 left-0 right-0 h-0.5 rounded-b-xl ${
          isPositive ? "bg-emerald-400" : "bg-rose-400"
        }`}
      />
    </div>
  );
};

export default PortfolioStock;
