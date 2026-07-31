export interface NimModel {
  id: string; // model id as expected by build.nvidia.com API
  name: string; // display name
  org: string;
  accent: string; // tailwind text/border color class root, e.g. "emerald"
  description: string;
}

// Model IDs verified directly against build.nvidia.com's live catalog and
// each model's own code sample as of July 24, 2026. NVIDIA still adds,
// renames, and deprecates models fairly often (one candidate for this list,
// mistralai/mixtral-8x7b-instruct-v0.1, is scheduled for deprecation within
// days of this writing and was deliberately left out) — re-check
// https://build.nvidia.com/models before relying on this long-term.
export const NIM_MODELS: NimModel[] = [
  {
    id: "nvidia/nvidia-nemotron-nano-9b-v2",
    name: "Nemotron Nano 9B v2",
    org: "NVIDIA",
    accent: "emerald",
    description: "Hybrid Transformer-Mamba design, efficient reasoning and agentic tasks",
  },
  {
    id: "meta/llama-3.3-70b-instruct",
    name: "Llama 3.3 70B",
    org: "Meta",
    accent: "sky",
    description: "Advanced LLM for reasoning, math, general knowledge, and function calling",
  },
  {
    id: "mistralai/ministral-14b-instruct-2512",
    name: "Ministral 14B",
    org: "Mistral AI",
    accent: "amber",
    description: "General purpose model tuned for chat and instruction following",
  },
  {
    id: "google/gemma-3-27b-it",
    name: "Gemma 3 27B",
    org: "Google",
    accent: "fuchsia",
    description: "Open multimodal model excelling at high-quality reasoning",
  },
  {
    id: "z-ai/glm-5.2",
    name: "GLM 5.2",
    org: "Z.ai",
    accent: "violet",
    description: "Flagship model for agentic workflows, coding, and long-horizon reasoning",
  },
  {
    id: "deepseek-ai/deepseek-v4-flash",
    name: "DeepSeek V4 Flash",
    org: "DeepSeek AI",
    accent: "rose",
    description: "284B MoE, hybrid attention, 1M-token context, tuned for fast agentic work",
  },
  {
    id: "qwen/qwen3-coder-480b-a35b-instruct",
    name: "Qwen3 Coder 480B",
    org: "Qwen",
    accent: "cyan",
    description: "Flagship agentic coding model, strong on long-context repo tasks",
  },
  {
    id: "openai/gpt-oss-120b",
    name: "GPT-OSS 120B",
    org: "OpenAI",
    accent: "orange",
    description: "Open-weight MoE reasoning model, designed to fit within 80GB GPU",
  },
];

export const DEFAULT_MODEL_IDS = [
  "nvidia/nvidia-nemotron-nano-9b-v2",
  "meta/llama-3.3-70b-instruct",
];

export function getModel(id: string): NimModel | undefined {
  return NIM_MODELS.find((m) => m.id === id);
}

// Maps accent name -> tailwind classes. Kept as an explicit map (not
// string interpolation) so Tailwind's JIT compiler can see every class name
// statically and won't purge them.
export const ACCENT_CLASSES: Record<
  string,
  { text: string; border: string; bg: string; bgSoft: string; ring: string; dot: string }
> = {
  emerald: {
    text: "text-emerald-400",
    border: "border-emerald-500/40",
    bg: "bg-emerald-500",
    bgSoft: "bg-emerald-500/10",
    ring: "ring-emerald-500/30",
    dot: "bg-emerald-400",
  },
  sky: {
    text: "text-sky-400",
    border: "border-sky-500/40",
    bg: "bg-sky-500",
    bgSoft: "bg-sky-500/10",
    ring: "ring-sky-500/30",
    dot: "bg-sky-400",
  },
  amber: {
    text: "text-amber-400",
    border: "border-amber-500/40",
    bg: "bg-amber-500",
    bgSoft: "bg-amber-500/10",
    ring: "ring-amber-500/30",
    dot: "bg-amber-400",
  },
  fuchsia: {
    text: "text-fuchsia-400",
    border: "border-fuchsia-500/40",
    bg: "bg-fuchsia-500",
    bgSoft: "bg-fuchsia-500/10",
    ring: "ring-fuchsia-500/30",
    dot: "bg-fuchsia-400",
  },
  violet: {
    text: "text-violet-400",
    border: "border-violet-500/40",
    bg: "bg-violet-500",
    bgSoft: "bg-violet-500/10",
    ring: "ring-violet-500/30",
    dot: "bg-violet-400",
  },
  rose: {
    text: "text-rose-400",
    border: "border-rose-500/40",
    bg: "bg-rose-500",
    bgSoft: "bg-rose-500/10",
    ring: "ring-rose-500/30",
    dot: "bg-rose-400",
  },
  cyan: {
    text: "text-cyan-400",
    border: "border-cyan-500/40",
    bg: "bg-cyan-500",
    bgSoft: "bg-cyan-500/10",
    ring: "ring-cyan-500/30",
    dot: "bg-cyan-400",
  },
  orange: {
    text: "text-orange-400",
    border: "border-orange-500/40",
    bg: "bg-orange-500",
    bgSoft: "bg-orange-500/10",
    ring: "ring-orange-500/30",
    dot: "bg-orange-400",
  },
};
