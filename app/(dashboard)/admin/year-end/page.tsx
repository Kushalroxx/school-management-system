import Link from "next/link"

import { ApproveChoicesForm } from "@/components/admin/year-end/approve-choices-form"
import { BulkDecisionForm } from "@/components/admin/year-end/bulk-decision-form"
import { PlacePromotionForm } from "@/components/admin/year-end/place-promotion-form"
import { PromotionDecisionForm } from "@/components/admin/year-end/promotion-decision-form"
import { Button } from "@/components/ui/button"
import { requireRole } from "@/lib/auth/session"
import {
  getYearEndWorkspace,
  getYearEndYearOptions,
  type YearEndPromotionStatus,
  type YearEndYearOption,
} from "@/lib/services/year-end"

const STATUS_LABEL: Record<YearEndPromotionStatus, string> = {
  awaiting_choice: "Awaiting student choice",
  choice_submitted: "Choices submitted — review",
  choice_approved: "Choices approved — ready to place",
  placed: "Placed",
  graduated: "Graduated",
}

const STATUS_CLASS: Record<YearEndPromotionStatus, string> = {
  awaiting_choice: "bg-muted text-muted-foreground",
  choice_submitted: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  choice_approved: "bg-primary/10 text-primary",
  placed: "bg-primary/15 text-primary",
  graduated: "bg-primary/10 text-primary",
}

function firstQueryValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

function parsePositiveId(value: string | undefined) {
  if (!value || !/^\d+$/.test(value)) return null
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
}

function pickDefaultTarget(
  years: YearEndYearOption[],
  source: YearEndYearOption | null
): number | null {
  if (!source) return null
  const active = years.find(
    (year) => year.isActive && year.id !== source.id && year.offeringCount > 0
  )
  if (active) return active.id
  const later = years.find(
    (year) =>
      year.id !== source.id &&
      year.offeringCount > 0 &&
      year.startDate > source.startDate
  )
  if (later) return later.id
  return (
    years.find((year) => year.id !== source.id && year.offeringCount > 0)?.id ??
    null
  )
}

function pickDefaultSource(years: YearEndYearOption[]): number | null {
  const active = years.find((year) => year.isActive) ?? null
  const nonActiveWithEnrollments = years.find(
    (year) => !year.isActive && year.enrollmentCount > 0
  )
  if (active && active.enrollmentCount > 0) {
    const target = pickDefaultTarget(years, active)
    if (target !== null) return active.id
    if (nonActiveWithEnrollments) return nonActiveWithEnrollments.id
    return active.id
  }
  if (active) {
    const target = pickDefaultTarget(years, active)
    if (target !== null) {
      return nonActiveWithEnrollments?.id ?? active.id
    }
  }
  return (
    nonActiveWithEnrollments?.id ??
    years.find((year) => year.enrollmentCount > 0)?.id ??
    active?.id ??
    years[0]?.id ??
    null
  )
}

