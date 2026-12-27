import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { requireRole } from "@/lib/auth/session"
import { getTeacherDashboardData } from "@/lib/teacher/queries"

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

function formatExamDate(date: string) {
  return dateFormatter.format(new Date(`${date}T00:00:00Z`))
}

export default async function TeacherDashboardPage() {
  const user = await requireRole("teacher")
  const data = await getTeacherDashboardData(user.id)

  const totalStudents = data.sections.reduce(
    (sum, section) => sum + section.enrolledCount,
    0
  )
  const sectionsAwaitingAttendance = data.sections.filter(
    (section) => !section.markedToday
  )
  const pendingMarkingTasks = data.markingTasks.filter(
    (task) => task.pending > 0
  )

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Teaching</p>
          <h1 className="mt-1 text-3xl font-semibold">
            Welcome, {user.name ?? "Teacher"}
          </h1>
          <p className="mt-2 text-muted-foreground">
            Your assigned sections, today&apos;s attendance and pending marks
            entry.
          </p>
        </div>
        {data.activeYear ? (
          <span className="inline-flex w-fit items-center rounded-md border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-foreground">
            AY {data.activeYear.label}
          </span>
        ) : null}
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border bg-card p-5">
          <p className="text-xs font-medium text-muted-foreground">
            Assigned sections
          </p>
          <p className="mt-2 text-2xl font-semibold">{data.sections.length}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {totalStudents} enrolled student{totalStudents === 1 ? "" : "s"}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <p className="text-xs font-medium text-muted-foreground">
            Attendance pending today
          </p>
          <p className="mt-2 text-2xl font-semibold">
            {sectionsAwaitingAttendance.length}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {sectionsAwaitingAttendance.length === 0
              ? "All assigned sections marked"
              : "Sections not yet saved"}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <p className="text-xs font-medium text-muted-foreground">
            Marks pending
          </p>
          <p className="mt-2 text-2xl font-semibold">
            {data.totalPendingMarks}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {pendingMarkingTasks.length} paper-section{" "}
            {pendingMarkingTasks.length === 1 ? "roster" : "rosters"}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <p className="text-xs font-medium text-muted-foreground">
            Assigned papers
          </p>
          <p className="mt-2 text-2xl font-semibold">
            {data.markingTasks.length}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Across sections</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Today&apos;s attendance</h2>
              <p className="mt-1 text-sm text-muted-foreground">{data.today}</p>
            </div>
            <Link
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              href="/teacher/attendance"
            >
              Open attendance
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>

          {data.sections.length === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed bg-muted/20 p-5 text-sm text-muted-foreground">
              No sections assigned yet. Sections appear here once an
              administrator assigns you to a section and subject.
            </p>
          ) : (
            <ul className="mt-4 divide-y">
              {data.sections.map((section) => (
                <li
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                  key={section.sectionId}
                >
                  <div>
                    <p className="font-medium">
                      {section.className} — Section {section.sectionName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {section.enrolledCount} student
                      {section.enrolledCount === 1 ? "" : "s"}
                      {section.markedToday
                        ? ` · ${section.absentToday} absent today`
                        : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={
                        section.markedToday
                          ? "rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
                          : "rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400"
                      }
                    >
                      {section.markedToday ? "Marked" : "Pending"}
                    </span>
                    <Link
                      className="text-xs font-medium text-primary hover:underline"
                      href={`/teacher/attendance?sectionId=${section.sectionId}`}
                    >
                      {section.markedToday ? "View" : "Mark"}
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Marks entry</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Pending marks across your assigned papers.
              </p>
            </div>
            <Link
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              href="/teacher/marks"
            >
              Open marks
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>

          {data.markingTasks.length === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed bg-muted/20 p-5 text-sm text-muted-foreground">
              No paper-section rosters are assigned to you yet.
            </p>
          ) : pendingMarkingTasks.length === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed bg-muted/20 p-5 text-sm text-muted-foreground">
              All assigned marks are entered. You can still review or correct
              marks from the marks entry page.
            </p>
          ) : (
            <ul className="mt-4 divide-y">
              {pendingMarkingTasks.slice(0, 6).map((task) => (
                <li
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                  key={`${task.paperId}-${task.sectionId}`}
                >
                  <div>
                    <p className="font-medium">
                      {task.className} · {task.sectionName} ·{" "}
                      {task.subjectCode} {task.subjectName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Semester {task.semester} ·{" "}
                      {formatExamDate(task.examDate)} · {task.pending} of{" "}
                      {task.total} pending
                    </p>
                  </div>
                  <Link
                    className="text-xs font-medium text-primary hover:underline"
                    href={`/teacher/marks?paperId=${task.paperId}&sectionId=${task.sectionId}`}
                  >
                    Enter marks
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {pendingMarkingTasks.length > 6 ? (
            <p className="mt-3 text-xs text-muted-foreground">
              Showing first 6 of {pendingMarkingTasks.length} pending rosters.
            </p>
          ) : null}
        </div>
      </div>
    </section>
  )
}
