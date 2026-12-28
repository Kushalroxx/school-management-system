import Link from "next/link"
import { AdminAttendanceOverview } from "@/components/attendance/adminAttendanceOverview"
import { AttendanceWorkbench } from "@/components/attendance/attendanceWorkbench"
import {
  getAdminAttendanceOverview,
} from "@/lib/attendance/queries/adminOverview"
import {
  getDailyAttendanceWorkspace,
  getMonthlyAttendanceSummary,
  getYearlyAttendanceSummary,
} from "@/lib/attendance/queries/summaries"
import {
  getActiveAttendanceAcademicYear,
  getAttendanceSections,
  getSectionStatusesForDate,
  getTodayIsoDate,
} from "@/lib/attendance/queries/shared"
import { requireRole } from "@/lib/auth/session"

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/

function isValidIsoDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  )
}

export default async function AdminAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const user = await requireRole("admin")
  const actor = { id: user.id, role: "admin" as const }
  const [activeYear, sections, params] = await Promise.all([
    getActiveAttendanceAcademicYear(),
    getAttendanceSections(actor),
    searchParams,
  ])

  const today = getTodayIsoDate()
  const minDate =
    activeYear && activeYear.startDate <= today
      ? activeYear.startDate
      : today
  const maxDate = activeYear
    ? activeYear.endDate < today
      ? activeYear.endDate
      : today
    : today
  const minMonth = minDate.slice(0, 7)
  const maxMonth = maxDate.slice(0, 7)

  const tab =
    params.tab === "daily" ||
    params.tab === "monthly" ||
    params.tab === "year" ||
    params.tab === "overview"
      ? params.tab
      : "overview"

  const requestedDate =
    typeof params.date === "string" && isValidIsoDate(params.date)
      ? params.date
      : maxDate
  const date =
    requestedDate > maxDate
      ? maxDate
      : requestedDate < minDate
        ? minDate
        : requestedDate

  const requestedMonth =
    typeof params.month === "string" && MONTH_RE.test(params.month)
      ? params.month
      : maxMonth
  const month =
    requestedMonth > maxMonth
      ? maxMonth
      : requestedMonth < minMonth
        ? minMonth
        : requestedMonth

  const requestedSectionId =
    typeof params.sectionId === "string" && /^\d+$/.test(params.sectionId)
      ? Number(params.sectionId)
      : null
  const selectedSectionId =
    sections.find((s) => s.sectionId === requestedSectionId)?.sectionId ??
    sections[0]?.sectionId ??
    null

  const isOverview = tab === "overview"

  const [overview, sectionStatuses, dailyWorkspace, monthlySummary, yearlySummary] =
    await Promise.all([
      isOverview
        ? getAdminAttendanceOverview(actor, date)
        : Promise.resolve(null),
      !isOverview
        ? getSectionStatusesForDate(
            sections.map((s) => s.sectionId),
            date
          )
        : Promise.resolve({}),
      tab === "daily" && selectedSectionId !== null
        ? getDailyAttendanceWorkspace(actor, selectedSectionId, date)
        : Promise.resolve(null),
      tab === "monthly" && selectedSectionId !== null
        ? getMonthlyAttendanceSummary(actor, selectedSectionId, month)
        : Promise.resolve(null),
      tab === "year" && selectedSectionId !== null
        ? getYearlyAttendanceSummary(actor, selectedSectionId)
        : Promise.resolve(null),
    ])

  const sectionRegisterHref = `/admin/attendance?tab=daily&date=${date}${
    selectedSectionId ? `&sectionId=${selectedSectionId}` : ""
  }`

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-3 print:hidden sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            Attendance
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            {isOverview
              ? "Monitor status across all sections, contact absent students' guardians, and track low attendance."
              : "Inspect or override daily attendance, monthly registers, and full academic year totals for any section."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeYear && (
            <span className="inline-flex h-9 items-center rounded-md border border-border bg-muted/50 px-3 text-xs font-semibold text-foreground">
              AY {activeYear.label}
            </span>
          )}

          <div className="flex rounded-lg border border-border bg-muted/40 p-1">
            <Link
              href={`/admin/attendance?tab=overview&date=${date}`}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                isOverview
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              School Overview
            </Link>
            <Link
              href={sectionRegisterHref}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                !isOverview
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Section Register
            </Link>
          </div>
        </div>
      </header>

      {isOverview && overview ? (
        <AdminAttendanceOverview
          attendanceDate={date}
          today={today}
          minDate={minDate}
          maxDate={maxDate}
          academicYearLabel={activeYear?.label ?? null}
          totals={overview.totals}
          sections={overview.sections}
          absentees={overview.absentees}
          watchlist={overview.watchlist}
        />
      ) : (
        <AttendanceWorkbench
          sections={sections}
          sectionStatuses={sectionStatuses}
          selectedSectionId={selectedSectionId}
          tab={tab === "overview" ? "daily" : tab}
          date={date}
          month={month}
          today={today}
          minDate={minDate}
          maxDate={maxDate}
          minMonth={minMonth}
          maxMonth={maxMonth}
          academicYearLabel={activeYear?.label ?? null}
          dailyWorkspace={dailyWorkspace}
          monthlySummary={monthlySummary}
          yearlySummary={yearlySummary}
          emptyMessage="Set up classes and sections in the active academic year first."
        />
      )}
    </section>
  )
}