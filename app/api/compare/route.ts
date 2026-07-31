import { NextRequest, NextResponse } from "next/server";

export const runtime = "edge";

const NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1";

interface CompareRequestBody {
  models: string[];
  messages: { role: "user" | "system" | "assistant"; content: string }[];
  temperature?: number;
}

interface ModelResult {
  model: string;
  ok: boolean;
  content: string | null;
  error: string | null;
  latencyMs: number;
  promptTokens: number | null;
  completionTokens: number | null;
  tokensPerSec: number | null;
}

// Runs the same prompt against several models in parallel with
// stream: false, and returns one JSON payload with timing + token
// usage per model. Useful for a fast side-by-side snapshot (e.g. the
// latency bar chart) without opening N separate SSE connections.
export async function POST(req: NextRequest) {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Server is missing NVIDIA_API_KEY. Add it to your .env.local file — see .env.example.",
      },
      { status: 500 }
    );
  }

  let body: CompareRequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!Array.isArray(body.models) || body.models.length === 0 || !Array.isArray(body.messages)) {
    return NextResponse.json(
      { error: "Request must include `models` (non-empty array) and `messages`" },
      { status: 400 }
    );
  }

  const results = await Promise.all(
    body.models.map(async (model): Promise<ModelResult> => {
      const start = performance.now();
      try {
        const res = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            messages: body.messages,
            temperature: body.temperature ?? 0.7,
            top_p: 1,
            max_tokens: 1024,
            stream: false,
          }),
        });
        const latencyMs = performance.now() - start;

        if (!res.ok) {
          const text = await res.text().catch(() => "");
          return {
            model,
            ok: false,
            content: null,
            error: `HTTP ${res.status}: ${text || res.statusText}`,
            latencyMs,
            promptTokens: null,
            completionTokens: null,
            tokensPerSec: null,
          };
        }

        const data = await res.json();
        const content: string | null = data?.choices?.[0]?.message?.content ?? null;
        const promptTokens: number | null = data?.usage?.prompt_tokens ?? null;
        const completionTokens: number | null = data?.usage?.completion_tokens ?? null;
        const tokensPerSec =
          completionTokens && latencyMs > 0 ? completionTokens / (latencyMs / 1000) : null;

        return {
          model,
          ok: true,
          content,
          error: null,
          latencyMs,
          promptTokens,
          completionTokens,
          tokensPerSec,
        };
      } catch (err) {
        return {
          model,
          ok: false,
          content: null,
          error: (err as Error).message,
          latencyMs: performance.now() - start,
          promptTokens: null,
          completionTokens: null,
          tokensPerSec: null,
        };
      }
    })
  );

  return NextResponse.json({ results });
}
