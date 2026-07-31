"use client";

import { useEffect, useRef } from "react";
import { RotateCw, AlertCircle } from "lucide-react";
import { getModel, ACCENT_CLASSES } from "@/lib/models";
import { useNimStore } from "@/lib/store";
import { MetricsBar } from "@/components/MetricsBar";
import { CodeExporter } from "@/components/CodeExporter";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ChatPanel({ modelId }: { modelId: string }) {
  const model = getModel(modelId);
  const accent = ACCENT_CLASSES[model?.accent ?? "emerald"];

  const runId = useNimStore((s) => s.runId);
  const activePrompt = useNimStore((s) => s.activePrompt);
  const temperature = useNimStore((s) => s.temperature);
  const panel = useNimStore((s) => s.panels[modelId]);
  const updatePanel = useNimStore((s) => s.updatePanel);
  const addHistoryEntry = useNimStore((s) => s.addHistoryEntry);

  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const attemptRef = useRef(0);

  useEffect(() => {
    if (!activePrompt || !panel) return;
    attemptRef.current += 1;
    runStream(attemptRef.current);
    return () => abortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId, activePrompt, modelId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [panel?.content]);

  async function runStream(attempt: number) {
    if (!model) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const startedAt = performance.now();
    updatePanel(modelId, {
      status: "streaming",
      content: "",
      error: null,
      startedAt,
      firstTokenAt: null,
      endedAt: null,
      tokenCount: 0,
    });

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          model: modelId,
          messages: [{ role: "user", content: activePrompt }],
          temperature,
        }),
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(data.error || `Request failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let content = "";
      let tokenCount = 0;
      let firstTokenAt: number | null = null;

      while (true) {
        if (attempt !== attemptRef.current) return; // superseded by a newer run
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const payload = trimmed.slice(5).trim();
          if (payload === "[DONE]") continue;

          try {
            const json = JSON.parse(payload);
            const delta: string | undefined = json?.choices?.[0]?.delta?.content;
            if (delta) {
              if (firstTokenAt === null) firstTokenAt = performance.now();
              content += delta;
              tokenCount += 1;
              updatePanel(modelId, {
                content,
                firstTokenAt,
                tokenCount,
              });
            }
            // Final chunk may carry usage stats (stream_options.include_usage)
            if (json?.usage?.completion_tokens) {
              tokenCount = json.usage.completion_tokens;
            }
          } catch {
            // ignore malformed/partial SSE fragments
          }
        }
      }

      updatePanel(modelId, {
        status: "done",
        endedAt: performance.now(),
        tokenCount,
      });

      const finalPanel = useNimStore.getState().panels[modelId];
      const latencyMs =
        finalPanel.startedAt && finalPanel.endedAt
          ? finalPanel.endedAt - finalPanel.startedAt
          : null;
      addHistoryEntry({
        id: `${Date.now()}-${modelId}`,
        prompt: activePrompt,
        timestamp: Date.now(),
        modelIds: [modelId],
        results: [
          {
            modelId,
            latencyMs,
            tokensPerSec:
              latencyMs && latencyMs > 0 ? tokenCount / (latencyMs / 1000) : null,
            tokenCount,
          },
        ],
      });
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      updatePanel(modelId, {
        status: "error",
        error: (err as Error).message || "Something went wrong",
        endedAt: performance.now(),
      });
    }
  }

  if (!model || !panel) return null;

  return (
    <div className="flex h-full min-h-[420px] flex-col overflow-hidden rounded-xl border border-base-700 bg-base-900">
      <header
        className={cn(
          "flex items-center justify-between border-b px-4 py-3",
          accent.border,
          accent.bgSoft
        )}
      >
        <div className="flex items-center gap-2">
          <span className={cn("h-2 w-2 rounded-full", accent.dot, panel.status === "streaming" && "animate-pulseDot")} />
          <span className="font-display text-sm font-semibold text-zinc-100">{model.name}</span>
          <span className="text-[11px] text-zinc-500">{model.org}</span>
        </div>
        <div className="flex items-center gap-2">
          {panel.status === "streaming" && (
            <span className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">
              streaming
            </span>
          )}
          <CodeExporter modelId={modelId} prompt={activePrompt || "Explain how transformers work."} temperature={temperature} />
        </div>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto scroll-smooth px-4 py-4">
        {panel.status === "idle" && (
          <p className="text-sm text-zinc-600">Waiting for prompt…</p>
        )}

        {panel.status === "streaming" && panel.content.length === 0 && (
          <ThinkingIndicator accentDot={accent.dot} />
        )}

        {panel.content.length > 0 && (
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">
            {panel.content}
            {panel.status === "streaming" && (
              <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-blink bg-zinc-400 align-middle" />
            )}
          </p>
        )}

        {panel.status === "error" && (
          <div className="flex flex-col items-start gap-3 rounded-lg border border-rose-500/30 bg-rose-500/5 p-3">
            <div className="flex items-start gap-2 text-sm text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{panel.error}</span>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={() => {
                attemptRef.current += 1;
                runStream(attemptRef.current);
              }}
            >
              <RotateCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </div>
        )}
      </div>

      <MetricsBar panel={panel} />
    </div>
  );
}

function ThinkingIndicator({ accentDot }: { accentDot: string }) {
  return (
    <div className="flex items-center gap-1.5 text-sm text-zinc-500">
      <span>Thinking</span>
      <span className="flex gap-0.5">
        <span className={cn("h-1 w-1 rounded-full", accentDot, "animate-pulseDot [animation-delay:0ms]")} />
        <span className={cn("h-1 w-1 rounded-full", accentDot, "animate-pulseDot [animation-delay:200ms]")} />
        <span className={cn("h-1 w-1 rounded-full", accentDot, "animate-pulseDot [animation-delay:400ms]")} />
      </span>
    </div>
  );
}
