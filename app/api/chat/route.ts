import { NextRequest } from "next/server";

export const runtime = "edge";

const NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1";

interface ChatRequestBody {
  model: string;
  messages: { role: "user" | "system" | "assistant"; content: string }[];
  temperature?: number;
}

// Proxies a single chat completion request to build.nvidia.com with
// streaming enabled, and pipes the upstream SSE stream straight back to
// the client. Keeping this as a raw passthrough (rather than buffering
// and re-encoding) keeps latency measurements on the client meaningful.
export async function POST(req: NextRequest) {
  const apiKey = process.env.NVIDIA_API_KEY;

  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error:
          "Server is missing NVIDIA_API_KEY. Add it to your .env.local file — see .env.example.",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  let body: ChatRequestBody;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!body.model || !Array.isArray(body.messages)) {
    return new Response(
      JSON.stringify({ error: "Request must include `model` and `messages`" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body: JSON.stringify({
        model: body.model,
        messages: body.messages,
        temperature: body.temperature ?? 0.7,
        top_p: 1,
        max_tokens: 1024,
        stream: true,
        stream_options: { include_usage: true },
      }),
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: `Could not reach NVIDIA API: ${(err as Error).message}`,
      }),
      { status: 502, headers: { "Content-Type": "application/json" } }
    );
  }

  if (!upstream.ok || !upstream.body) {
    const text = await upstream.text().catch(() => "");
    return new Response(
      JSON.stringify({
        error: `NVIDIA API returned ${upstream.status}: ${text || upstream.statusText}`,
      }),
      { status: upstream.status, headers: { "Content-Type": "application/json" } }
    );
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
