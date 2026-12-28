import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { getStudentExamSchedule } from "@/lib/services/exams"
import { requireRole } from "@/lib/auth/session"

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

function formatExamDate(date: string) {
  return dateFormatter.format(new Date(`${date}T00:00:00Z`))
}

export default async function StudentExamsPage() {
  const user = await requireRole("student")
  const schedule = await getStudentExamSchedule(user.id)

  if (!schedule.activeYear) {
    return (
      <section className="space-y-6">
        <header>
          <h1 className="text-3xl font-semibold">Exam schedule</h1>
          <p className="mt-2 text-muted-foreground">
            Your scheduled papers will appear here once the school activates the
            academic year.
          </p>
        </header>
        <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center">
          <p className="text-sm font-medium">No active academic year</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Please check back after the school activates the current academic
            year.
          </p>
        </div>
      </section>
    )
  }

  if (schedule.studentStatus && schedule.studentStatus !== "active") {
    return (
      <section className="space-y-6">
        <header>
          <h1 className="text-3xl font-semibold">Exam schedule</h1>
          <p className="mt-2 text-muted-foreground">
            Upcoming exam schedules are unavailable for inactive student
            accounts. Published historical results remain available.
          </p>
        </header>
        <Link
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium hover:bg-muted"
          href="/student/results"
        >
          View published results
          <ArrowRight className="size-4" />
        </Link>
      </section>
    )
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Exams</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Exam schedule
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Papers scheduled for your approved subjects in AY{" "}
            {schedule.activeYear.label}.
          </p>
        </div>
        <span className="inline-flex w-fit items-center rounded-md border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-foreground">
          AY {schedule.activeYear.label}
        </span>
      </header>

      {!schedule.enrollment ? (
        <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center">
          <p className="text-sm font-medium">No active enrollment</p>
          <p className="mx-auto mt-1 max-w-xl text-sm text-muted-foreground">
            You do not have an enrollment for AY {schedule.activeYear.label}
            yet. Your exam schedule will appear here after admission and section
            placement.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-4 text-sm">
            <span className="font-medium">{schedule.enrollment.className}</span>
            <span className="text-muted-foreground">•</span>
            <span>Section {schedule.enrollment.sectionName}</span>
            <span className="text-muted-foreground">•</span>
            <span>Roll no. {schedule.enrollment.rollNumber}</span>
            {schedule.enrollment.streamName ? (
              <>
                <span className="text-muted-foreground">•</span>
                <span>{schedule.enrollment.streamName} stream</span>
              </>
            ) : null}
          </div>

          {schedule.exams.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center">
              <p className="text-sm font-medium">No papers scheduled yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Papers for your approved subjects will appear here once the
                school publishes the exam timetable.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {schedule.exams.map((exam) => (
                <article
                  className="overflow-x-auto rounded-xl border bg-card p-5"
                  key={exam.id}
                >
                  <header className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold">
                        {schedule.enrollment?.className} — Semester{" "}
                        {exam.semester}
                      </h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {schedule.activeYear?.label}
                      </p>
                    </div>
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                      {exam.papers.length}{" "}
                      {exam.papers.length === 1 ? "paper" : "papers"}
                    </span>
                  </header>
                  <table className="mt-4 w-full min-w-[34rem] text-left text-sm">
                    <thead className="text-muted-foreground">
                      <tr>
                        <th className="pb-2 font-medium">Subject</th>
                        <th className="pb-2 font-medium">Date</th>
                        <th className="pb-2 font-medium">Time</th>
                        <th className="pb-2 font-medium">Maximum marks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {exam.papers.map((paper) => (
                        <tr key={paper.id}>
                          <td className="py-3">
                            <p className="font-medium">{paper.subjectName}</p>
                            <p className="text-xs text-muted-foreground">
                              {paper.subjectCode}
                            </p>
                          </td>
                          <td className="py-3">
                            {formatExamDate(paper.examDate)}
                          </td>
                          <td className="py-3">
                            {paper.startTime}–{paper.endTime}
                          </td>
                          <td className="py-3 font-medium">{paper.maxMarks}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}
