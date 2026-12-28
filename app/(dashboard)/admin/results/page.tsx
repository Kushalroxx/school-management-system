import Link from "next/link"

import { PublishResultsForm } from "@/components/results/publish-results-form"
import { Button } from "@/components/ui/button"
import { requireRole } from "@/lib/auth/session"
import { formatGradeScale } from "@/lib/grading"
import {
  formatStatusDate,
  getStatusLabel,
} from "@/lib/studentLifecycle/format"
import {
  getExamResultWorkspace,
  getResultExams,
} from "@/lib/services/results"

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
})

function formatDate(value: string) {
  return dateFormatter.format(new Date(`${value}T00:00:00Z`))
}

function formatDateTime(value: string) {
  return dateTimeFormatter.format(new Date(value))
}

function firstQueryValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

function parsePositiveId(value: string | undefined) {
  if (!value || !/^\d+$/.test(value)) return null
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
}

export default async function AdminResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  await requireRole("admin")
  const params = await searchParams
  const examOptions = await getResultExams()

  const requestedExamId = parsePositiveId(firstQueryValue(params.examId))
  const selectedExamId =
    examOptions.find((exam) => exam.id === requestedExamId)?.id ??
    examOptions[0]?.id ??
    null

  const workspace =
    selectedExamId !== null
      ? await getExamResultWorkspace(selectedExamId)
      : null

  const publishedCount = workspace?.publication ? 1 : 0

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold">Results</h1>
        <p className="mt-2 max-w-3xl text-muted-foreground">
          Check for missing marks, review computed totals, grades and pass
          status against the board rules, then publish results. After
          correcting marks, publish again to update student report cards.
        </p>
      </header>

      {examOptions.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center">
          <p className="text-sm font-medium">No exams configured</p>
          <p className="mx-auto mt-1 max-w-xl text-sm text-muted-foreground">
            Create a semester exam and schedule subject papers in Academic
            setup before preparing results.
          </p>
        </div>
      ) : (
        <>
          <div className="rounded-xl border bg-card p-5">
            <form
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
              method="get"
            >
              <label className="block min-w-0 flex-1 space-y-1.5 text-sm font-medium">
                Exam
                <select
                  className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
                  defaultValue={selectedExamId ?? ""}
                  name="examId"
                >
                  {examOptions.map((exam) => (
                    <option key={exam.id} value={exam.id}>
                      {exam.className} — {exam.yearLabel} · Semester{" "}
                      {exam.semester} · {exam.boardName}
                      {exam.publishedAt ? " · Published" : " · Not published"}
                    </option>
                  ))}
                </select>
              </label>
              <Button type="submit">View results</Button>
            </form>
          </div>

          {workspace ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border bg-card p-5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Complete students
                  </p>
                  <p className="mt-2 text-2xl font-semibold">
                    {workspace.previews.length}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Ready for report cards
                  </p>
                </div>
                <div className="rounded-xl border bg-card p-5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Missing marks
                  </p>
                  <p className="mt-2 text-2xl font-semibold">
                    {workspace.missingMarks.length}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Student-paper entries pending
                  </p>
                </div>
                <div className="rounded-xl border bg-card p-5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Pass percentage
                  </p>
                  <p className="mt-2 text-2xl font-semibold">
                    {workspace.exam.passPercentage}%
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {workspace.exam.boardName}
                  </p>
                </div>
                <div className="rounded-xl border bg-card p-5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Grade scale
                  </p>
                  <p className="mt-2 text-sm font-medium">
                    {formatGradeScale(workspace.gradeScale)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Failed results always show F
                  </p>
                </div>
                <div className="rounded-xl border bg-card p-5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Publication
                  </p>
                  <p className="mt-2 text-2xl font-semibold">
                    {workspace.publication
                      ? `v${workspace.publication.version}`
                      : "Draft"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {workspace.publication
                      ? `Published ${formatDateTime(workspace.publication.publishedAt)}`
                      : "Not published to students"}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border bg-card p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold">
                        {workspace.exam.className} — {workspace.exam.yearLabel} ·
                        Semester {workspace.exam.semester}
                      </h2>
                      {workspace.publication ? (
                        workspace.changedSincePublication ? (
                          <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                            Needs republish
                          </span>
                        ) : (
                          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                            Published · v{workspace.publication.version}
                          </span>
                        )
                      ) : (
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                          Not published
                        </span>
                      )}
                    </div>
                    {workspace.publication ? (
                      <p className="text-sm text-muted-foreground">
                        Version {workspace.publication.version} published by{" "}
                        {workspace.publication.publishedByName} on{" "}
                        {formatDateTime(workspace.publication.publishedAt)}.
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        {workspace.previews.length === 0
                          ? "Enter marks for at least one complete student before publishing."
                          : "Results are not visible to students until published."}
                      </p>
                    )}
                    {workspace.changedSincePublication ? (
                      <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                        Marks or board rules changed since version{" "}
                        {workspace.publication?.version}. Publish again to
                        update student report cards.
                      </p>
                    ) : null}
                    {workspace.missingMarks.length > 0 ? (
                      <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                        Resolve {workspace.missingMarks.length} missing mark{" "}
                        {workspace.missingMarks.length === 1
                          ? "entry"
                          : "entries"}{" "}
                        before publishing this exam.
                      </p>
                    ) : null}
                  </div>
                  <div className="shrink-0">
                    <PublishResultsForm
                      changedSincePublication={workspace.changedSincePublication}
                      disabled={
                        workspace.missingMarks.length > 0 ||
                        workspace.previews.length === 0
                      }
                      examId={workspace.exam.id}
                      hasPublication={publishedCount === 1}
                    />
                  </div>
                </div>
              </div>

              {workspace.missingMarks.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border bg-card p-5">
                  <h2 className="text-lg font-semibold">Missing marks</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Every student taking a subject must have a mark or an AB
                    entry before results can be calculated.
                  </p>
                  <table className="mt-4 w-full min-w-[42rem] text-left text-sm">
                    <thead className="text-muted-foreground">
                      <tr>
                        <th className="pb-2 font-medium">Paper</th>
                        <th className="pb-2 font-medium">Section</th>
                        <th className="pb-2 font-medium">Roll no.</th>
                        <th className="pb-2 font-medium">Student</th>
                        <th className="pb-2 font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {workspace.missingMarks.map((row) => (
                        <tr key={`${row.paperId}-${row.applicationId}`}>
                          <td className="py-3">
                            <p className="font-medium">{row.subjectName}</p>
                            <p className="text-xs text-muted-foreground">
                              {row.subjectCode}
                            </p>
                          </td>
                          <td className="py-3">{row.sectionName}</td>
                          <td className="py-3">{row.rollNumber}</td>
                          <td className="py-3">
                            <p>{row.studentName}</p>
                            {row.studentStatus !== "active" ? (
                              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                                {getStatusLabel(row.studentStatus)} ·{" "}
                                {formatStatusDate(row.statusChangedAt)}
                              </p>
                            ) : null}
                          </td>
                          <td className="py-3">
                            <Link
                              className="text-sm font-medium text-primary hover:underline"
                              href={`/admin/marks?paperId=${row.paperId}&sectionId=${row.sectionId}`}
                            >
                              Enter marks
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}

              <div className="overflow-x-auto rounded-xl border bg-card p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold">Computed results</h2>
                  {workspace.publication ? (
                    workspace.changedSincePublication ? (
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                        Published v{workspace.publication.version} outdated
                      </span>
                    ) : (
                      <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                        Published · v{workspace.publication.version}
                      </span>
                    )
                  ) : (
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                      Not published
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {workspace.previews.length} student
                  {workspace.previews.length === 1 ? "" : "s"} with complete
                  marks. Pass requires at least {workspace.exam.passPercentage}%
                  in each subject and overall.
                  {workspace.publication
                    ? workspace.changedSincePublication
                      ? " These values differ from the published snapshot until you publish again."
                      : " Students currently see this published result."
                    : " Students cannot see these results until published."}
                </p>
                {workspace.previews.length === 0 ? (
                  <p className="mt-4 rounded-lg border border-dashed bg-muted/20 p-6 text-center text-sm text-muted-foreground">
                    No student has complete marks for this exam yet.
                  </p>
                ) : (
                  <table className="mt-4 w-full min-w-[44rem] text-left text-sm">
                    <thead className="text-muted-foreground">
                      <tr>
                        <th className="pb-2 font-medium">Roll no.</th>
                        <th className="pb-2 font-medium">Student</th>
                        <th className="pb-2 font-medium">Section</th>
                        <th className="pb-2 font-medium">Subjects</th>
                        <th className="pb-2 font-medium">Total</th>
                        <th className="pb-2 font-medium">%</th>
                        <th className="pb-2 font-medium">Grade</th>
                        <th className="pb-2 font-medium">Result</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {workspace.previews.map((preview) => (
                        <tr key={preview.applicationId}>
                          <td className="py-3 font-medium">
                            {preview.rollNumber}
                          </td>
                          <td className="py-3">
                            <p className="font-medium">{preview.studentName}</p>
                            <p className="text-xs text-muted-foreground">
                              {preview.studentNumber}
                            </p>
                            {preview.studentStatus !== "active" ? (
                              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                                {getStatusLabel(preview.studentStatus)} ·{" "}
                                {formatStatusDate(preview.statusChangedAt)}
                              </p>
                            ) : null}
                          </td>
                          <td className="py-3">{preview.sectionName}</td>
                          <td className="py-3">{preview.subjectCount}</td>
                          <td className="py-3">
                            {preview.totalScore}/{preview.totalMaxMarks}
                          </td>
                          <td className="py-3">{preview.percentage}%</td>
                          <td className="py-3 font-medium">{preview.grade}</td>
                          <td className="py-3">
                            <span
                              className={
                                preview.passed
                                  ? "rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
                                  : "rounded-full bg-destructive/10 px-2.5 py-0.5 text-xs font-medium text-destructive"
                              }
                            >
                              {preview.passed ? "Pass" : "Fail"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {workspace.papers.length > 0 ? (
                <p className="text-sm text-muted-foreground">
                  Papers scheduled: {workspace.papers.length}. First paper{" "}
                  {formatDate(workspace.papers[0].examDate)} ·{" "}
                  {workspace.papers[0].subjectName}.
                </p>
              ) : null}
            </>
          ) : null}
        </>
      )}
    </section>
  )
}
