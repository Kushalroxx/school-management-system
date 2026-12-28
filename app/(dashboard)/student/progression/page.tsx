import { ProgressionChoiceForm } from "@/components/student/progression-choice-form"
import { requireRole } from "@/lib/auth/session"
import { getStudentProgressionData } from "@/lib/services/year-end"
import {
  formatStatusDate,
  getStatusLabel,
} from "@/lib/studentLifecycle/format"

const STATUS_LABEL: Record<string, string> = {
  awaiting_choice: "Choose your subjects",
  choice_submitted: "Submitted for school approval",
  choice_approved: "Approved — waiting for section placement",
  placed: "Section placed",
  graduated: "Graduated",
}

const DECISION_LABEL: Record<string, string> = {
  promote: "Promote",
  repeat: "Repeat",
  graduate: "Graduate",
}

export default async function StudentProgressionPage() {
  const user = await requireRole("student")
  const data = await getStudentProgressionData(user.id)

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Student</p>
          <h1 className="mt-1 text-3xl font-semibold">
            Progression &amp; history
          </h1>
          <p className="mt-2 max-w-3xl text-muted-foreground">
            Confirm stream and subject choices before the next academic year,
            and review your year-by-year placement history.
          </p>
        </div>
        <span className="inline-flex w-fit rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary capitalize">
          Status: {getStatusLabel(data.status)}
        </span>
      </header>

      {data.status !== "active" ? (
        <div className="rounded-xl border bg-card p-5 text-sm">
          <p className="font-medium">
            Student status: {getStatusLabel(data.status)} · effective{" "}
            {formatStatusDate(data.statusChangedAt)}
          </p>
          <p className="mt-1 text-muted-foreground">
            You have{" "}
            {data.status === "graduated" ? "graduated" : "left"}; your records
            and history remain available below. New progression choices are
            unavailable.
          </p>
        </div>
      ) : null}

      {data.promotions.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center">
          <p className="text-sm font-medium">No year-end actions yet</p>
          <p className="mx-auto mt-1 max-w-xl text-sm text-muted-foreground">
            When the school starts year-end processing, your promotion,
            repetition or graduation and any subject choices will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {data.promotions.map((promotion) => {
            const editable =
              data.status === "active" &&
              promotion.decision !== "graduate" &&
              (promotion.status === "awaiting_choice" ||
                promotion.status === "choice_submitted")
            return (
              <article
                className="rounded-xl border bg-card p-5"
                key={promotion.id}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">
                      {promotion.sourceYearLabel} · {promotion.sourceClassName}{" "}
                      →{" "}
                      {promotion.decision === "graduate"
                        ? "Graduation"
                        : `${promotion.targetYearLabel ?? "Next year"} · ${
                            promotion.targetClassName ?? "Next class"
                          }`}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      School decision: {DECISION_LABEL[promotion.decision]}.{" "}
                      {promotion.status !== "graduated"
                        ? `Target: ${promotion.targetYearLabel ?? "—"} ${
                            promotion.targetClassName ?? ""
                          }${
                            promotion.catalog?.streamsEnabled
                              ? ` · ${
                                  promotion.targetStreamName ??
                                  "Stream not selected"
                                }`
                              : ""
                          }.`
                        : ""}
                    </p>
                  </div>
                  <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                    {STATUS_LABEL[promotion.status] ?? promotion.status}
                  </span>
                </div>

                {promotion.status === "placed" ? (
                  <p className="mt-4 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm font-medium text-primary">
                    Placed in Section {promotion.targetSectionName ?? "—"} with
                    roll number {promotion.targetRollNumber ?? "—"}.
                  </p>
                ) : null}

                {promotion.decision !== "graduate" ? (
                  <div className="mt-4">
                    <p className="text-xs font-medium text-muted-foreground">
                      Current subject choices
                    </p>
                    <p className="mt-1 text-sm">
                      {promotion.choices.length > 0
                        ? promotion.choices
                            .map(
                              (subject) =>
                                `${subject.code} — ${subject.name} (${subject.category})`
                            )
                            .join(", ")
                        : "None selected yet."}
                    </p>
                  </div>
                ) : null}

                {editable && promotion.catalog ? (
                  <ProgressionChoiceForm
                    boardRules={promotion.catalog.boardRules}
                    issues={promotion.issues}
                    promotionId={promotion.id}
                    selectedSubjectIds={promotion.choices.map(
                      (subject) => subject.id
                    )}
                    streams={promotion.catalog.streams}
                    streamsEnabled={promotion.catalog.streamsEnabled}
                    subjects={promotion.catalog.subjects}
                    targetStreamId={promotion.targetStreamId}
                  />
                ) : null}

                {promotion.status === "awaiting_choice" &&
                !promotion.catalog?.boardRules ? (
                  <p className="mt-4 text-xs text-destructive">
                    Subject options are still being configured by the school.
                  </p>
                ) : null}

                {promotion.status === "choice_submitted" ? (
                  <p className="mt-4 text-xs text-muted-foreground">
                    The school will review these choices. You can update them
                    until they are approved.
                  </p>
                ) : null}
              </article>
            )
          })}
        </div>
      )}

      <div className="rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">Academic history</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Every academic year remains listed with its class, section, stream,
          roll number and subjects.
        </p>
        {data.history.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            No enrollment history yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="pb-2 font-medium">Academic year</th>
                  <th className="pb-2 font-medium">Class</th>
                  <th className="pb-2 font-medium">Section</th>
                  <th className="pb-2 font-medium">Stream</th>
                  <th className="pb-2 font-medium">Roll no.</th>
                  <th className="pb-2 font-medium">Subjects</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.history.map((entry) => (
                  <tr key={entry.applicationId}>
                    <td className="py-3 font-medium">{entry.yearLabel}</td>
                    <td className="py-3">{entry.className}</td>
                    <td className="py-3">{entry.sectionName}</td>
                    <td className="py-3">{entry.streamName ?? "General"}</td>
                    <td className="py-3">{entry.rollNumber}</td>
                    <td className="py-3 text-xs text-muted-foreground">
                      {entry.subjects
                        .map((subject) => `${subject.code} ${subject.name}`)
                        .join(", ") || "No subjects"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
