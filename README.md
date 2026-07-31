# NIM Playground

I built this to compare NVIDIA's free NIM models side by side, live. Type
one prompt, watch 2–4 models stream their answers in parallel, and see
latency, token count, and throughput update in real time as each one races
to finish.

Built with Next.js 14 (App Router), TypeScript, Tailwind, Zustand, and
Recharts. It talks to [build.nvidia.com](https://build.nvidia.com)'s free,
OpenAI-compatible NIM API.

## Features

- **Side-by-side streaming** — up to 4 models answer the same prompt at once, each in its own panel, via Server-Sent Events
- **Live telemetry** — time-to-first-token, total latency, token count, and tokens/sec per model
- **Model picker** — 8 NIM models pre-configured: Nemotron Nano 9B v2, Llama 3.3 70B, Ministral 14B, Gemma 3 27B, GLM 5.2, DeepSeek V4 Flash, Qwen3 Coder 480B, GPT-OSS 120B
- **Copy Python** — every panel has a button that copies a ready-to-run Python script for that exact model + prompt
- **Latency chart** — bar chart comparing total latency once a run finishes
- **Local history** — past runs are saved to `localStorage` so I can compare over time
- **"Best for" tags** — tag a model with what it's good at; saved locally per browser (see note below)
- **Keyboard shortcut** — `Cmd/Ctrl + Enter` to run
- **Responsive** — 2-column grid on desktop, stacked on mobile

## Getting a free NVIDIA API key

1. Go to [build.nvidia.com](https://build.nvidia.com) and sign in (free account).
2. Open any model's page (e.g. search "Nemotron").
3. Click **Get API Key** — it generates a key starting with `nvapi-`.
4. That key works for *every* model on the platform, not just the one you generated it from.
5. Free accounts start with a pool of API credits — keep an eye on usage from the build.nvidia.com dashboard.

## Local setup

```bash
git clone https://github.com/sethferreira-cmd/nim-playground.git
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

Redeploy after adding it. That's the only config needed — no database, no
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
  models.ts                the model catalog + accent color map
  store.ts                 zustand store: prompt, selection, per-panel
                           streaming state, history
  utils.ts                 cn() class merger, ms/tok-s formatters
```

### Why two API routes?

`/api/chat` is what the UI actually uses for the live, streaming comparison
— each panel opens its own request to it. `/api/compare` is there for
getting a fast, complete snapshot of all models at once (which is roughly
what the latency chart's data mirrors); it's also the shape I'd reach for
if I wanted to script comparisons outside the browser.

### Token counting caveat

NVIDIA's API is OpenAI-compatible. I request `stream_options: {
include_usage: true }` so the final SSE chunk carries an exact
`completion_tokens` count; until that arrives, the live token counter
increments once per streamed delta chunk as an approximation (close to,
but not guaranteed identical to, the model's actual tokenizer count).

### "Best for" tags — local only

This is a lightweight, no-backend stand-in for community voting: tags are
written to `localStorage` in your own browser, not shared across users. To
turn it into a real shared feature, swap the `readTags`/`writeTags`
functions in `BestForTags.tsx` for calls to a small API route backed by a
database (Vercel KV or Postgres would both work well).

## A note on the model list

NVIDIA adds, renames, and retires NIM models fairly often, so the IDs in
`lib/models.ts` will occasionally go stale. If a request comes back with a
404, open the model's page at
[build.nvidia.com/models](https://build.nvidia.com/models), copy the exact
`model=` string from its code sample, and swap it into the matching entry
in `lib/models.ts`.

## License

MIT — do whatever you'd like with it.
