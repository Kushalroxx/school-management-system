import Link from "next/link"
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  FileText,
} from "lucide-react"
import { StudentRequestExceptionForm } from "@/components/admitCards/studentRequestExceptionForm"
import {
  formatInr,
  getStudentAdmitCardsList,
} from "@/lib/admitCards/queries"
import { requireRole } from "@/lib/auth/session"
import { formatClassLabel } from "@/lib/studentLifecycle/format"

export default async function StudentAdmitCardsPage() {
  const user = await requireRole("student")
  const data = await getStudentAdmitCardsList(user.id)

  if (!data.activeYear || !data.enrollment) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center shadow-xs">
          <FileText className="mx-auto size-8 text-muted-foreground" />
          <h1 className="mt-3 text-base font-semibold text-foreground">
            {!data.activeYear
              ? "No Active Academic Year"
              : "Not Enrolled Yet"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {!data.activeYear
              ? "Admit cards will appear once the current academic year is active."
              : "Admit cards appear after your admission is approved and you are placed in a section."}
          </p>
        </div>
      </div>
    )
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Admit Cards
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
        <span className="inline-flex w-fit items-center rounded-md border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-foreground">
          AY {data.activeYear.label}
        </span>
      </header>

      {data.cards.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/20 p-10 text-center">
          <p className="text-sm font-medium text-foreground">
            No exams scheduled yet
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Once your school schedules semester exams, they will appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.cards.map((card) => {
            const { eligibility } = card
            const canDownload = eligibility.isEligible && card.paperCount > 0
            const exc = eligibility.exception

            return (
              <div
                key={card.examId}
                className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-semibold text-foreground">
                        Semester {card.semester}
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        {card.paperCount} selected{" "}
                        {card.paperCount === 1 ? "paper" : "papers"}
                        {card.firstExamDate
                          ? ` • Starts ${card.firstExamDate}`
                          : ""}
                      </p>
                    </div>

                    {eligibility.isEligible ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                        <CheckCircle2 className="size-3" />
                        {eligibility.isFeeCleared
                          ? "Fees cleared"
                          : "Exception approved"}
                      </span>
                    ) : exc?.status === "pending" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                        <Clock className="size-3" />
                        Exception pending
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2.5 py-0.5 text-[11px] font-medium text-destructive">
                        <AlertCircle className="size-3" />
                        Locked
                      </span>
                    )}
                  </div>

                  {/* Fee & Exception details */}
                  <div className="mt-4 rounded-lg bg-muted/40 p-3 text-xs">
                    {eligibility.dueExists ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">
                          Semester fee balance
                        </span>
                        <span
                          className={`font-semibold ${
                            eligibility.isFeeCleared
                              ? "text-primary"
                              : "text-destructive"
                          }`}
                        >
                          {formatInr(eligibility.balancePaise ?? 0)}
                        </span>
                      </div>
                    ) : (
                      <p className="text-muted-foreground">
                        Fee due for Semester {card.semester} has not been
                        generated yet.
                      </p>
                    )}

                    {exc && (
                      <div className="mt-2 border-t border-border/70 pt-2">
                        <p className="font-medium capitalize text-foreground">
                          Exception status: {exc.status}
                        </p>
                        {exc.decisionNote && (
                          <p className="mt-0.5 text-muted-foreground">
                            Office note: {exc.decisionNote}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4">
                  {canDownload ? (
                    <Link
                      href={`/student/admit-cards/${card.examId}`}
                      className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90"
                    >
                      <Download className="size-3.5" />
                      View &amp; Download Admit Card
                    </Link>
                  ) : eligibility.isEligible && card.paperCount === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Eligible, but no exam papers are scheduled for your
                      selected subjects yet.
                    </p>
                  ) : exc?.status === "pending" ? (
                    <p className="text-xs text-muted-foreground">
                      Your exception request is under review by the school
                      office.
                    </p>
                  ) : (
                    <StudentRequestExceptionForm
                      examId={card.examId}
                      label={
                        exc?.status === "rejected"
                          ? "Submit new request"
                          : "Request exception"
                      }
                    />
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}