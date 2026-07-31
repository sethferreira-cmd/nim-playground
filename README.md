# NIM Playground

Compare NVIDIA NIM models side by side, live. Send one prompt, watch 2–4
models stream their answers in parallel, and see latency / tokens /
throughput telemetry update in real time.

Built with Next.js 14 (App Router), TypeScript, Tailwind, Zustand, and
Recharts. Talks to [build.nvidia.com](https://build.nvidia.com)'s free,
OpenAI-compatible NIM API.

## Features

- **Side-by-side streaming** — up to 4 models answer the same prompt at once, each in its own panel, via Server-Sent Events
- **Live telemetry** — time-to-first-token, total latency, token count, and tokens/sec per model
- **Model picker** — 8 NIM models pre-configured, IDs verified against build.nvidia.com's live catalog (Nemotron Nano 9B v2, Llama 3.3 70B, Ministral 14B, Gemma 3 27B, GLM 5.2, DeepSeek V4 Flash, Qwen3 Coder 480B, GPT-OSS 120B)
- **Copy Python** — every panel has a button that copies a ready-to-run Python script for that exact model + prompt
- **Latency chart** — bar chart comparing total latency once a run finishes
- **Local history** — past runs are saved to `localStorage` so you can compare over time
- **"Best for" tags** — tag a model with what it's good at; saved locally per browser (see note below)
- **Keyboard shortcut** — `Cmd/Ctrl + Enter` to run
- **Responsive** — 2-column grid on desktop, stacked on mobile

## Getting a free NVIDIA API key

1. Go to [build.nvidia.com](https://build.nvidia.com) and sign in (free account).
2. Open any model's page (e.g. search "Nemotron").
3. Click **Get API Key** — it generates a key starting with `nvapi-`.
4. This key works for *every* model on the platform, not just the one you generated it from.
5. Free accounts start with a pool of API credits; check your usage on the build.nvidia.com dashboard.

## Local setup

```bash
git clone <this-repo>
cd nim-playground
npm install
cp .env.example .env.local
# paste your key into .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploying to Vercel

```bash
npm i -g vercel
vercel
```

Or via the dashboard: import the repo at [vercel.com/new](https://vercel.com/new), then
add an environment variable:

| Name | Value |
|---|---|
| `NVIDIA_API_KEY` | your `nvapi-...` key |

Redeploy after adding it. That's the only required config — no database, no
extra services.

## How it's put together

```
app/
  api/chat/route.ts       one model, streamed — proxies build.nvidia.com's
                           /chat/completions with stream:true and pipes the
                           raw SSE response back to the browser
  api/compare/route.ts    all selected models, non-streamed — fires them in
                           parallel with Promise.all and returns one JSON
                           payload with latency + usage per model
  page.tsx                renders <CompareView />

components/
  CompareView.tsx          prompt box, model picker, temperature slider,
                           the panel grid, latency chart, history drawer
  ChatPanel.tsx            opens the SSE connection for one model, parses
                           delta chunks, tracks timing, renders the stream
  MetricsBar.tsx           per-panel ttft / latency / tokens / throughput
  ModelSelector.tsx        multi-select popover, capped at 4 models
  CodeExporter.tsx         builds + copies the Python snippet
  LatencyChart.tsx         recharts bar chart, shown once a run completes
  BestForTags.tsx          local tag pills per model

lib/
  models.ts                the hardcoded model catalog + accent color map
  store.ts                 zustand store: prompt, selection, per-panel
                           streaming state, history
  utils.ts                 cn() class merger, ms/tok-s formatters
```

### Why two API routes?

`/api/chat` is what the UI actually uses for the live, streaming comparison —
each panel opens its own request to it. `/api/compare` is a convenience
endpoint for getting a fast, complete snapshot of all models at once
(what the latency chart's data ultimately mirrors); it's also the shape
you'd reach for if you wanted to script comparisons outside the browser.

### Token counting caveat

NVIDIA's API is OpenAI-compatible. We request `stream_options: {
include_usage: true }` so the final SSE chunk carries an exact
`completion_tokens` count; until that arrives, the live token counter
increments once per streamed delta chunk as an approximation (this is very
close to, but not guaranteed identical to, the model's actual tokenizer
count).

### "Best for" tags — local only

This ships as a lightweight, no-backend stand-in for community voting:
tags are written to `localStorage` in your own browser, not shared across
users. To make it a real shared feature, swap the `readTags`/`writeTags`
functions in `BestForTags.tsx` for calls to a small API route backed by a
database (e.g. Vercel KV or Postgres).

## Notes on the model list

Model IDs in `lib/models.ts` were checked directly against build.nvidia.com's
live catalog and each model's own code sample on July 24, 2026 — every ID
was confirmed working at that time, and one popular candidate
(`mistralai/mixtral-8x7b-instruct-v0.1`) was deliberately left out because
its model card showed a deprecation date just days away. Even so, NVIDIA
adds, renames, and retires NIM models often. If a request comes back with a
404 (as it will for a genuinely retired model — NVIDIA's error looks like
`{"status":404,"title":"Not Found","detail":"Function '...' not found for
account '...'"}`), open the model's page at
[build.nvidia.com/models](https://build.nvidia.com/models), copy the exact
`model=` string from its code sample, and swap it into the corresponding
entry in `lib/models.ts`.

## License

MIT — do whatever you'd like with it.
