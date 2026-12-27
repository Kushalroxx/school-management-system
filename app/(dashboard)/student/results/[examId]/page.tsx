import Link from "next/link"
import { notFound } from "next/navigation"

import { PrintReportCardButton } from "@/components/results/print-report-card-button"
import { requireRole } from "@/lib/auth/session"
import { getStudentReportCard } from "@/lib/services/results"

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
})

function formatPublishedAt(value: string) {
  return dateTimeFormatter.format(new Date(value))
}

export default async function StudentReportCardPage({
  params,
}: {
  params: Promise<{ examId: string }>
}) {
  const user = await requireRole("student")
  const { examId: rawExamId } = await params
  const examId = /^\d+$/.test(rawExamId) ? Number(rawExamId) : NaN
  if (!Number.isSafeInteger(examId) || examId <= 0) {
    notFound()
  }

  const card = await getStudentReportCard(user.id, examId)
  if (!card) {
    notFound()
  }

  const { result, subjects } = card

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          className="text-sm font-medium text-primary hover:underline"
          href="/student/results"
        >
          ← Back to results
        </Link>
        <PrintReportCardButton />
      </div>

      <article className="rounded-xl border bg-card p-6 shadow-xs sm:p-8 print:border-0 print:p-0 print:shadow-none">
        <header className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Academic Report Card
            </p>
            <h1 className="mt-1 text-2xl font-semibold">
              {result.className} — {result.yearLabel}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {result.boardName} · Semester {result.semester}
            </p>
          </div>
          <div className="text-sm sm:text-right">
            <p className="text-muted-foreground">
              Published {formatPublishedAt(result.publishedAt)}
            </p>
            <p className="text-muted-foreground">
              Version {result.version} · {result.publishedByName}
            </p>
          </div>
        </header>

        <dl className="mt-5 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs text-muted-foreground">Student</dt>
            <dd className="mt-0.5 font-medium">{result.studentName}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Student ID</dt>
            <dd className="mt-0.5 font-medium">{result.studentNumber}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Class &amp; Section</dt>
            <dd className="mt-0.5 font-medium">
              {result.className} · Section {result.sectionName}
              {result.streamName ? ` · ${result.streamName}` : ""}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Roll number</dt>
            <dd className="mt-0.5 font-medium">{result.rollNumber}</dd>
          </div>
        </dl>

        <table className="mt-6 w-full text-left text-sm">
          <thead className="border-y text-muted-foreground">
            <tr>
              <th className="py-2 font-medium">Subject</th>
              <th className="py-2 font-medium">Max marks</th>
              <th className="py-2 font-medium">Marks obtained</th>
              <th className="py-2 font-medium">%</th>
              <th className="py-2 font-medium">Grade</th>
              <th className="py-2 font-medium">Result</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {subjects.map((subject) => (
              <tr key={subject.paperId}>
                <td className="py-3">
                  <p className="font-medium">{subject.subjectName}</p>
                  <p className="text-xs text-muted-foreground">
                    {subject.subjectCode}
                  </p>
                </td>
                <td className="py-3">{subject.maxMarks}</td>
                <td className="py-3 font-medium">
                  {subject.isAbsent ? "AB" : (subject.score ?? "—")}
                </td>
                <td className="py-3">{subject.percentage}%</td>
                <td className="py-3 font-medium">{subject.grade}</td>
                <td className="py-3">
                  <span
                    className={
                      subject.passed
                        ? "rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
                        : "rounded-full bg-destructive/10 px-2.5 py-0.5 text-xs font-medium text-destructive"
                    }
                  >
                    {subject.passed ? "Pass" : "Fail"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-muted/30 px-4 py-3 text-sm">
          <p>
            Total:{" "}
            <strong className="font-semibold">
              {result.totalScore}/{result.totalMaxMarks}
            </strong>
          </p>
          <p>
            Percentage:{" "}
            <strong className="font-semibold">{result.percentage}%</strong>
          </p>
          <p>
            Overall grade:{" "}
            <strong className="font-semibold">{result.grade}</strong>
          </p>
          <p>
            Result:{" "}
            <strong
              className={
                result.passed ? "text-primary" : "text-destructive"
              }
            >
              {result.passed ? "Pass" : "Fail"}
            </strong>
          </p>
        </div>

        <footer className="mt-10 flex flex-wrap items-end justify-between gap-6 text-xs text-muted-foreground">
          <p>
            Pass requires meeting the board pass standard in every subject and
            overall.
          </p>
          <div className="w-48 border-t pt-1 text-center">
            Principal / Class Teacher
          </div>
        </footer>
      </article>
    </section>
  )
}
