import { AttendanceWorkbench } from "@/components/attendance/attendanceWorkbench"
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

export default async function TeacherAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const user = await requireRole("teacher")
  const actor = { id: user.id, role: "teacher" as const }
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
    params.tab === "monthly"
      ? "monthly"
      : params.tab === "year"
        ? "year"
        : "daily"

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

  const [sectionStatuses, dailyWorkspace, monthlySummary, yearlySummary] =
    await Promise.all([
      getSectionStatusesForDate(
        sections.map((s) => s.sectionId),
        date
      ),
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

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-3 print:hidden sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            Attendance
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Mark daily absentees, track monthly registers, or review full
            academic year totals.
          </p>
        </div>

        {activeYear && (
          <span className="inline-flex w-fit items-center rounded-md border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-foreground">
            AY {activeYear.label}
          </span>
        )}
      </header>

      <AttendanceWorkbench
        sections={sections}
        sectionStatuses={sectionStatuses}
        selectedSectionId={selectedSectionId}
        tab={tab}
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
        emptyMessage="Sections appear here once an administrator assigns you to a section and subject."
      />
    </section>
  )
}