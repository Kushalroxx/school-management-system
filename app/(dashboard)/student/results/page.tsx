import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { requireRole } from "@/lib/auth/session"
import { getPublishedResultsForStudent } from "@/lib/services/results"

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

export default async function StudentResultsPage() {
  const user = await requireRole("student")
  const results = await getPublishedResultsForStudent(user.id)

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold">Results</h1>
        <p className="mt-2 max-w-3xl text-muted-foreground">
          Published semester results appear here. Open a result to view and
          print your report card.
        </p>
      </header>

      {results.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center">
          <p className="text-sm font-medium">No published results yet</p>
          <p className="mx-auto mt-1 max-w-xl text-sm text-muted-foreground">
            Report cards will appear here once the school publishes your
            semester results.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {results.map((result) => (
            <article
              className="flex flex-col gap-4 rounded-xl border bg-card p-5 sm:flex-row sm:items-center sm:justify-between"
              key={result.examId}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold">
                    {result.className} — {result.yearLabel} · Semester{" "}
                    {result.semester}
                  </h2>
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                    Published
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {result.boardName} · Section {result.sectionName} · Roll{" "}
                  {result.rollNumber}
                </p>
                <p className="text-sm text-muted-foreground">
                  Published {formatPublishedAt(result.publishedAt)} · Version{" "}
                  {result.version}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <div className="text-right">
                  <p className="text-xl font-semibold">
                    {result.percentage}%{" "}
                    <span className="text-sm font-medium text-muted-foreground">
                      {result.grade}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {result.totalScore}/{result.totalMaxMarks} ·{" "}
                    {result.passed ? "Pass" : "Fail"}
                  </p>
                </div>
                <Link
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground hover:opacity-90"
                  href={`/student/results/${result.examId}`}
                >
                  View report card
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
