"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { ACCENT_CLASSES, NimModel } from "@/lib/models";
import { cn } from "@/lib/utils";

const TAGS_KEY = "nim-playground-best-for-tags";
type TagStore = Record<string, string[]>;

function readTags(): TagStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(TAGS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeTags(tags: TagStore) {
  try {
    window.localStorage.setItem(TAGS_KEY, JSON.stringify(tags));
  } catch {
    // ignore
  }
}

// A lightweight, local-only stand-in for community voting: tags persist in
// this browser via localStorage. Swap readTags/writeTags for API calls to
// make votes actually shared across users.
export function BestForTags({ model }: { model: NimModel }) {
  const [tags, setTags] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);
  const accent = ACCENT_CLASSES[model.accent];

  useEffect(() => {
    setTags(readTags()[model.id] ?? []);
  }, [model.id]);

  function addTag() {
    const value = draft.trim().toLowerCase();
    if (!value || tags.includes(value)) {
      setDraft("");
      setAdding(false);
      return;
    }
    const next = [...tags, value].slice(-6);
    setTags(next);
    const all = readTags();
    all[model.id] = next;
    writeTags(all);
    setDraft("");
    setAdding(false);
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {tags.map((tag) => (
        <span
          key={tag}
          className={cn(
            "rounded-full border px-2 py-0.5 text-[11px]",
            accent.border,
            accent.text
          )}
        >
          {tag}
        </span>
      ))}
      {adding ? (
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={addTag}
          onKeyDown={(e) => {
            if (e.key === "Enter") addTag();
            if (e.key === "Escape") setAdding(false);
          }}
          placeholder="e.g. coding"
          maxLength={20}
          className="w-20 rounded-full border border-base-600 bg-base-850 px-2 py-0.5 text-[11px] text-zinc-200 outline-none"
        />
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="flex items-center gap-0.5 rounded-full border border-dashed border-base-600 px-2 py-0.5 text-[11px] text-zinc-600 hover:border-zinc-500 hover:text-zinc-400"
        >
          <Plus className="h-2.5 w-2.5" />
          best for…
        </button>
      )}
    </div>
  );
}
