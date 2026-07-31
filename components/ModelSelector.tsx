"use client";

import { ChevronDown, Cpu } from "lucide-react";
import { NIM_MODELS, ACCENT_CLASSES } from "@/lib/models";
import { useNimStore, MAX_SELECTABLE_MODELS } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export function ModelSelector() {
  const selectedModelIds = useNimStore((s) => s.selectedModelIds);
  const toggleModel = useNimStore((s) => s.toggleModel);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Cpu className="h-3.5 w-3.5" />
          {selectedModelIds.length} model{selectedModelIds.length !== 1 ? "s" : ""} selected
          <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80">
        <div className="mb-2 flex items-center justify-between px-2 pt-1">
          <span className="text-xs font-medium text-zinc-500">
            Choose 2–{MAX_SELECTABLE_MODELS} models
          </span>
          <span className="font-mono text-[11px] text-zinc-600">
            {selectedModelIds.length}/{MAX_SELECTABLE_MODELS}
          </span>
        </div>
        <div className="flex flex-col">
          {NIM_MODELS.map((model) => {
            const checked = selectedModelIds.includes(model.id);
            const disabled = !checked && selectedModelIds.length >= MAX_SELECTABLE_MODELS;
            const accent = ACCENT_CLASSES[model.accent];
            return (
              <label
                key={model.id}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-md px-2 py-2 hover:bg-base-800",
                  disabled && "cursor-not-allowed opacity-40 hover:bg-transparent"
                )}
              >
                <Checkbox
                  checked={checked}
                  disabled={disabled}
                  onCheckedChange={() => toggleModel(model.id)}
                  className="mt-0.5"
                />
                <span className="flex flex-1 flex-col">
                  <span className="flex items-center gap-2">
                    <span className={cn("h-1.5 w-1.5 rounded-full", accent.dot)} />
                    <span className="text-sm font-medium text-zinc-200">{model.name}</span>
                    <span className="text-[11px] text-zinc-600">{model.org}</span>
                  </span>
                  <span className="mt-0.5 text-xs text-zinc-500">{model.description}</span>
                </span>
              </label>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