function formatPaise(paise: number) {
  return `₹${(paise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export default async function AdminYearEndPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  await requireRole("admin")
  const params = await searchParams
  const years = await getYearEndYearOptions()

  const requestedSourceId = parsePositiveId(
    firstQueryValue(params.sourceYearId)
  )
  const explicitSource =
    years.find((year) => year.id === requestedSourceId) ?? null
  const sourceId = explicitSource?.id ?? pickDefaultSource(years)
  const sourceYear = years.find((year) => year.id === sourceId) ?? null

  const targetParam = firstQueryValue(params.targetYearId)
  const requestedTargetId = parsePositiveId(targetParam)
  const explicitTarget =
    requestedTargetId !== null && requestedTargetId !== sourceId
      ? (years.find((year) => year.id === requestedTargetId) ?? null)
      : null
  const targetId =
    targetParam === undefined
      ? pickDefaultTarget(years, sourceYear)
      : targetParam === ""
        ? null
        : (explicitTarget?.id ?? pickDefaultTarget(years, sourceYear))
  const workspace =
    sourceYear !== null
      ? await getYearEndWorkspace(sourceYear.id, targetId)
      : null

  return (
    <section className="space-y-6">
      <header>
        <p className="text-sm font-medium text-primary">Administration</p>
        <h1 className="mt-1 text-3xl font-semibold">Year end</h1>
        <p className="mt-2 max-w-3xl text-muted-foreground">
          Decide who is promoted, repeats or graduates after results. Students
          choose stream and subject options where needed, you review and approve
          the choices, then assign sections with free seats. New roll numbers
          are generated and previous years remain in each student&apos;s
          history. Unpaid balances carry forward automatically.
        </p>
      </header>

      {years.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center">
          <p className="text-sm font-medium">No academic years configured</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Create the source and target academic years in Academic setup first.
          </p>
          <Link
            className="mt-4 inline-flex h-9 items-center rounded-lg border border-border bg-background px-3 text-sm font-medium hover:bg-muted"
            href="/admin/academic-setup/academic-years"
          >
            Open academic years
          </Link>
        </div>
      ) : (
        <form
          className="flex flex-col gap-3 rounded-xl border bg-card p-5 sm:flex-row sm:items-end"
          method="get"
        >
          <label className="block min-w-0 flex-1 space-y-1.5 text-sm font-medium">
            Source academic year (students finishing this year)
            <select
              className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
              defaultValue={sourceYear?.id ?? ""}
              name="sourceYearId"
            >
              {years.map((year) => (
                <option key={year.id} value={year.id}>
                  {year.label}
                  {year.isActive ? " · Active" : ""} · {year.enrollmentCount}{" "}
                  enrolled
                </option>
              ))}
            </select>
          </label>
          <label className="block min-w-0 flex-1 space-y-1.5 text-sm font-medium">
            Target academic year (promotion / repeat destination)
            <select
              className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
              defaultValue={targetId ?? ""}
              name="targetYearId"
            >
              <option value="">None selected</option>
              {years.map((year) => (
                <option key={year.id} value={year.id}>
                  {year.label}
                  {year.isActive ? " · Active" : ""} · {year.offeringCount}{" "}
                  class offering
                  {year.offeringCount === 1 ? "" : "s"}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit">Load cohort</Button>
        </form>
      )}

      {workspace && workspace.sourceYear ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border bg-card p-4 text-sm">
              <p className="text-xs font-medium text-muted-foreground">
                Source year
              </p>
              <p className="mt-1 font-semibold">
                {workspace.sourceYear.label} ·{" "}
                {workspace.sourceYear.enrollmentCount} student
                {workspace.sourceYear.enrollmentCount === 1 ? "" : "s"}
              </p>
            </div>
            <div className="rounded-xl border bg-card p-4 text-sm">
              <p className="text-xs font-medium text-muted-foreground">
                Target year
              </p>
              <p className="mt-1 font-semibold">
                {workspace.targetYear
                  ? `${workspace.targetYear.label} · ${workspace.targetOfferings.length} class offering${
                      workspace.targetOfferings.length === 1 ? "" : "s"
                    }`
                  : "Not selected"}
              </p>
              {!workspace.targetYear ? (
                <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                  Select a target year to promote or repeat students. Graduation
                  works without a target year.
                </p>
              ) : null}
            </div>
          </div>

          {workspace.targetYear ? (
            <div className="rounded-xl border bg-card p-5">
              <h2 className="text-lg font-semibold">
                Target year setup readiness
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Promotions and repeats need class offerings with sections,
                subjects and board rules in {workspace.targetYear.label}.
              </p>
              {workspace.targetOfferings.length === 0 ? (
                <p className="mt-4 rounded-lg border border-dashed bg-muted/20 p-4 text-sm text-muted-foreground">
                  No classes are offered in the target year yet.{" "}
                  <Link
                    className="font-medium text-primary hover:underline"
                    href="/admin/academic-setup/classes"
                  >
                    Configure classes
                  </Link>
                </p>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {workspace.targetOfferings.map((offering) => (
                    <div
                      className="rounded-lg border bg-background p-3 text-sm"
                      key={offering.id}
                    >
                      <p className="font-medium">{offering.className}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {offering.sectionCount} section
                        {offering.sectionCount === 1 ? "" : "s"} ·{" "}
                        {offering.subjectCount} subject
                        {offering.subjectCount === 1 ? "" : "s"} ·{" "}
                        {offering.hasBoardRules
                          ? "Board rules set"
                          : "Board rules missing"}
                        {offering.streamsEnabled ? " · Streams enabled" : ""}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {workspace.students.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center">
              <p className="text-sm font-medium">
                No enrolled students in {workspace.sourceYear.label}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Place students through admissions before running year end.
              </p>
            </div>
          ) : (
            <>
              <BulkDecisionForm
                sourceYearId={workspace.sourceYear.id}
                targetYearId={workspace.targetYear?.id ?? null}
                disabled={
                  !workspace.students.some((student) => {
                    const promotion = student.promotion
                    return (
                      student.studentStatus === "active" &&
                      promotion?.status !== "placed" &&
                      promotion?.status !== "graduated" &&
                      promotion?.decision !== "graduate"
                    )
                  })
                }
              />
              <p className="text-xs text-muted-foreground">
                Tick students in the table below, then use the bulk action
                above. Each row also has its own action controls.
              </p>

              <div className="overflow-x-auto rounded-xl border bg-card p-5">
                <table className="w-full min-w-[76rem] text-left text-sm">
                  <thead className="text-muted-foreground">
                    <tr>
                      <th className="pb-2 font-medium">Select</th>
                      <th className="pb-2 font-medium">Student</th>
                      <th className="pb-2 font-medium">Current placement</th>
                      <th className="pb-2 font-medium">Balance / history</th>
                      <th className="pb-2 font-medium">Year-end decision</th>
                      <th className="pb-2 font-medium">
                        Choices and placement
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {workspace.students.map((student) => {
                      const promotion = student.promotion
                      const isActionable =
                        student.studentStatus === "active" &&
                        promotion?.status !== "placed" &&
                        promotion?.status !== "graduated" &&
                        promotion?.decision !== "graduate"
                      return (
                        <tr key={student.applicationId} className="align-top">
                          <td className="py-4 pr-2">
                            {isActionable ? (
                              <input
                                aria-label={`Select ${student.studentName}`}
                                form="year-end-bulk-form"
                                name="applicationIds"
                                type="checkbox"
                                value={student.applicationId}
                              />
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                Read-only
                              </span>
                            )}
                          </td>
                          <td className="py-4 pr-4">
                            <p className="font-medium">{student.studentName}</p>
                            <p className="text-xs text-muted-foreground">
                              {student.studentNumber}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {student.email}
                            </p>
                            {student.studentStatus !== "active" ? (
                              <span className="mt-1 inline-block rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium capitalize">
                                {student.studentStatus}
                              </span>
                            ) : null}
                          </td>
                          <td className="py-4 pr-4">
                            <p className="font-medium">{student.className}</p>
                            <p className="text-xs text-muted-foreground">
                              Section {student.sectionName} · Roll{" "}
                              {student.rollNumber}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {student.streamName ?? "General"} ·{" "}
                              {student.sourceSubjects
                                .map((subject) => subject.code)
                                .join(", ") || "No subjects"}
                            </p>
                          </td>
                          <td className="py-4 pr-4">
                            <p
                              className={
                                student.unpaidBalancePaise > 0
                                  ? "font-medium text-destructive"
                                  : "text-xs text-muted-foreground"
                              }
                            >
                              {student.unpaidBalancePaise > 0
                                ? `Unpaid ${formatPaise(student.unpaidBalancePaise)}`
                                : "No unpaid balance"}
                            </p>
                            <details className="mt-2 text-xs text-muted-foreground">
                              <summary className="cursor-pointer">
                                History ({student.history.length} year
                                {student.history.length === 1 ? "" : "s"})
                              </summary>
                              <ul className="mt-1 space-y-1">
                                {student.history.map((entry) => (
                                  <li key={entry.applicationId}>
                                    {entry.yearLabel}: {entry.className} · Sec{" "}
                                    {entry.sectionName} ·{" "}
                                    {entry.streamName ?? "General"} · Roll{" "}
                                    {entry.rollNumber} ·{" "}
                                    {entry.subjects
                                      .map((subject) => subject.code)
                                      .join(", ") || "No subjects"}
                                  </li>
                                ))}
                              </ul>
                            </details>
                          </td>
                          <td className="py-4 pr-4">
                            {promotion ? (
                              <div className="space-y-1.5">
                                <p className="font-medium capitalize">
                                  {promotion.decision}
                                </p>
                                <span
                                  className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS_CLASS[promotion.status]}`}
                                >
                                  {STATUS_LABEL[promotion.status]}
                                </span>
                                {promotion.decision !== "graduate" ? (
                                  <p className="text-xs text-muted-foreground">
                                    Goes to {promotion.targetYearLabel ?? "—"} ·{" "}
                                    {promotion.targetClassName ?? "—"}
                                    {promotion.catalog?.streamsEnabled
                                      ? ` · ${promotion.targetStreamName ?? "Stream not chosen"}`
                                      : ""}
                                  </p>
                                ) : null}
                              </div>
                            ) : (
                              <p className="text-xs text-muted-foreground">
                                No decision yet
                              </p>
                            )}
                            {isActionable && (
                              <div className="mt-3">
                                <PromotionDecisionForm
                                  applicationId={student.applicationId}
                                  currentDecision={promotion?.decision}
                                  studentName={student.studentName}
                                  unpaidBalancePaise={
                                    student.unpaidBalancePaise
                                  }
                                  sourceYearId={workspace.sourceYear!.id}
                                  targetYearId={
                                    workspace.targetYear?.id ?? null
                                  }
                                />
                              </div>
                            )}
                          </td>
                          <td className="py-4">
                            {promotion ? (
                              <div className="space-y-3">
                                {promotion.decision !== "graduate" ? (
                                  <>
                                    <p className="text-xs text-muted-foreground">
                                      Subjects:{" "}
                                      {promotion.choices.length > 0
                                        ? promotion.choices
                                            .map(
                                              (subject) =>
                                                `${subject.code} ${subject.name}`
                                            )
                                            .join(", ")
                                        : "None selected yet"}
                                    </p>
                                    {promotion.issues.length > 0 &&
                                    promotion.status !== "placed" ? (
                                      <ul className="list-inside list-disc rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-800 dark:text-amber-300">
                                        {promotion.issues.map((issue) => (
                                          <li key={issue}>{issue}</li>
                                        ))}
                                      </ul>
                                    ) : null}
                                  </>
                                ) : null}

                                {promotion.status === "awaiting_choice" ? (
                                  <p className="text-xs text-muted-foreground">
                                    Waiting for the student to submit stream and
                                    subject choices in their portal.
                                  </p>
                                ) : null}

                                {isActionable &&
                                promotion.decision !== "graduate" &&
                                promotion.status !== "graduated" &&
                                promotion.status === "choice_submitted" ? (
                                  <ApproveChoicesForm
                                    promotionId={promotion.id}
                                  />
                                ) : null}

                                {isActionable &&
                                promotion.decision !== "graduate" &&
                                promotion.status !== "graduated" &&
                                promotion.status === "choice_approved" ? (
                                  <PlacePromotionForm
                                    promotionId={promotion.id}
                                    sections={promotion.sections}
                                  />
                                ) : null}

                                {promotion.status === "placed" ? (
                                  <p className="text-xs font-medium text-primary">
                                    Section {promotion.targetSectionName ?? "—"}{" "}
                                    · Roll {promotion.targetRollNumber ?? "—"}
                                  </p>
                                ) : null}
                                {student.studentStatus === "left" ? (
                                  <p className="text-xs text-muted-foreground">
                                    Left students are excluded from year-end
                                    decisions.
                                  </p>
                                ) : null}
                                {student.studentStatus === "graduated" ||
                                promotion.status === "graduated" ||
                                promotion.decision === "graduate" ? (
                                  <p className="text-xs text-muted-foreground">
                                    Completed year-end history — no actions
                                    available.
                                  </p>
                                ) : null}
                              </div>
                            ) : (
                              <p className="text-xs text-muted-foreground">
                                {student.studentStatus === "graduated"
                                  ? "Graduated — completed and read-only."
                                  : student.studentStatus === "left"
                                    ? "Left — excluded from year-end decisions."
                                    : "Choose a decision to start the year-end flow."}
                              </p>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      ) : null}
    </section>
  )
}
