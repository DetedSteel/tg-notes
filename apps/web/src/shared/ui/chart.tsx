"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface ChartSlice {
  id: string;
  label: string;
  value: number;
  color: string;
}

export interface ChartPoint {
  label: string;
  value?: number;
  income?: number;
  expense?: number;
  net?: number;
}

export interface BarSeries {
  dataKey: "value" | "income" | "expense" | "net";
  label: string;
  color?: string;
}

/**
 * Recharts needs concrete colours, so the CSS custom properties of the active
 * theme are read on mount and on class, data-theme or inline palette changes.
 */
function useThemeColors() {
  const [colors, setColors] = useState({
    accent: "var(--accent)",
    muted: "var(--muted)",
    separator: "var(--separator)",
    surface: "var(--surface)",
    foreground: "var(--foreground)",
  });

  useEffect(() => {
    const read = () => {
      const style = getComputedStyle(document.documentElement);
      const pick = (name: string, fallback: string) =>
        style.getPropertyValue(name).trim() || fallback;
      setColors({
        accent: pick("--accent", "var(--accent)"),
        muted: pick("--muted", "var(--muted)"),
        separator: pick("--separator", "var(--separator)"),
        surface: pick("--surface", "var(--surface)"),
        foreground: pick("--foreground", "var(--foreground)"),
      });
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme", "style"],
    });
    return () => observer.disconnect();
  }, []);

  return colors;
}

type TooltipFormatter = NonNullable<
  React.ComponentProps<typeof Tooltip>["formatter"]
>;

/**
 * Recharts hands the formatter a loosely typed value (it may be an array for
 * stacked series), so it is narrowed to a number here before formatting.
 */
function makeFormatter(format?: (value: number) => string): TooltipFormatter {
  return ((value: unknown) => {
    const numeric = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(numeric)) return String(value ?? "");
    return format ? format(numeric) : String(numeric);
  }) as TooltipFormatter;
}

function useTooltipStyle() {
  const colors = useThemeColors();
  return {
    contentStyle: {
      background: colors.surface,
      border: `1px solid ${colors.separator}`,
      borderRadius: 12,
      color: colors.foreground,
      fontSize: 12,
    },
    labelStyle: { color: colors.muted },
    itemStyle: { color: colors.foreground },
    wrapperStyle: { zIndex: 50, outline: "none" },
  };
}

export function DonutChart({
  slices,
  height = 220,
  formatValue,
  centerLabel,
  centerValue,
}: {
  slices: ChartSlice[];
  height?: number;
  formatValue?: (value: number) => string;
  centerLabel?: string;
  centerValue?: string;
}) {
  const tooltip = useTooltipStyle();
  const colors = useThemeColors();

  if (!slices.length) return null;

  return (
    <div className="relative w-full" style={{ height }}>
      {(centerValue || centerLabel) && (
        <div className="pointer-events-none absolute inset-0 z-0 flex flex-col items-center justify-center">
          {centerValue && (
            <span className="text-lg font-bold tabular-nums">
              {centerValue}
            </span>
          )}
          {centerLabel && (
            <span className="text-xs text-muted">{centerLabel}</span>
          )}
        </div>
      )}
      <div className="relative z-10 h-full w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="label"
              innerRadius="62%"
              outerRadius="90%"
              paddingAngle={1}
              stroke={colors.surface}
              strokeWidth={2}
              isAnimationActive={false}
            >
              {slices.map((slice) => (
                <Cell key={slice.id} fill={slice.color} />
              ))}
            </Pie>
            <Tooltip {...tooltip} formatter={makeFormatter(formatValue)} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function BarSeriesChart({
  points,
  height = 180,
  formatValue,
  series,
}: {
  points: ChartPoint[];
  height?: number;
  formatValue?: (value: number) => string;
  series?: BarSeries[];
}) {
  const colors = useThemeColors();
  const tooltip = useTooltipStyle();
  const bars = series?.length
    ? series
    : [{ dataKey: "value" as const, label: "", color: colors.accent }];
  const grouped = bars.length > 1;

  if (!points.length) return null;

  return (
    <div className="w-full">
      {grouped && (
        <div className="mb-1 flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs text-muted">
          {bars.map((item) => (
            <span
              key={item.dataKey}
              className="inline-flex items-center gap-1.5"
            >
              <span
                aria-hidden
                className="size-2 shrink-0 rounded-sm"
                style={{ background: item.color || colors.accent }}
              />
              {item.label}
            </span>
          ))}
        </div>
      )}
      <div className="w-full" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={points}
            margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
            barCategoryGap={grouped ? "18%" : "10%"}
            barGap={grouped ? 2 : 4}
          >
            <CartesianGrid vertical={false} stroke={colors.separator} />
            <XAxis
              dataKey="label"
              tick={{ fill: colors.muted, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              width={44}
              tick={{ fill: colors.muted, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              {...tooltip}
              cursor={{ fill: colors.separator, opacity: 0.4 }}
              formatter={makeFormatter(formatValue)}
            />
            {grouped && <ReferenceLine y={0} stroke={colors.separator} />}
            {bars.map((item) => (
              <Bar
                key={item.dataKey}
                dataKey={item.dataKey}
                name={item.label || undefined}
                fill={item.color || colors.accent}
                radius={[4, 4, 0, 0]}
                maxBarSize={grouped ? 18 : 28}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function LineSeriesChart({
  points,
  height = 200,
  color,
  goal,
  formatValue,
}: {
  points: ChartPoint[];
  height?: number;
  color?: string;
  /** Draws a dashed reference line, used by metric targets. */
  goal?: number;
  formatValue?: (value: number) => string;
}) {
  const colors = useThemeColors();
  const tooltip = useTooltipStyle();

  if (!points.length) return null;

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={colors.separator} />
          <XAxis
            dataKey="label"
            tick={{ fill: colors.muted, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            width={44}
            domain={["auto", "auto"]}
            tick={{ fill: colors.muted, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip {...tooltip} formatter={makeFormatter(formatValue)} />
          {goal !== undefined && (
            <ReferenceLine
              y={goal}
              stroke={colors.muted}
              strokeDasharray="4 4"
            />
          )}
          <Line
            type="monotone"
            dataKey="value"
            stroke={color || colors.accent}
            strokeWidth={2}
            dot={{ r: 3 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
