"use client"

import { useMemo, useState } from "react"
import { Download, Printer, Search } from "lucide-react"
import type { YearlyStudentRow } from "@/lib/attendance/queries/summaries"
import {
  formatStatusDate,
  getStatusLabel,
} from "@/lib/studentLifecycle/format"

type ViewMode = "totals" | "months"
type RowFilter = "all" | "below75" | "perfect"
type SortKey = "roll" | "lowest" | "absent" | "name"

type Props = {
  sectionLabel: string
  academicYearLabel: string
  workingDaysRecorded: number
  months: string[]
  monthDaysRecorded: Record<string, number>
  rows: YearlyStudentRow[]
  onJumpToMonth: (month: string) => void
}

function escapeCsvCell(value: string | number) {
  const str = String(value)
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str
  return `"${neutralized.replaceAll('"', '""')}"`
}

function formatMonthShort(month: string) {
  const [y, m] = month.split("-").map(Number)
  const label = new Intl.DateTimeFormat("en-IN", {
    month: "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, 1)))
  return `${label} '${String(y).slice(-2)}`
}

export function YearlySummary({
  sectionLabel,
  academicYearLabel,
  workingDaysRecorded,
  months,
  monthDaysRecorded,
  rows,
  onJumpToMonth,
}: Props) {
  const [viewMode, setViewMode] = useState<ViewMode>("totals")
  const [rowFilter, setRowFilter] = useState<RowFilter>("all")
  const [sortKey, setSortKey] = useState<SortKey>("roll")
  const [query, setQuery] = useState("")

  const summaryStats = useMemo(() => {
    const withData = rows.filter((r) => r.totalDays > 0)
    const avgPct =
      withData.length > 0
        ? Math.round(
            withData.reduce((sum, r) => sum + r.percentage, 0) / withData.length
          )
        : 0
    const below75Count = withData.filter((r) => r.percentage < 75).length
    const perfectCount = withData.filter((r) => r.absentDays === 0).length
    return { avgPct, below75Count, perfectCount, hasData: withData.length > 0 }
  }, [rows])

  const visibleRows = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = rows.filter((row) => {
      if (
        rowFilter === "below75" &&
        (row.totalDays === 0 || row.percentage >= 75)
      ) {
        return false
      }
      if (
        rowFilter === "perfect" &&
        (row.totalDays === 0 || row.absentDays > 0)
      ) {
        return false
      }
      if (!q) return true
      return (
        row.studentName.toLowerCase().includes(q) ||
        row.rollNumber.toLowerCase().includes(q) ||
        row.studentNumber.toLowerCase().includes(q)
      )
    })

    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case "lowest":
          return a.percentage - b.percentage || b.absentDays - a.absentDays
        case "absent":
          return b.absentDays - a.absentDays || a.percentage - b.percentage
        case "name":
          return a.studentName.localeCompare(b.studentName)
        default:
          return a.rollNumber.localeCompare(b.rollNumber, undefined, {
            numeric: true,
          })
      }
    })
  }, [rows, query, rowFilter, sortKey])

  function handleExportCsv() {
    const headers = [
      "Roll Number",
      "Student ID",
      "Student Name",
      ...months.map((m) => `${formatMonthShort(m)} %`),
      "Present",
      "Absent",
      "Total Days",
      "Attendance %",
    ]
    const csvRows = [
      headers.map(escapeCsvCell).join(","),
      ...rows.map((row) =>
        [
          row.rollNumber,
          row.studentNumber,
          row.studentName,
          ...months.map((m) => {
            const cell = row.monthlyBreakdown[m]
            return cell && cell.total > 0 ? `${cell.percentage}%` : ""
          }),
          row.presentDays,
          row.absentDays,
          row.totalDays,
          row.totalDays > 0 ? `${row.percentage}%` : "",
        ]
          .map(escapeCsvCell)
          .join(",")
      ),
    ]

    const blob = new Blob([csvRows.join("\n")], {
      type: "text/csv;charset=utf-8;",
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `attendance-ay-${academicYearLabel}-${sectionLabel.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-muted/20 p-10 text-center">
        <p className="text-sm font-medium text-foreground">
          No students enrolled in {sectionLabel}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Days recorded
          </p>
          <p className="mt-1 text-2xl font-bold text-foreground">
            {workingDaysRecorded}
          </p>
          <p className="text-xs text-muted-foreground">
            AY {academicYearLabel} ({months.length}{" "}
            {months.length === 1 ? "month" : "months"})
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Class average
          </p>
          <p className="mt-1 text-2xl font-bold text-primary">
            {summaryStats.hasData ? `${summaryStats.avgPct}%` : "No data"}
          </p>
          <p className="text-xs text-muted-foreground">
            Across {rows.length} students
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Below 75% (watch)
          </p>
          <p className="mt-1 text-2xl font-bold text-destructive">
            {summaryStats.below75Count}
          </p>
          <p className="text-xs text-muted-foreground">Info only</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">
            100% present
          </p>
          <p className="mt-1 text-2xl font-bold text-foreground">
            {summaryStats.perfectCount}
          </p>
          <p className="text-xs text-muted-foreground">Full session so far</p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 print:hidden lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative sm:w-56">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search student..."
              className="w-full rounded-lg border border-input bg-background py-1.5 pr-3 pl-9 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
            aria-label="Sort students"
            className="rounded-lg border border-input bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="roll">Sort: Roll no.</option>
            <option value="lowest">Sort: Lowest %</option>
            <option value="absent">Sort: Most absent</option>
            <option value="name">Sort: Name</option>
          </select>

          <div className="flex rounded-lg border border-border bg-muted/40 p-1">
            {(
              [
                { key: "all", label: "All" },
                {
                  key: "below75",
                  label: `<75% (${summaryStats.below75Count})`,
                },
                { key: "perfect", label: "100%" },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setRowFilter(f.key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  rowFilter === f.key
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-border bg-muted/40 p-1">
            <button
              type="button"
              onClick={() => setViewMode("totals")}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                viewMode === "totals"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Totals
            </button>
            <button
              type="button"
              onClick={() => setViewMode("months")}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                viewMode === "months"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Month-by-Month
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
          >
            <Download className="size-3.5" />
            CSV
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
          >
            <Printer className="size-3.5" />
            Print
          </button>
        </div>
      </div>

      {workingDaysRecorded === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/20 p-10 text-center">
          <p className="text-sm font-medium text-foreground">
            No attendance saved in AY {academicYearLabel} yet
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Switch to Daily Register to start recording attendance for this
            section.
          </p>
        </div>
      ) : viewMode === "totals" ? (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Roll</th>
                <th className="px-4 py-3 font-medium">Student</th>
                <th className="px-4 py-3 text-right font-medium">Present</th>
                <th className="px-4 py-3 text-right font-medium">Absent</th>
                <th className="px-4 py-3 text-right font-medium">Recorded</th>
                <th className="min-w-36 px-4 py-3 text-right font-medium">
                  Session %
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visibleRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-xs text-muted-foreground"
                  >
                    No students match your search or filter.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => {
                  const low = row.totalDays > 0 && row.percentage < 75
                  return (
                    <tr key={row.applicationId} className="hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium text-foreground">
                        {row.rollNumber}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">
                          {row.studentName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {row.studentNumber}
                        </p>
                        {row.studentStatus !== "active" ? (
                          <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                            {getStatusLabel(row.studentStatus)} ·{" "}
                            {formatStatusDate(row.statusChangedAt)}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-primary">
                        {row.presentDays}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-destructive">
                        {row.absentDays}
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground">
                        {row.totalDays}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2.5">
                          <div className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-muted sm:block">
                            <div
                              className={`h-full rounded-full ${
                                low ? "bg-destructive" : "bg-primary"
                              }`}
                              style={{ width: `${row.percentage}%` }}
                            />
                          </div>
                          <span
                            className={`inline-flex min-w-12 justify-center rounded-md px-2 py-0.5 text-xs font-semibold ${
                              low
                                ? "bg-destructive/10 text-destructive"
                                : "bg-muted text-foreground"
                            }`}
                          >
                            {row.totalDays > 0 ? `${row.percentage}%` : "—"}
                          </span>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground print:hidden">
            Tip: Click any month header to open its full monthly report.
          </p>
          <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="sticky left-0 z-10 bg-muted/95 px-3 py-2.5 font-medium">
                    Student
                  </th>
                  {months.map((m) => (
                    <th key={m} className="px-2 py-2 text-center font-medium">
                      <button
                        type="button"
                        onClick={() => onJumpToMonth(m)}
                        title={`Open monthly totals for ${m}`}
                        className="whitespace-nowrap rounded px-1.5 py-1 hover:bg-background hover:text-primary"
                      >
                        <span className="block">{formatMonthShort(m)}</span>
                        <span className="block text-[10px] font-normal text-muted-foreground">
                          {monthDaysRecorded[m] ?? 0}d
                        </span>
                      </button>
                    </th>
                  ))}
                  <th className="px-3 py-2.5 text-right font-medium">P/A</th>
                  <th className="px-3 py-2.5 text-right font-medium">AY %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={months.length + 3}
                      className="px-4 py-8 text-center text-xs text-muted-foreground"
                    >
                      No students match your search or filter.
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row) => {
                    const overallLow = row.totalDays > 0 && row.percentage < 75
                    return (
                      <tr key={row.applicationId} className="hover:bg-muted/20">
                        <td className="sticky left-0 z-10 whitespace-nowrap bg-card px-3 py-2.5">
                          <span className="mr-2 inline-block min-w-6 font-semibold text-muted-foreground">
                            {row.rollNumber}
                          </span>
                          <span className="font-medium text-foreground">
                            {row.studentName}
                          </span>
                          {row.studentStatus !== "active" ? (
                            <span className="ml-2 text-[10px] font-medium text-amber-700 dark:text-amber-400">
                              {getStatusLabel(row.studentStatus)} ·{" "}
                              {formatStatusDate(row.statusChangedAt)}
                            </span>
                          ) : null}
                        </td>
                        {months.map((m) => {
                          const cell = row.monthlyBreakdown[m]
                          if (!cell || cell.total === 0) {
                            return (
                              <td
                                key={m}
                                className="px-2 py-2.5 text-center text-muted-foreground"
                              >
                                —
                              </td>
                            )
                          }
                          const low = cell.percentage < 75
                          return (
                            <td
                              key={m}
                              title={`${cell.present}P / ${cell.absent}A (${cell.total} days)`}
                              className="px-2 py-2.5 text-center"
                            >
                              <span
                                className={`inline-flex min-w-10 justify-center rounded px-1.5 py-0.5 font-semibold ${
                                  low
                                    ? "bg-destructive/15 text-destructive"
                                    : "bg-primary/10 text-primary"
                                }`}
                              >
                                {cell.percentage}%
                              </span>
                            </td>
                          )
                        })}
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-medium">
                          <span className="text-primary">
                            {row.presentDays}
                          </span>
                          <span className="text-muted-foreground">/</span>
                          <span className="text-destructive">
                            {row.absentDays}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right">
                          <span
                            className={`inline-flex min-w-11 justify-center rounded px-1.5 py-0.5 font-semibold ${
                              overallLow
                                ? "bg-destructive/10 text-destructive"
                                : "bg-muted text-foreground"
                            }`}
                          >
                            {row.totalDays > 0 ? `${row.percentage}%` : "—"}
                          </span>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}