"use client"

export function PrintButton() {
  return (
    <button
      className="h-9 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground print:hidden"
      onClick={() => window.print()}
      type="button"
    >
      Print receipt
    </button>
  )
}
