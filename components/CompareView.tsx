"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, History, Trash2, Sparkles } from "lucide-react";
import { useNimStore } from "@/lib/store";
import { getModel, ACCENT_CLASSES } from "@/lib/models";
import { ModelSelector } from "@/components/ModelSelector";
import { ChatPanel } from "@/components/ChatPanel";
import { LatencyChart } from "@/components/LatencyChart";
import { BestForTags } from "@/components/BestForTags";
import { Button } from "@/components/ui/button";
import { formatMs, formatTps, cn } from "@/lib/utils";

export function CompareView() {
  const prompt = useNimStore((s) => s.prompt);
  const setPrompt = useNimStore((s) => s.setPrompt);
  const temperature = useNimStore((s) => s.temperature);
  const setTemperature = useNimStore((s) => s.setTemperature);
  const selectedModelIds = useNimStore((s) => s.selectedModelIds);
  const canRun = useNimStore((s) => s.canRun);
  const submit = useNimStore((s) => s.submit);
  const runId = useNimStore((s) => s.runId);
  const history = useNimStore((s) => s.history);
  const loadHistory = useNimStore((s) => s.loadHistory);
  const clearHistory = useNimStore((s) => s.clearHistory);

  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    function handleKeydown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        if (canRun()) submit();
      }
    }
    window.addEventListener("keydown", handleKeydown);
    return () => window.removeEventListener("keydown", handleKeydown);
  }, [canRun, submit]);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 md:px-6 lg:py-12">
      <header className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-emerald-400" />
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-500">
            build.nvidia.com · free tier
          </span>
        </div>
        <h1 className="font-display text-2xl font-semibold text-zinc-50 md:text-3xl">
          NIM Playground
        </h1>
        <p className="max-w-2xl text-sm text-zinc-500">
          Send one prompt to up to four NVIDIA NIM models at once and watch them race,
          token by token, with live latency and throughput telemetry.
        </p>
      </header>

      <div className="rounded-xl border border-base-700 bg-base-900 p-4">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask something every model should be able to answer differently…"
          rows={3}
          className="w-full resize-none bg-transparent text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
        />
        <div className="mt-3 flex flex-col gap-3 border-t border-base-800 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <ModelSelector />
            <label className="flex items-center gap-2 text-xs text-zinc-500">
              temp
              <input
                type="range"
                min={0}
                max={1}
                step={0.1}
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                className="w-24 accent-emerald-500"
              />
              <span className="w-7 font-mono tabular-nums text-zinc-400">
                {temperature.toFixed(1)}
              </span>
            </label>
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5"
              onClick={() => setShowHistory((v) => !v)}
            >
              <History className="h-3.5 w-3.5" />
              History
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden font-mono text-[11px] text-zinc-600 sm:inline">
              ⌘/Ctrl + Enter
            </span>
            <Button onClick={submit} disabled={!canRun()} className="gap-1.5">
              Compare
              <ArrowUpRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {selectedModelIds.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {selectedModelIds.map((id) => {
            const model = getModel(id);
            if (!model) return null;
            const accent = ACCENT_CLASSES[model.accent];
            return (
              <div
                key={id}
                className={cn(
                  "flex items-center gap-2 rounded-lg border bg-base-900 px-3 py-1.5",
                  accent.border
                )}
              >
                <span className="text-xs font-medium text-zinc-300">{model.name}</span>
                <BestForTags model={model} />
              </div>
            );
          })}
        </div>
      )}

      {showHistory && (
        <div className="rounded-xl border border-base-700 bg-base-900 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-zinc-200">
              Recent runs
            </h3>
            {history.length > 0 && (
              <Button size="sm" variant="ghost" className="gap-1.5 text-zinc-500" onClick={clearHistory}>
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </Button>
            )}
          </div>
          {history.length === 0 ? (
            <p className="text-sm text-zinc-600">
              Nothing yet — run a comparison and it'll show up here (saved locally in your browser).
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-base-800">
              {history.slice(0, 10).map((entry) => (
                <li key={entry.id} className="flex flex-col gap-1 py-2.5">
                  <p className="truncate text-sm text-zinc-300">{entry.prompt}</p>
                  <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-zinc-500">
                    {entry.results.map((r) => {
                      const model = getModel(r.modelId);
                      return (
                        <span key={r.modelId} className="tabular-nums">
                          {model?.name ?? r.modelId}:{" "}
                          {r.latencyMs !== null ? formatMs(r.latencyMs) : "—"} ·{" "}
                          {r.tokensPerSec !== null ? formatTps(r.tokensPerSec) : "—"}
                        </span>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {runId > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {selectedModelIds.map((id) => (
            <ChatPanel key={`${id}-${runId}`} modelId={id} />
          ))}
        </div>
      )}

      {runId > 0 && <LatencyChart />}
    </div>
  );
}
