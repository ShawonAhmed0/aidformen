import * as React from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Native select dressed like <Input>: same height, border and type size, so
 * the phone's own picker opens (the best one for a 64-district list). Only
 * the arrow is ours, since each browser draws its own.
 */
export function Select({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <span className="relative block">
      <select
        className={cn(
          "h-11 w-full min-w-0 appearance-none truncate rounded-lg border border-input bg-surface pr-10 pl-3 text-base text-foreground",
          "transition-ui outline-none hover:border-ink-400 focus:border-brand-600",
          "disabled:cursor-not-allowed disabled:bg-ink-100 disabled:opacity-60",
          "aria-invalid:border-danger",
          className
        )}
        {...props}
      />
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-500"
        aria-hidden="true"
      />
    </span>
  );
}
