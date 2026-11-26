"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

const COLORS = ["#2563EB", "#F97316", "#10B981", "#EF4444", "#8B5CF6", "#06B6D4"];

interface ChartContainerProps {
  title: string;
  subtitle?: string;
  isEmpty?: boolean;
  emptyText?: string;
  children: React.ReactNode;
}

export function ChartCard({
  title,
  subtitle,
  isEmpty,
  emptyText = "No data recorded yet.",
  children,
}: ChartContainerProps) {
  return (
    <div className="rounded-2xl border border-[#FED7AA]/40 dark:border-[#27272A] bg-white dark:bg-[#121215] p-5 shadow-[0_6px_18px_-5px_rgba(249,115,22,0.06)] flex flex-col">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">{title}</h3>
        {subtitle && (
          <p className="text-xs text-[#64748B] dark:text-[#A1A1AA] mt-0.5">{subtitle}</p>
        )}
      </div>
      {isEmpty ? (
        <div className="flex-1 min-h-[220px] flex items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] dark:border-[#27272A] text-xs text-[#64748B] dark:text-[#A1A1AA]">
          {emptyText}
        </div>
      ) : (
        <div className="h-[230px] w-full">{children}</div>
      )}
    </div>
  );
}

export function AnalyticsBarChart({
  title,
  subtitle,
  data,
  xKey,
  yKey,
  color = "#2563EB",
  yLabel,
  emptyText,
}: {
  title: string;
  subtitle?: string;
  data: Array<Record<string, unknown>>;
  xKey: string;
  yKey: string;
  color?: string;
  yLabel?: string;
  emptyText?: string;
}) {
  return (
    <ChartCard title={title} subtitle={subtitle} isEmpty={!data || data.length === 0} emptyText={emptyText}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.4} />
          <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #E2E8F0",
              fontSize: "12px",
            }}
          />
          <Bar dataKey={yKey} name={yLabel || yKey} fill={color} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function AnalyticsLineChart({
  title,
  subtitle,
  data,
  xKey,
  yKey,
  color = "#F97316",
  yLabel,
  emptyText,
}: {
  title: string;
  subtitle?: string;
  data: Array<Record<string, unknown>>;
  xKey: string;
  yKey: string;
  color?: string;
  yLabel?: string;
  emptyText?: string;
}) {
  return (
    <ChartCard title={title} subtitle={subtitle} isEmpty={!data || data.length === 0} emptyText={emptyText}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.4} />
          <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #E2E8F0",
              fontSize: "12px",
            }}
          />
          <Line
            type="monotone"
            dataKey={yKey}
            name={yLabel || yKey}
            stroke={color}
            strokeWidth={2.5}
            dot={{ r: 4, fill: color }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function AnalyticsDoughnutChart({
  title,
  subtitle,
  data,
  colors = ["#10B981", "#EF4444", "#F97316", "#2563EB"],
  emptyText,
}: {
  title: string;
  subtitle?: string;
  data: Array<{ name: string; value: number }>;
  colors?: string[];
  emptyText?: string;
}) {
  const total = (data || []).reduce((acc, d) => acc + (d.value || 0), 0);

  return (
    <ChartCard title={title} subtitle={subtitle} isEmpty={total === 0} emptyText={emptyText}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={50}
            outerRadius={78}
            paddingAngle={3}
            dataKey="value"
            nameKey="name"
          >
            {data.map((_, idx) => (
              <Cell key={idx} fill={colors[idx % colors.length] || COLORS[idx % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #E2E8F0",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
        </PieChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function AnalyticsPieChart({
  title,
  subtitle,
  data,
  colors = ["#2563EB", "#F97316", "#10B981", "#8B5CF6", "#06B6D4", "#EF4444"],
  emptyText,
}: {
  title: string;
  subtitle?: string;
  data: Array<{ name: string; value: number }>;
  colors?: string[];
  emptyText?: string;
}) {
  const total = (data || []).reduce((acc, d) => acc + (d.value || 0), 0);

  return (
    <ChartCard title={title} subtitle={subtitle} isEmpty={total === 0} emptyText={emptyText}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            outerRadius={78}
            dataKey="value"
            nameKey="name"
            label={({ percent }) => `${Math.round((percent || 0) * 100)}%`}
            labelLine={false}
          >
            {data.map((_, idx) => (
              <Cell key={idx} fill={colors[idx % colors.length] || COLORS[idx % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #E2E8F0",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
        </PieChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
