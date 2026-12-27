import type { StudentAttendanceEntry } from "@/lib/attendance/queries/student"

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

type Props = {
  month: string
  today: string
  records: StudentAttendanceEntry[]
}

export function StudentAttendanceCalendar({ month, today, records }: Props) {
  const [year, monthNum] = month.split("-").map(Number)
  const daysInMonth = new Date(Date.UTC(year, monthNum, 0)).getUTCDate()
  const firstWeekday = new Date(Date.UTC(year, monthNum - 1, 1)).getUTCDay()

  const monthLabel = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, monthNum - 1, 1)))

  const statusByDate = new Map(
    records.map((rec) => [rec.attendanceDate, rec.status])
  )

  const leadingEmpty = Array.from({ length: firstWeekday }, (_, i) => i)
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)

  return (
    <div className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            {monthLabel}
          </h2>
          <p className="text-xs text-muted-foreground">
            Daily status calendar
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-primary/40" />
            Present
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-destructive/50" />
            Absent
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm border border-border bg-muted/40" />
            Not marked
          </span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1.5 text-center sm:gap-2">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="pb-1 text-[11px] font-medium text-muted-foreground"
          >
            {day}
          </div>
        ))}

        {leadingEmpty.map((idx) => (
          <div key={`empty-${idx}`} aria-hidden="true" />
        ))}

        {days.map((day) => {
          const dateStr = `${month}-${String(day).padStart(2, "0")}`
          const status = statusByDate.get(dateStr)
          const isToday = dateStr === today
          const isFuture = dateStr > today

          const cellStyle =
            status === "present"
              ? "border-primary/30 bg-primary/15 text-primary"
              : status === "absent"
                ? "border-destructive/30 bg-destructive/15 text-destructive"
                : "border-border/60 bg-muted/25 text-muted-foreground"

          return (
            <div
              key={dateStr}
              title={
                status
                  ? `${dateStr}: ${status === "present" ? "Present" : "Absent"}`
                  : `${dateStr}: Not marked`
              }
              className={`flex aspect-square min-h-10 flex-col items-center justify-center rounded-lg border text-xs font-medium transition-colors ${cellStyle} ${
                isToday ? "ring-2 ring-ring ring-offset-1 ring-offset-card" : ""
              } ${isFuture ? "opacity-40" : ""}`}
            >
              <span>{day}</span>
              {status && (
                <span className="mt-0.5 text-[10px] font-semibold uppercase leading-none">
                  {status === "present" ? "P" : "A"}
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}