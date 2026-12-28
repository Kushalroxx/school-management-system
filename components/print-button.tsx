"use client"

import { Printer } from "lucide-react"

export function PrintButton({
  label = "Print receipt",
}: {
  label?: string
}) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90 print:hidden"
    >
      <Printer aria-hidden="true" className="size-3.5" />
      {label}
    </button>
  )
}
