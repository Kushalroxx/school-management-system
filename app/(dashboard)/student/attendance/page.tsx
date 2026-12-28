import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { StudentAttendanceCalendar } from "@/components/attendance/studentAttendanceCalendar"
import { StudentMonthPicker } from "@/components/attendance/studentMonthPicker"
import {
  getStudentAttendanceData,
  type AttendanceTotals,
} from "@/lib/attendance/queries/student"
import { getTodayIsoDate } from "@/lib/attendance/queries/shared"
import { requireRole } from "@/lib/auth/session"
import { formatClassLabel } from "@/lib/studentLifecycle/format"

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/

function formatDisplayDate(dateStr: string) {
  const date = new Date(`${dateStr}T00:00:00Z`)
  return {
    dayLabel: new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(date),
    weekday: new Intl.DateTimeFormat("en-IN", {
      weekday: "long",
      timeZone: "UTC",
    }).format(date),
  }
}

function SummaryCard({
  title,
  subtitle,
  totals,
  emptyText,
}: {
  title: string
  subtitle: string
  totals: AttendanceTotals
  emptyText: string
}) {
  const hasData = totals.totalDays > 0

  return (
    <div className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>

        <p className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {hasData ? `${totals.percentage}%` : "No data"}
        </p>
      </div>

      {hasData ? (
        <>
          <div
            role="progressbar"
            aria-valuenow={totals.percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${title} attendance percentage`}
            className="mt-4 h-2 w-full overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${totals.percentage}%` }}
            />
          </div>

          <dl className="mt-4 grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-lg bg-primary/10 px-3 py-2">
              <dt className="text-muted-foreground">Present</dt>
              <dd className="mt-0.5 text-sm font-semibold text-primary">
                {totals.presentDays}{" "}
                {totals.presentDays === 1 ? "day" : "days"}
              </dd>
            </div>
            <div className="rounded-lg bg-destructive/10 px-3 py-2">
              <dt className="text-muted-foreground">Absent</dt>
              <dd className="mt-0.5 text-sm font-semibold text-destructive">
                {totals.absentDays} {totals.absentDays === 1 ? "day" : "days"}
              </dd>
            </div>
            <div className="rounded-lg bg-muted/60 px-3 py-2">
              <dt className="text-muted-foreground">Recorded</dt>
              <dd className="mt-0.5 text-sm font-semibold text-foreground">
                {totals.totalDays} {totals.totalDays === 1 ? "day" : "days"}
              </dd>
            </div>
          </dl>
        </>
      ) : (
        <p className="mt-4 rounded-lg border border-dashed border-border bg-muted/20 px-3 py-3 text-xs text-muted-foreground">
          {emptyText}
        </p>
      )}
    </div>
  )
}

export default async function StudentAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const user = await requireRole("student")
  const params = await searchParams

  const today = getTodayIsoDate()
  const currentMonth = today.slice(0, 7)

  const requestedMonth =
    typeof params.month === "string" && MONTH_RE.test(params.month)
      ? params.month
      : currentMonth
  const month = requestedMonth > currentMonth ? currentMonth : requestedMonth

  const data = await getStudentAttendanceData(user.id, month)

  if (!data.activeYear) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center shadow-xs">
          <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground">
            !
          </div>
          <h1 className="mt-3 text-base font-semibold text-foreground">
            Session not started yet
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your attendance will show up here once the school activates the
            current academic year.
          </p>
        </div>
      </div>
    )
  }

  if (!data.enrollment) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center shadow-xs">
          <h1 className="text-base font-semibold text-foreground">
            Not placed in a class yet
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Attendance starts once your admission is approved and you are
            assigned to a section.
          </p>
          <Link
            href="/admissions"
            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Check admission status
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </div>
    )
  }

  const monthLabel = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`))

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            My Attendance
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatClassLabel(data.enrollment.className)}, Section{" "}
            {data.enrollment.sectionName}
            {data.enrollment.streamName
              ? ` (${data.enrollment.streamName})`
              : ""}{" "}
            • Roll {data.enrollment.rollNumber}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex h-9 items-center rounded-md border border-border bg-muted/50 px-3 text-xs font-semibold text-foreground">
            Session {data.activeYear.label}
          </span>
          <StudentMonthPicker month={month} maxMonth={currentMonth} />
        </div>
      </header>

      {/* Two clear timeframe summaries instead of 4 mixed cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <SummaryCard
          title={monthLabel}
          subtitle="Selected month"
          totals={data.monthly}
          emptyText={`No attendance recorded in ${monthLabel} yet.`}
        />
        <SummaryCard
          title="Whole academic year"
          subtitle={`Session ${data.activeYear.label} so far`}
          totals={data.overall}
          emptyText="No attendance has been recorded for this session yet."
        />
      </div>

      {/* Calendar + Day-by-day history */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <StudentAttendanceCalendar
            month={month}
            today={data.today}
            records={data.monthRecords}
          />
        </div>

        <div className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Day-by-day history
              </h2>
              <p className="text-xs text-muted-foreground">{monthLabel}</p>
            </div>
            <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
              {data.monthRecords.length}{" "}
              {data.monthRecords.length === 1 ? "day" : "days"}
            </span>
          </div>

          {data.monthRecords.length === 0 ? (
            <div className="mt-4 flex min-h-40 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 p-6 text-center">
              <p className="text-sm font-medium text-foreground">
                Nothing recorded in {monthLabel}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Once your teacher saves attendance, each day will show up here.
              </p>
            </div>
          ) : (
            <ul className="mt-4 max-h-[28rem] divide-y divide-border overflow-y-auto pr-1">
              {data.monthRecords.map((rec) => {
                const { dayLabel, weekday } = formatDisplayDate(
                  rec.attendanceDate
                )
                const isPresent = rec.status === "present"
                return (
                  <li
                    key={rec.attendanceDate}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {dayLabel}
                      </p>
                      <p className="text-xs text-muted-foreground">{weekday}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        isPresent
                          ? "bg-primary/10 text-primary"
                          : "bg-destructive/10 text-destructive"
                      }`}
                    >
                      {isPresent ? "Present" : "Absent"}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}