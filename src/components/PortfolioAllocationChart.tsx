import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

interface SectorSlice {
  sector: string;
  value: number;
  percent: number;
}

// Fresh modern fintech palette: Emerald, Teal, Obsidian, Cyan, Mint, Cool Slate
const COLORS = [
  "#059669",
  "#0d9488",
  "#171717",
  "#0284c7",
  "#10b981",
  "#64748b",
  "#14b8a6",
  "#404040",
];

export function PortfolioAllocationChart({ data }: { data: SectorSlice[] }) {
  if (data.length === 0) return null;

  return (
    <div className="bg-[#F7F9FA] dark:bg-[#0D1116] rounded-xl p-3 border border-neutral-200/80 dark:border-neutral-800/80">
      <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-2">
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
                  border: "1px solid #262626",
                  backgroundColor: "#0B0E11",
                  color: "#fafafa",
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
                <span className="text-neutral-700 dark:text-neutral-300 truncate">
                  {slice.sector}
                </span>
              </div>
              <span className="font-mono font-semibold text-neutral-900 dark:text-neutral-100 shrink-0">
                {slice.percent}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
