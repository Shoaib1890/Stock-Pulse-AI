import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

interface SectorSlice {
  sector: string;
  value: number;
  percent: number;
}

// Institutional editorial palette: Amber, Carbon, Teal, Terracotta, Gold, Stone
const COLORS = [
  "#d97706",
  "#18181b",
  "#0d9488",
  "#ea580c",
  "#eab308",
  "#78716c",
  "#059669",
  "#52525b",
];

export function PortfolioAllocationChart({ data }: { data: SectorSlice[] }) {
  if (data.length === 0) return null;

  return (
    <div className="bg-stone-50 dark:bg-zinc-950/70 rounded-xl p-3 border border-stone-200/80 dark:border-zinc-800/80">
      <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-2">
        Sector Allocation
      </p>
      <div className="flex items-center gap-4">
        <div className="w-24 h-24 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="sector"
                innerRadius={26}
                outerRadius={42}
                paddingAngle={2}
                strokeWidth={0}
              >
                {data.map((entry, idx) => (
                  <Cell key={entry.sector} fill={COLORS[idx % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(val: number) =>
                  `₹${val.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`
                }
                contentStyle={{
                  fontSize: "12px",
                  borderRadius: "8px",
                  border: "1px solid #27272a",
                  backgroundColor: "#09090b",
                  color: "#fafaf9",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="flex-1 min-w-0 space-y-1.5">
          {data.slice(0, 4).map((slice, idx) => (
            <div key={slice.sector} className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                />
                <span className="text-zinc-700 dark:text-zinc-300 truncate">
                  {slice.sector}
                </span>
              </div>
              <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100 shrink-0">
                {slice.percent}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
