import { ExamForm } from "@/components/admin/academic-setup/exam-form"
import { PaperForm } from "@/components/admin/academic-setup/paper-form"
import { getBoardRules, getSubjects } from "@/lib/services/academic"
import { getExams, getPapers } from "@/lib/services/exams"

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

function formatExamDate(date: string) {
  return dateFormatter.format(new Date(`${date}T00:00:00Z`))
}

export default async function ExamsPage() {
  const [rules, subjects, examRows, paperRows] = await Promise.all([
    getBoardRules(),
    getSubjects(),
    getExams(),
    getPapers(),
  ])
  const offerings = rules.map((rule) => ({
    academicYearClassId: rule.academicYearClassId,
    className: rule.className,
    yearLabel: rule.yearLabel,
    boardName: rule.boardName,
    semesterCount: rule.semesterCount,
  }))
  const papersByExam = new Map<number, typeof paperRows>()
  for (const paper of paperRows) {
    const examPapers = papersByExam.get(paper.examId) ?? []
    examPapers.push(paper)
    papersByExam.set(paper.examId, examPapers)
  }

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold">Exams and papers</h1>
        <p className="mt-2 max-w-3xl text-muted-foreground">
          Create semester exams from the configured board rules, then schedule
          each subject&apos;s paper with its date, time and maximum marks.
        </p>
      </header>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(22rem,0.8fr)]">
        <div className="space-y-4">
          {examRows.map((exam) => {
            const examPapers = papersByExam.get(exam.id) ?? []
            return (
              <article
                className="overflow-x-auto rounded-xl border bg-card p-5"
                key={exam.id}
              >
                <header className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">
                      {exam.className} — {exam.yearLabel}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {exam.boardName} · Semester {exam.semester}
                    </p>
                  </div>
                  <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                    {examPapers.length}{" "}
                    {examPapers.length === 1 ? "paper" : "papers"}
                  </span>
                </header>
                {examPapers.length === 0 ? (
                  <p className="mt-4 text-sm text-muted-foreground">
                    No papers scheduled yet.
                  </p>
                ) : (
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
                      {examPapers.map((paper) => (
                        <tr key={paper.id}>
                          <td className="py-3">
                            <p className="font-medium">{paper.subjectName}</p>
                            <p className="text-xs text-muted-foreground">
                              {paper.subjectCode}
                              {paper.streamName ? ` · ${paper.streamName}` : ""}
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
                )}
              </article>
            )
          })}
          {examRows.length === 0 ? (
            <div className="rounded-xl border bg-card p-5">
              <p className="text-sm text-muted-foreground">
                No exams configured yet. Create a semester exam to start
                scheduling papers.
              </p>
            </div>
          ) : null}
        </div>
        <div className="space-y-6">
          <div className="rounded-xl border bg-card p-5">
            <h2 className="text-lg font-semibold">Create semester exam</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              One exam can be configured per class and semester.
            </p>
            <div className="mt-5">
              <ExamForm offerings={offerings} />
            </div>
          </div>
          <div className="rounded-xl border bg-card p-5">
            <h2 className="text-lg font-semibold">Add subject paper</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Only subjects offered for the exam&apos;s class and year are
              listed.
            </p>
            <div className="mt-5">
              <PaperForm exams={examRows} subjects={subjects} />
            </div>
          </div>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        Student-specific timetable clash checks will use approved subject
        choices once student enrolments are connected. Lists show up to the
        latest 200 exams and papers.
      </p>
    </section>
  )
}
