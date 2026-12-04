/* eslint-disable react/forbid-elements -- Primitivo shadcn/ui do piloto RF-402 (ADR 0049). */
// Fonte: https://ui.shadcn.com/r/styles/new-york-v4/input.json
import * as React from "react"
import { cn } from "./cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-md border border-[var(--color-border)] bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none selection:bg-[var(--color-text-primary)] selection:text-[var(--color-background-surface)] file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-[color-mix(in_srgb,var(--color-border)_30%,transparent)]",
        "focus-visible:border-[var(--color-text-secondary)] focus-visible:ring-[3px] focus-visible:ring-[color-mix(in_srgb,var(--color-text-secondary)_50%,transparent)]",
        "aria-invalid:border-[var(--color-text-primary)] aria-invalid:ring-[color-mix(in_srgb,var(--color-text-primary)_20%,transparent)] dark:aria-invalid:ring-[color-mix(in_srgb,var(--color-text-primary)_40%,transparent)]",
        className
      )}
      {...props}
    />
  )
}

export { Input }
