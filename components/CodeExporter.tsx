"use client";

import { useState } from "react";
import { Code2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function buildSnippet(modelId: string, prompt: string, temperature: number): string {
  const safePrompt = prompt.trim().length > 0 ? prompt : "Explain how transformers work.";
  return `from openai import OpenAI

# Get a free API key at https://build.nvidia.com
client = OpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key="YOUR_NVIDIA_API_KEY",
)

response = client.chat.completions.create(
    model="${modelId}",
    messages=[{"role": "user", "content": ${JSON.stringify(safePrompt)}}],
    temperature=${temperature},
    top_p=1,
    max_tokens=1024,
    stream=True,
)

for chunk in response:
    delta = chunk.choices[0].delta.content
    if delta:
        print(delta, end="", flush=True)
`;
}

export function CodeExporter({
  modelId,
  prompt,
  temperature,
  className,
}: {
  modelId: string;
  prompt: string;
  temperature: number;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const snippet = buildSnippet(modelId, prompt, temperature);
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard API unavailable — silently no-op, button just won't confirm
    }
  }

  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={handleCopy}
      title="Copy ready-to-run Python code for this model"
      className={cn("gap-1.5 text-zinc-500 hover:text-zinc-200", className)}
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Code2 className="h-3.5 w-3.5" />}
      {copied ? "Copied" : "Copy Python"}
    </Button>
  );
}
