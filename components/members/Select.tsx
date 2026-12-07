import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Native select dressed like <Input>: same height, border and type size, so
 * the phone's own picker opens (the best one for a 64-district list).
 */
export function Select({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-11 w-full min-w-0 rounded-lg border border-input bg-surface px-3 text-base text-foreground",
        "transition-ui outline-none hover:border-ink-400 focus:border-brand-600",
        "disabled:cursor-not-allowed disabled:bg-ink-100 disabled:opacity-60",
        "aria-invalid:border-danger",
        className
      )}
      {...props}
    />
  );
}
