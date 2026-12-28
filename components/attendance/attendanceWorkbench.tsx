"use client"

import { useMemo, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
} from "lucide-react"
import type {
  DailyStudentRow,
  MonthlyStudentRow,
  YearlyStudentRow,
} from "@/lib/attendance/queries/summaries"
import type {
  AttendanceSectionOption,
  SectionDateStatus,
} from "@/lib/attendance/queries/shared"
import { DailyRegister } from "./dailyRegister"
import { MonthlySummary } from "./monthly-summary"
import { YearlySummary } from "./yearlySummary"

function shiftIsoDate(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return dt.toISOString().slice(0, 10)
}

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number)
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1))
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`
}

type AttendanceTab = "daily" | "monthly" | "year"

type Props = {
  sections: AttendanceSectionOption[]
  sectionStatuses: Record<string, SectionDateStatus>
  selectedSectionId: number | null
  tab: AttendanceTab
  date: string
  month: string
  today: string
  minDate: string
  maxDate: string
  minMonth: string
  maxMonth: string
  academicYearLabel: string | null
  dailyWorkspace: {
    alreadyMarked: boolean
    lastUpdatedAt: string | null
    rows: DailyStudentRow[]
  } | null
  monthlySummary: {
    workingDaysRecorded: number
    recordedDates: string[]
    rows: MonthlyStudentRow[]
  } | null
  yearlySummary: {
    academicYear: { label: string; startDate: string; endDate: string }
    workingDaysRecorded: number
    months: string[]
    monthDaysRecorded: Record<string, number>
    rows: YearlyStudentRow[]
  } | null
  emptyMessage: string
}

export function AttendanceWorkbench({
  sections,
  sectionStatuses,
  selectedSectionId,
  tab,
  date,
  month,
  today,
  minDate,
  maxDate,
  minMonth,
  maxMonth,
  academicYearLabel,
  dailyWorkspace,
  monthlySummary,
  yearlySummary,
  emptyMessage,
}: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isDailyDirty, setIsDailyDirty] = useState(false)

  const groupedSections = useMemo(() => {
    const groups: { className: string; items: AttendanceSectionOption[] }[] = []
    const byClass = new Map<string, AttendanceSectionOption[]>()
    for (const sec of sections) {
      let bucket = byClass.get(sec.className)
      if (!bucket) {
        bucket = []
        byClass.set(sec.className, bucket)
        groups.push({ className: sec.className, items: bucket })
      }
      bucket.push(sec)
    }
    return groups
  }, [sections])

  function confirmNavigate(patch: Record<string, string>) {
    if (
      tab === "daily" &&
      isDailyDirty &&
      !window.confirm("You have unsaved attendance changes. Discard them?")
    ) {
      return
    }
    const next = new URLSearchParams(searchParams.toString())
    for (const [key, val] of Object.entries(patch)) {
      next.set(key, val)
    }
    router.push(`${pathname}?${next.toString()}`)
  }

  if (sections.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-muted/20 p-10 text-center">
        <CalendarDays className="mx-auto size-8 text-muted-foreground" />
        <p className="mt-3 text-sm font-medium text-foreground">
          No sections available
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{emptyMessage}</p>
      </div>
    )
  }

  const selectedSection =
    sections.find((s) => s.sectionId === selectedSectionId) ?? sections[0]
  const selectedStatus = sectionStatuses[String(selectedSection.sectionId)]
  const selectedIsSaved = (selectedStatus?.markedCount ?? 0) > 0

  const savedCount = sections.filter(
    (s) => (sectionStatuses[String(s.sectionId)]?.markedCount ?? 0) > 0
  ).length
  const pendingSections = sections.filter(
    (s) => (sectionStatuses[String(s.sectionId)]?.markedCount ?? 0) === 0
  )
  const currentIndex = sections.findIndex(
    (s) => s.sectionId === selectedSection.sectionId
  )
  const nextPendingSection =
    pendingSections.find(
      (s) =>
        sections.findIndex((item) => item.sectionId === s.sectionId) >
        currentIndex
    ) ??
    pendingSections.find((s) => s.sectionId !== selectedSection.sectionId) ??
    null

  const canPrevDate = date > minDate
  const canNextDate = date < maxDate
  const canPrevMonth = month > minMonth
  const canNextMonth = month < maxMonth

  return (
    <div className="space-y-5">
      {/* Compact Controls Bar: Section Dropdown + Date/Month Controls + View Switcher */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-3.5 print:hidden">
        {/* Top Row: Grouped Section Selector + Daily Progress */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label
              htmlFor="attendance-section-select"
              className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase"
            >
              Section
            </label>
            <select
              id="attendance-section-select"
              value={selectedSection.sectionId}
              onChange={(e) => {
                if (e.target.value !== String(selectedSection.sectionId)) {
                  confirmNavigate({ sectionId: e.target.value })
                }
              }}
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring sm:w-auto sm:min-w-72"
            >
              {groupedSections.map((group) => (
                <optgroup
                  key={group.className}
                  label={`Class ${group.className}`}
                >
                  {group.items.map((sec) => {
                    const st = sectionStatuses[String(sec.sectionId)]
                    const isSaved = (st?.markedCount ?? 0) > 0
                    const studentCount = st?.enrolledCount ?? 0
                    const suffix =
                      tab === "daily"
                        ? isSaved
                          ? ` — Saved (${st?.presentCount ?? 0}P/${st?.absentCount ?? 0}A)`
                          : " — Pending"
                        : ""

                    return (
                      <option key={sec.sectionId} value={sec.sectionId}>
                        Section {sec.sectionName} ({studentCount}){suffix}
                      </option>
                    )
                  })}
                </optgroup>
              ))}
            </select>

            {tab === "daily" && (
              <span
                className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  selectedIsSaved
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {selectedIsSaved ? (
                  <>
                    <CheckCircle2 className="size-3" />
                    Saved
                  </>
                ) : (
                  <>
                    <Clock className="size-3" />
                    Pending
                  </>
                )}
              </span>
            )}
          </div>

          {tab === "daily" && sections.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-muted-foreground">
                <strong className="font-semibold text-foreground">
                  {savedCount}/{sections.length}
                </strong>{" "}
                saved for {date === today ? "today" : date}
              </span>
              {nextPendingSection && (
                <button
                  type="button"
                  onClick={() =>
                    confirmNavigate({
                      sectionId: String(nextPendingSection.sectionId),
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/40 px-2.5 py-1 font-medium text-foreground transition-colors hover:bg-muted"
                >
                  Next pending
                  <ArrowRight className="size-3" />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="border-t border-border/70 pt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Date / Month / AY Label */}
          {tab === "daily" ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const prevDate = shiftIsoDate(date, -1)
                  if (prevDate >= minDate) confirmNavigate({ date: prevDate })
                }}
                disabled={!canPrevDate}
                aria-label="Previous day"
                className="inline-flex size-9 items-center justify-center rounded-lg border border-input bg-background text-foreground hover:bg-muted disabled:opacity-40"
              >
                <ChevronLeft className="size-4" />
              </button>

              <input
                type="date"
                min={minDate}
                max={maxDate}
                value={date}
                onChange={(e) => {
                  if (
                    e.target.value &&
                    e.target.value >= minDate &&
                    e.target.value <= maxDate
                  ) {
                    confirmNavigate({ date: e.target.value })
                  }
                }}
                aria-label="Attendance date"
                className="h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />

              <button
                type="button"
                onClick={() => {
                  const nextDate = shiftIsoDate(date, 1)
                  if (nextDate <= maxDate) confirmNavigate({ date: nextDate })
                }}
                disabled={!canNextDate}
                aria-label="Next day"
                className="inline-flex size-9 items-center justify-center rounded-lg border border-input bg-background text-foreground hover:bg-muted disabled:opacity-40"
              >
                <ChevronRight className="size-4" />
              </button>

              {date !== today && (
                <button
                  type="button"
                  onClick={() => confirmNavigate({ date: today })}
                  className="ml-1 h-9 rounded-lg border border-border bg-muted/50 px-3 text-xs font-medium text-foreground hover:bg-muted"
                >
                  Today
                </button>
              )}
            </div>
          ) : tab === "monthly" ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const prevMonth = shiftMonth(month, -1)
                  if (prevMonth >= minMonth) {
                    confirmNavigate({ month: prevMonth })
                  }
                }}
                disabled={!canPrevMonth}
                aria-label="Previous month"
                className="inline-flex size-9 items-center justify-center rounded-lg border border-input bg-background text-foreground hover:bg-muted disabled:opacity-40"
              >
                <ChevronLeft className="size-4" />
              </button>

              <input
                type="month"
                min={minMonth}
                max={maxMonth}
                value={month}
                onChange={(e) => {
                  if (
                    e.target.value &&
                    e.target.value >= minMonth &&
                    e.target.value <= maxMonth
                  ) {
                    confirmNavigate({ month: e.target.value })
                  }
                }}
                aria-label="Summary month"
                className="h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />

              <button
                type="button"
                onClick={() => {
                  const nextMonth = shiftMonth(month, 1)
                  if (nextMonth <= maxMonth) {
                    confirmNavigate({ month: nextMonth })
                  }
                }}
                disabled={!canNextMonth}
                aria-label="Next month"
                className="inline-flex size-9 items-center justify-center rounded-lg border border-input bg-background text-foreground hover:bg-muted disabled:opacity-40"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex h-9 items-center rounded-lg border border-border bg-muted/40 px-3 font-semibold text-foreground">
                {academicYearLabel
                  ? `Academic Year ${academicYearLabel}`
                  : "Active Academic Year"}
              </span>
              {yearlySummary && (
                <span className="text-muted-foreground">
                  {yearlySummary.academicYear.startDate} to{" "}
                  {yearlySummary.academicYear.endDate}
                </span>
              )}
            </div>
          )}

          {/* 3-Tab View Switcher */}
          <div className="flex rounded-lg border border-border bg-muted/40 p-1">
            {(
              [
                { key: "daily", label: "Daily" },
                { key: "monthly", label: "Monthly" },
                { key: "year", label: "Academic Year" },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  if (tab === item.key) return
                  if (item.key === "monthly" && tab === "daily") {
                    confirmNavigate({
                      tab: "monthly",
                      month: date.slice(0, 7),
                    })
                  } else {
                    confirmNavigate({ tab: item.key })
                  }
                }}
                className={`flex-1 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors sm:flex-initial ${
                  tab === item.key
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Active Workspace */}
      {tab === "daily" && dailyWorkspace && selectedSectionId !== null && (
        <DailyRegister
          key={`${selectedSectionId}-${date}`}
          sectionId={selectedSectionId}
          sectionLabel={selectedSection.label}
          attendanceDate={date}
          alreadyMarked={dailyWorkspace.alreadyMarked}
          lastUpdatedAt={dailyWorkspace.lastUpdatedAt}
          rows={dailyWorkspace.rows}
          onDirtyChange={setIsDailyDirty}
        />
      )}

      {tab === "monthly" && monthlySummary && (
        <MonthlySummary
          sectionLabel={selectedSection.label}
          month={month}
          workingDaysRecorded={monthlySummary.workingDaysRecorded}
          recordedDates={monthlySummary.recordedDates}
          rows={monthlySummary.rows}
          onJumpToDate={(clickedDate) =>
            confirmNavigate({ tab: "daily", date: clickedDate })
          }
        />
      )}

      {tab === "year" && yearlySummary && (
        <YearlySummary
          sectionLabel={selectedSection.label}
          academicYearLabel={yearlySummary.academicYear.label}
          workingDaysRecorded={yearlySummary.workingDaysRecorded}
          months={yearlySummary.months}
          monthDaysRecorded={yearlySummary.monthDaysRecorded}
          rows={yearlySummary.rows}
          onJumpToMonth={(clickedMonth) =>
            confirmNavigate({ tab: "monthly", month: clickedMonth })
          }
        />
      )}
    </div>
  )
}