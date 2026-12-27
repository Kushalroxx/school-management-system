"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ChevronLeft, ChevronRight } from "lucide-react"

function shiftMonth(month: string, delta: number): string {
  const [year, monthNum] = month.split("-").map(Number)
  const date = new Date(Date.UTC(year, monthNum - 1 + delta, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`
}

type Props = {
  month: string
  maxMonth: string
}

export function StudentMonthPicker({ month, maxMonth }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function setMonth(nextMonth: string) {
    if (!nextMonth || nextMonth > maxMonth) return
    const next = new URLSearchParams(searchParams.toString())
    next.set("month", nextMonth)
    router.push(`${pathname}?${next.toString()}`)
  }

  const canGoNext = month < maxMonth

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => setMonth(shiftMonth(month, -1))}
        aria-label="Previous month"
        className="inline-flex size-9 items-center justify-center rounded-lg border border-input bg-background text-foreground transition-colors hover:bg-muted"
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
      </button>

      <input
        type="month"
        max={maxMonth}
        value={month}
        onChange={(e) => setMonth(e.target.value)}
        aria-label="Select month"
        className="h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      />

      <button
        type="button"
        onClick={() => setMonth(shiftMonth(month, 1))}
        disabled={!canGoNext}
        aria-label="Next month"
        className="inline-flex size-9 items-center justify-center rounded-lg border border-input bg-background text-foreground transition-colors hover:bg-muted disabled:opacity-40"
      >
        <ChevronRight aria-hidden="true" className="size-4" />
      </button>
    </div>
  )
}