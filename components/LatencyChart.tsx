"use client";

import { Bar, BarChart, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { useNimStore } from "@/lib/store";
import { getModel, ACCENT_CLASSES } from "@/lib/models";

const ACCENT_HEX: Record<string, string> = {
  emerald: "#34d399",
  sky: "#38bdf8",
  amber: "#fbbf24",
  fuchsia: "#e879f9",
  violet: "#a78bfa",
  rose: "#fb7185",
  cyan: "#22d3ee",
  orange: "#fb923c",
};

export function LatencyChart() {
  const panels = useNimStore((s) => s.panels);
  const entries = Object.values(panels);
  const allDone = entries.length > 0 && entries.every((p) => p.status === "done" || p.status === "error");

  if (!allDone) return null;

  const data = entries
    .filter((p) => p.status === "done" && p.startedAt && p.endedAt)
    .map((p) => {
      const model = getModel(p.modelId);
      return {
        name: model?.name ?? p.modelId,
        latency: Math.round((p.endedAt! - p.startedAt!) as number),
        accent: model?.accent ?? "emerald",
      };
    });

  if (data.length < 2) return null;

  return (
    <div className="rounded-xl border border-base-700 bg-base-900 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-display text-sm font-semibold text-zinc-200">Latency comparison</h3>
        <span className="font-mono text-[11px] text-zinc-600">total ms, lower is faster</span>
      </div>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24 }}>
          <XAxis type="number" stroke="#3a3a44" tick={{ fill: "#71717a", fontSize: 11 }} />
          <YAxis
            type="category"
            dataKey="name"
            stroke="#3a3a44"
            width={130}
            tick={{ fill: "#a1a1aa", fontSize: 12 }}
          />
          <Tooltip
            contentStyle={{
              background: "#141417",
              border: "1px solid #28282f",
              borderRadius: 8,
              fontSize: 12,
              color: "#e4e4e7",
            }}
            formatter={(value: number) => [`${value}ms`, "latency"]}
            cursor={{ fill: "rgba(255,255,255,0.03)" }}
          />
          <Bar dataKey="latency" radius={[0, 4, 4, 0]} barSize={18}>
            {data.map((entry, i) => (
              <Cell key={i} fill={ACCENT_HEX[entry.accent] ?? ACCENT_HEX.emerald} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
