import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-base-600 px-2 py-0.5 text-[11px] font-medium tracking-wide text-zinc-400",
        className
      )}
      {...props}
    />
  );
}
