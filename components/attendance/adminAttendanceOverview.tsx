"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Phone,
  Search,
  UserCheck,
  UserX,
  Users,
} from "lucide-react"
import { formatSavedTime } from "@/lib/attendance/format"
import {
  formatStatusDate,
  getStatusLabel,
} from "@/lib/studentLifecycle/format"
import type {
  AdminAbsenteeRow,
  AdminSectionOverviewRow,
  AdminWatchlistRow,
} from "@/lib/attendance/queries/adminOverview"

type StatusFilter = "all" | "pending" | "saved" | "low"
type DetailPanel = "sections" | "absentees" | "watchlist"

type Props = {
  attendanceDate: string
  today: string
  minDate: string
  maxDate: string
  academicYearLabel: string | null
  totals: {
    totalSections: number
    savedSections: number
    pendingSections: number
    totalStudents: number
    totalMarked: number
    totalPresent: number
    totalAbsent: number
    turnoutPercentage: number
  }
  sections: AdminSectionOverviewRow[]
  absentees: AdminAbsenteeRow[]
  watchlist: AdminWatchlistRow[]
}

function shiftIsoDate(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

function escapeCsvCell(value: string | number) {
  const str = String(value)
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str
  return `"${neutralized.replaceAll('"', '""')}"`
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((row) => row.map(escapeCsvCell).join(",")).join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function AdminAttendanceOverview({
  attendanceDate,
  today,
  minDate,
  maxDate,
  academicYearLabel,
  totals,
  sections,
  absentees,
  watchlist,
}: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [panel, setPanel] = useState<DetailPanel>("sections")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [query, setQuery] = useState("")
  const [minFiveDays, setMinFiveDays] = useState(false)

  function updateDate(nextDate: string) {
    if (!nextDate || nextDate < minDate || nextDate > maxDate) return
    const next = new URLSearchParams(searchParams.toString())
    next.set("tab", "overview")
    next.set("date", nextDate)
    router.push(`${pathname}?${next.toString()}`)
  }

  const normalizedQuery = query.trim().toLowerCase()

  const filteredSections = useMemo(() => {
    return sections.filter((sec) => {
      if (statusFilter === "pending" && sec.isSaved) return false
      if (statusFilter === "saved" && !sec.isSaved) return false
      if (statusFilter === "low" && (!sec.isSaved || sec.percentage >= 80)) {
        return false
      }
      if (!normalizedQuery) return true
      return (
        sec.label.toLowerCase().includes(normalizedQuery) ||
        sec.assignedTeachers.some((t) =>
          t.toLowerCase().includes(normalizedQuery)
        ) ||
        (sec.lastMarkedByName ?? "").toLowerCase().includes(normalizedQuery)
      )
    })
  }, [sections, statusFilter, normalizedQuery])

  const filteredAbsentees = useMemo(() => {
    if (!normalizedQuery) return absentees
    return absentees.filter(
      (a) =>
        a.studentName.toLowerCase().includes(normalizedQuery) ||
        a.studentNumber.toLowerCase().includes(normalizedQuery) ||
        a.sectionLabel.toLowerCase().includes(normalizedQuery) ||
        a.guardianPhone.toLowerCase().includes(normalizedQuery)
    )
  }, [absentees, normalizedQuery])

  const filteredWatchlist = useMemo(() => {
    return watchlist.filter((w) => {
      if (minFiveDays && w.totalDays < 5) return false
      if (!normalizedQuery) return true
      return (
        w.studentName.toLowerCase().includes(normalizedQuery) ||
        w.studentNumber.toLowerCase().includes(normalizedQuery) ||
        w.sectionLabel.toLowerCase().includes(normalizedQuery)
      )
    })
  }, [watchlist, minFiveDays, normalizedQuery])

  function handleExportSections() {
    downloadCsv(`school-attendance-status-${attendanceDate}.csv`, [
      [
        "Class",
        "Section",
        "Enrolled",
        "Status",
        "Present",
        "Absent",
        "Turnout %",
        "Assigned Teachers",
        "Last Marked By",
        "Last Updated (IST)",
      ],
      ...sections.map((s) => [
        s.className,
        s.sectionName,
        s.enrolledCount,
        s.isSaved ? "Saved" : "Pending",
        s.presentCount,
        s.absentCount,
        s.isSaved ? `${s.percentage}%` : "",
        s.assignedTeachers.join("; "),
        s.lastMarkedByName ?? "",
        s.lastUpdatedAt ? formatSavedTime(s.lastUpdatedAt) : "",
      ]),
    ])
  }

  function handleExportAbsentees() {
    downloadCsv(`school-absentees-${attendanceDate}.csv`, [
      [
        "Section",
        "Roll Number",
        "Student ID",
        "Student Name",
        "Guardian Name",
        "Guardian Phone",
      ],
      ...absentees.map((a) => [
        a.sectionLabel,
        a.rollNumber,
        a.studentNumber,
        a.studentName,
        a.guardianName,
        a.guardianPhone,
      ]),
    ])
  }

  if (sections.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-muted/20 p-10 text-center">
        <CalendarDays className="mx-auto size-8 text-muted-foreground" />
        <p className="mt-3 text-sm font-medium text-foreground">
          No sections configured yet
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Create classes and sections in Academic Setup to start tracking
          school-wide attendance.
        </p>
        <Link
          href="/admin/academic-setup"
          className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-medium text-primary-foreground hover:opacity-90"
        >
          Open Academic Setup
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    )
  }

  const canGoPrev = attendanceDate > minDate
  const canGoNext = attendanceDate < maxDate
  const submissionPct =
    totals.totalSections > 0
      ? Math.round((totals.savedSections / totals.totalSections) * 100)
      : 0

  return (
    <div className="space-y-5">
      {/* Date Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => updateDate(shiftIsoDate(attendanceDate, -1))}
            disabled={!canGoPrev}
            aria-label="Previous day"
            className="inline-flex size-9 items-center justify-center rounded-lg border border-input bg-background text-foreground hover:bg-muted disabled:opacity-40"
          >
            <ChevronLeft className="size-4" />
          </button>
          <input
            type="date"
            min={minDate}
            max={maxDate}
            value={attendanceDate}
            onChange={(e) => updateDate(e.target.value)}
            aria-label="Overview date"
            className="h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            type="button"
            onClick={() => updateDate(shiftIsoDate(attendanceDate, 1))}
            disabled={!canGoNext}
            aria-label="Next day"
            className="inline-flex size-9 items-center justify-center rounded-lg border border-input bg-background text-foreground hover:bg-muted disabled:opacity-40"
          >
            <ChevronRight className="size-4" />
          </button>
          {attendanceDate !== today && (
            <button
              type="button"
              onClick={() => updateDate(today)}
              className="ml-1 h-9 rounded-lg border border-border bg-muted/50 px-3 text-xs font-medium text-foreground hover:bg-muted"
            >
              Today
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportSections}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted"
          >
            <Download className="size-3.5" />
            Status CSV
          </button>
          <button
            type="button"
            onClick={handleExportAbsentees}
            disabled={absentees.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40"
          >
            <Download className="size-3.5" />
            Absentees CSV
          </button>
        </div>
      </div>

      {/* School-Wide KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              Sections submitted
            </p>
            <CheckCircle2 className="size-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {totals.savedSections}/{totals.totalSections}
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${submissionPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {totals.pendingSections} pending
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              School turnout
            </p>
            <Users className="size-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {totals.totalMarked > 0 ? `${totals.turnoutPercentage}%` : "No data"}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {totals.totalMarked} of {totals.totalStudents} students recorded
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              Present / Absent
            </p>
            <UserCheck className="size-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold">
            <span className="text-primary">{totals.totalPresent}</span>
            <span className="mx-1 text-muted-foreground">/</span>
            <span className="text-destructive">{totals.totalAbsent}</span>
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {attendanceDate === today ? "Today" : attendanceDate}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPanel("watchlist")}
          className="rounded-xl border border-border bg-card p-4 text-left transition-colors hover:bg-muted/40"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              Below 75% watch
            </p>
            <AlertTriangle className="size-4 text-destructive" />
          </div>
          <p className="mt-2 text-2xl font-bold text-destructive">
            {watchlist.length}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {academicYearLabel
              ? `AY ${academicYearLabel} (info only)`
              : "Session total"}
          </p>
        </button>
      </div>

      {/* Sub-Panel Switcher + Search */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex overflow-x-auto rounded-lg border border-border bg-muted/40 p-1">
          {(
            [
              { key: "sections", label: `Sections (${sections.length})` },
              { key: "absentees", label: `Absentees (${absentees.length})` },
              { key: "watchlist", label: `<75% Watch (${watchlist.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setPanel(item.key)
                setQuery("")
              }}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                panel === item.key
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {panel === "sections" && (
            <div className="flex rounded-lg border border-border bg-muted/40 p-1">
              {(
                [
                  { key: "all", label: "All" },
                  { key: "pending", label: `Pending (${totals.pendingSections})` },
                  { key: "saved", label: "Saved" },
                  { key: "low", label: "<80%" },
                ] as const
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStatusFilter(f.key)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                    statusFilter === f.key
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}

          {panel === "watchlist" && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-muted/30 px-2.5 py-1.5 text-xs text-foreground">
              <input
                type="checkbox"
                checked={minFiveDays}
                onChange={(e) => setMinFiveDays(e.target.checked)}
                className="rounded border-input accent-primary"
              />
              5+ days recorded
            </label>
          )}

          <div className="relative flex-1 sm:w-56 sm:flex-initial">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                panel === "sections"
                  ? "Search class or teacher..."
                  : "Search student or phone..."
              }
              className="w-full rounded-lg border border-input bg-background py-1.5 pr-3 pl-9 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>
      </div>

      {/* Panel 1: Section Compliance & Audit Trail */}
      {panel === "sections" && (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Section</th>
                <th className="px-4 py-3 font-medium">Assigned teachers</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">P / A</th>
                <th className="px-4 py-3 text-right font-medium">Turnout</th>
                <th className="px-4 py-3 font-medium">Last marked by</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredSections.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-xs text-muted-foreground"
                  >
                    No sections match the current filter.
                  </td>
                </tr>
              ) : (
                filteredSections.map((sec) => (
                  <tr key={sec.sectionId} className="hover:bg-muted/20">
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{sec.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {sec.enrolledCount} enrolled
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {sec.assignedTeachers.length > 0 ? (
                        <span className="text-foreground">
                          {sec.assignedTeachers.join(", ")}
                        </span>
                      ) : (
                        <span className="text-amber-600 dark:text-amber-400">
                          No teacher assigned
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {sec.isSaved ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                          <CheckCircle2 className="size-3" />
                          Saved
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                          <Clock className="size-3" />
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-xs font-medium">
                      {sec.isSaved ? (
                        <>
                          <span className="text-primary">{sec.presentCount}</span>
                          <span className="text-muted-foreground"> / </span>
                          <span className="text-destructive">{sec.absentCount}</span>
                        </>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {sec.isSaved ? (
                        <span
                          className={`inline-flex min-w-12 justify-center rounded-md px-2 py-0.5 text-xs font-semibold ${
                            sec.percentage < 80
                              ? "bg-destructive/10 text-destructive"
                              : "bg-muted text-foreground"
                          }`}
                        >
                          {sec.percentage}%
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {sec.lastMarkedByName ? (
                        <div>
                          <p className="font-medium text-foreground">
                            {sec.lastMarkedByName}
                          </p>
                          {sec.lastUpdatedAt && (
                            <p className="text-muted-foreground">
                              {formatSavedTime(sec.lastUpdatedAt)}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/attendance?tab=daily&sectionId=${sec.sectionId}&date=${attendanceDate}`}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          sec.isSaved
                            ? "border border-border bg-background text-foreground hover:bg-muted"
                            : "bg-primary text-primary-foreground hover:opacity-90"
                        }`}
                      >
                        {sec.isSaved ? "Review" : "Mark"}
                        <ArrowRight className="size-3" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Panel 2: School-Wide Absentees with Guardian Phone */}
      {panel === "absentees" && (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
          {filteredAbsentees.length === 0 ? (
            <div className="p-10 text-center">
              <UserX className="mx-auto size-7 text-muted-foreground" />
              <p className="mt-2 text-sm font-medium text-foreground">
                {absentees.length === 0
                  ? totals.savedSections === 0
                    ? "No attendance submitted for this date yet"
                    : "No students marked absent"
                  : "No matching absentees"}
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Student</th>
                  <th className="px-4 py-3 font-medium">Section</th>
                  <th className="px-4 py-3 font-medium">Guardian</th>
                  <th className="px-4 py-3 font-medium">Contact</th>
                  <th className="px-4 py-3 text-right font-medium">Register</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredAbsentees.map((a) => {
                  const tel = a.guardianPhone.replace(/[^+\d]/g, "")
                  return (
                    <tr key={a.applicationId} className="hover:bg-muted/20">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">
                          {a.studentName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Roll {a.rollNumber} • {a.studentNumber}
                        </p>
                        {a.studentStatus !== "active" ? (
                          <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                            {getStatusLabel(a.studentStatus)} ·{" "}
                            {formatStatusDate(a.statusChangedAt)}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-xs text-foreground">
                        {a.sectionLabel}
                      </td>
                      <td className="px-4 py-3 text-xs text-foreground">
                        {a.guardianName || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {tel ? (
                          <a
                            href={`tel:${tel}`}
                            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                          >
                            <Phone className="size-3" />
                            {a.guardianPhone}
                          </a>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/attendance?tab=daily&sectionId=${a.sectionId}&date=${attendanceDate}`}
                          className="text-xs font-medium text-primary hover:underline"
                        >
                          Open
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Panel 3: Session-Wide <75% Watchlist */}
      {panel === "watchlist" && (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
          {filteredWatchlist.length === 0 ? (
            <div className="p-10 text-center">
              <CheckCircle2 className="mx-auto size-7 text-primary" />
              <p className="mt-2 text-sm font-medium text-foreground">
                No students below 75%
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {minFiveDays
                  ? "Uncheck '5+ days recorded' to inspect students with fewer marked days."
                  : "Every student with recorded attendance is at or above 75%."}
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Student</th>
                  <th className="px-4 py-3 font-medium">Section</th>
                  <th className="px-4 py-3 font-medium">Guardian Phone</th>
                  <th className="px-4 py-3 text-right font-medium">P / A</th>
                  <th className="px-4 py-3 text-right font-medium">Session %</th>
                  <th className="px-4 py-3 text-right font-medium">Report</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredWatchlist.map((w) => {
                  const tel = w.guardianPhone.replace(/[^+\d]/g, "")
                  return (
                    <tr key={w.applicationId} className="hover:bg-muted/20">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">
                          {w.studentName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Roll {w.rollNumber} • {w.studentNumber}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-foreground">
                        {w.sectionLabel}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {tel ? (
                          <a
                            href={`tel:${tel}`}
                            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                          >
                            <Phone className="size-3" />
                            {w.guardianPhone}
                          </a>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-xs font-medium">
                        <span className="text-primary">{w.presentDays}</span>
                        <span className="text-muted-foreground"> / </span>
                        <span className="text-destructive">{w.absentDays}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="inline-flex min-w-12 justify-center rounded-md bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive">
                          {w.percentage}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/attendance?tab=year&sectionId=${w.sectionId}`}
                          className="text-xs font-medium text-primary hover:underline"
                        >
                          Year view
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}