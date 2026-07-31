"use client";

import { PanelState } from "@/lib/store";
import { formatMs, formatTps, cn } from "@/lib/utils";

function ttft(panel: PanelState): number | null {
  if (!panel.startedAt || !panel.firstTokenAt) return null;
  return panel.firstTokenAt - panel.startedAt;
}

function totalLatency(panel: PanelState): number | null {
  if (!panel.startedAt || !panel.endedAt) return null;
  return panel.endedAt - panel.startedAt;
}

function tokensPerSec(panel: PanelState): number | null {
  const latency = totalLatency(panel);
  if (!latency || latency <= 0 || panel.tokenCount === 0) return null;
  return panel.tokenCount / (latency / 1000);
}

export function MetricsBar({ panel }: { panel: PanelState }) {
  const ttftMs = ttft(panel);
  const latencyMs = totalLatency(panel);
  const tps = tokensPerSec(panel);
  const isLive = panel.status === "streaming";

  return (
    <div className="flex items-center gap-4 border-t border-base-800 px-4 py-2 font-mono text-[11px] text-zinc-500">
      <Metric label="ttft" value={ttftMs !== null ? formatMs(ttftMs) : "—"} live={isLive && ttftMs === null} />
      <Metric
        label="latency"
        value={latencyMs !== null ? formatMs(latencyMs) : isLive ? "…" : "—"}
        live={isLive}
      />
      <Metric label="tokens" value={panel.tokenCount > 0 ? String(panel.tokenCount) : "—"} live={isLive} />
      <Metric label="throughput" value={tps !== null ? formatTps(tps) : "—"} live={false} />
    </div>
  );
}

function Metric({ label, value, live }: { label: string; value: string; live: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="uppercase tracking-wider text-zinc-600">{label}</span>
      <span className={cn("tabular-nums text-zinc-300", live && "animate-pulseDot")}>{value}</span>
    </div>
  );
}
