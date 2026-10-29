import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, Legend } from "recharts";
import { fmtDay } from "@/lib/wellness";

const COLORS = ["var(--primary)", "var(--sidebar)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const tooltipStyle = { borderRadius: 12, border: "1px solid var(--border)", background: "var(--card)", fontSize: 12 };

export type Series = { key: string; label: string };

export function TrendChart({ data, series, xKey = "day", yDomain, yLabel, height = 220 }: {
  data: Record<string, unknown>[]; series: Series[]; xKey?: string; yDomain?: [number, number] | undefined; yLabel?: string | undefined; height?: number;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 4 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey={xKey} tickFormatter={(v: string) => fmtDay(v)} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} minTickGap={24} />
          <YAxis domain={yDomain ?? ["auto", "auto"]} allowDecimals={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            {...(yLabel ? { label: { value: yLabel, angle: -90, position: "insideLeft", offset: 20, fontSize: 11, fill: "var(--muted-foreground)" } } : {})} />
          <Tooltip contentStyle={tooltipStyle} labelFormatter={(v: string) => fmtDay(v)} />
          {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
          {series.map((s, i) => (
            <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={COLORS[i % COLORS.length]} strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CountBars({ data, dataKey, label, xKey = "day", yLabel, height = 200 }: {
  data: Record<string, unknown>[]; dataKey: string; label: string; xKey?: string; yLabel?: string | undefined; height?: number;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 4 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey={xKey} tickFormatter={(v: string) => fmtDay(v)} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} minTickGap={24} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            {...(yLabel ? { label: { value: yLabel, angle: -90, position: "insideLeft", offset: 20, fontSize: 11, fill: "var(--muted-foreground)" } } : {})} />
          <Tooltip contentStyle={tooltipStyle} labelFormatter={(v: string) => fmtDay(v)} />
          <Bar dataKey={dataKey} name={label} fill="var(--primary)" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
