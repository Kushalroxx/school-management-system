"use client"

import { useMemo, useState } from "react"

import { ApproveChoicesForm } from "@/components/admin/year-end/approve-choices-form"
import { BulkDecisionForm } from "@/components/admin/year-end/bulk-decision-form"
import { PlacePromotionForm } from "@/components/admin/year-end/place-promotion-form"
import { PromotionDecisionForm } from "@/components/admin/year-end/promotion-decision-form"
import { Button } from "@/components/ui/button"
import { formatInr } from "@/lib/studentLifecycle/format"

type PromotionStatus =
  | "awaiting_choice"
  | "choice_submitted"
  | "choice_approved"
  | "placed"
  | "graduated"

type StageFilter =
  | "all"
  | "needs_decision"
  | "awaiting_choice"
  | "choice_submitted"
  | "choice_approved"
  | "completed"
  | "left"

export type YearEndWorkspaceStudent = {
  applicationId: number
  studentName: string
  studentNumber: string
  email: string
  studentStatus: "active" | "graduated" | "left"
  className: string
  sectionName: string
  rollNumber: string
  streamName: string | null
  sourceSubjects: Array<{ code: string }>
  unpaidBalancePaise: number
  history: Array<{
    applicationId: number
    yearLabel: string
    className: string
    sectionName: string
    streamName: string | null
    rollNumber: string
    subjects: Array<{ code: string }>
  }>
  promotion: {
    id: number
    decision: "promote" | "repeat" | "graduate"
    status: PromotionStatus
    targetYearLabel: string | null
    targetClassName: string | null
    targetStreamName: string | null
    targetSectionName: string | null
    targetRollNumber: string | null
    catalog?: { streamsEnabled: boolean } | null
    choices: Array<{ code: string; name: string }>
    issues: string[]
    sections: Array<{
      id: number
      name: string
      seatLimit: number
      occupiedSeats: number
    }>
  } | null
}

const STATUS_LABEL: Record<PromotionStatus, string> = {
  awaiting_choice: "Waiting for student",
  choice_submitted: "Review choices",
  choice_approved: "Ready to place",
  placed: "Placed",
  graduated: "Graduated",
}

const STATUS_CLASS: Record<PromotionStatus, string> = {
  awaiting_choice: "bg-muted text-muted-foreground",
  choice_submitted: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  choice_approved: "bg-primary/10 text-primary",
  placed: "bg-primary/15 text-primary",
  graduated: "bg-primary/10 text-primary",
}

function isStudentActionable(student: YearEndWorkspaceStudent) {
  const promotion = student.promotion
  return (
    student.studentStatus === "active" &&
    promotion?.status !== "placed" &&
    promotion?.status !== "graduated" &&
    promotion?.decision !== "graduate"
  )
}

function getStudentStage(student: YearEndWorkspaceStudent): StageFilter {
  if (student.studentStatus === "left") return "left"
  const promotion = student.promotion
  if (
    student.studentStatus === "graduated" ||
    promotion?.status === "placed" ||
    promotion?.status === "graduated" ||
    promotion?.decision === "graduate"
  ) {
    return "completed"
  }
  if (!promotion) return "needs_decision"
  if (promotion.status === "awaiting_choice") return "awaiting_choice"
  if (promotion.status === "choice_submitted") return "choice_submitted"
  if (promotion.status === "choice_approved") return "choice_approved"
  return "completed"
}

export function YearEndWorkspace({
  sourceYear,
  targetYear,
  students,
}: {
  sourceYear: { id: number; label: string; enrollmentCount: number }
  targetYear: { id: number; label: string } | null
  students: YearEndWorkspaceStudent[]
}) {
  const [stage, setStage] = useState<StageFilter>("all")
  const [classFilter, setClassFilter] = useState("all")
  const [search, setSearch] = useState("")
  const [selectedIds, setSelectedIds] = useState<Set<number>>(() => new Set())
  const [editingDecisionIds, setEditingDecisionIds] = useState<Set<number>>(
    () => new Set()
  )

  const classOptions = useMemo(
    () =>
      Array.from(new Set(students.map((s) => s.className))).sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true })
      ),
    [students]
  )

  const counts = useMemo(() => {
    const tally: Record<StageFilter, number> = {
      all: students.length,
      needs_decision: 0,
      awaiting_choice: 0,
      choice_submitted: 0,
      choice_approved: 0,
      completed: 0,
      left: 0,
    }
    for (const student of students) {
      tally[getStudentStage(student)] += 1
    }
    return tally
  }, [students])

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase()
    return students.filter((student) => {
      if (stage !== "all" && getStudentStage(student) !== stage) return false
      if (classFilter !== "all" && student.className !== classFilter) {
        return false
      }
      if (!q) return true
      return (
        student.studentName.toLowerCase().includes(q) ||
        student.studentNumber.toLowerCase().includes(q) ||
        student.email.toLowerCase().includes(q) ||
        student.rollNumber.toLowerCase().includes(q)
      )
    })
  }, [students, stage, classFilter, search])

  const visibleActionableIds = useMemo(
    () =>
      filteredStudents
        .filter(isStudentActionable)
        .map((student) => student.applicationId),
    [filteredStudents]
  )

  const selectedStudents = useMemo(
    () =>
      students.filter(
        (student) =>
          isStudentActionable(student) && selectedIds.has(student.applicationId)
      ),
    [students, selectedIds]
  )

  const selectedUnpaidCount = selectedStudents.filter(
    (student) => student.unpaidBalancePaise > 0
  ).length
  const selectedUnpaidTotalPaise = selectedStudents.reduce(
    (sum, student) => sum + Math.max(0, student.unpaidBalancePaise),
    0
  )

  const visibleIdSet = useMemo(
    () => new Set(filteredStudents.map((s) => s.applicationId)),
    [filteredStudents]
  )
  const hiddenSelectedCount = selectedStudents.filter(
    (student) => !visibleIdSet.has(student.applicationId)
  ).length

  const allVisibleSelected =
    visibleActionableIds.length > 0 &&
    visibleActionableIds.every((id) => selectedIds.has(id))

  function toggleStudent(applicationId: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(applicationId)) next.delete(applicationId)
      else next.add(applicationId)
      return next
    })
  }

  function toggleSelectAllVisible() {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (allVisibleSelected) {
        for (const id of visibleActionableIds) next.delete(id)
      } else {
        for (const id of visibleActionableIds) next.add(id)
      }
      return next
    })
  }

  function toggleEditingDecision(applicationId: number) {
    setEditingDecisionIds((prev) => {
      const next = new Set(prev)
      if (next.has(applicationId)) next.delete(applicationId)
      else next.add(applicationId)
      return next
    })
  }

  const tabs: Array<{
    key: StageFilter
    label: string
    highlight?: "amber" | "primary"
  }> = [
    { key: "all", label: "All" },
    { key: "needs_decision", label: "Needs decision" },
    { key: "awaiting_choice", label: "Waiting" },
    {
      key: "choice_submitted",
      label: "Review choices",
      highlight: counts.choice_submitted > 0 ? "amber" : undefined,
    },
    {
      key: "choice_approved",
      label: "Ready to place",
      highlight: counts.choice_approved > 0 ? "primary" : undefined,
    },
    { key: "completed", label: "Completed" },
    ...(counts.left > 0 ? [{ key: "left" as const, label: "Left" }] : []),
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const active = stage === tab.key
          return (
            <button
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : tab.highlight === "amber"
                    ? "border-amber-500/40 bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
                    : tab.highlight === "primary"
                      ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/20"
                      : "bg-card text-foreground hover:bg-muted"
              }`}
              key={tab.key}
              onClick={() => setStage(tab.key)}
              type="button"
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-xs ${
                  active ? "bg-background/20" : "bg-muted text-muted-foreground"
                }`}
              >
                {counts[tab.key]}
              </span>
            </button>
          )
        })}
      </div>

      <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <input
            aria-label="Search students"
            className="h-9 w-full rounded-lg border bg-background px-3 text-sm sm:max-w-xs"
            onChange={(event) => setSearch(event.currentTarget.value)}
            placeholder="Search name, roll, ID, or email..."
            type="search"
            value={search}
          />
          {classOptions.length > 1 ? (
            <select
              aria-label="Filter by class"
              className="h-9 rounded-lg border bg-background px-3 text-sm"
              onChange={(event) => setClassFilter(event.currentTarget.value)}
              value={classFilter}
            >
              <option value="all">All classes</option>
              {classOptions.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {visibleActionableIds.length > 0 ? (
            <Button
              onClick={toggleSelectAllVisible}
              size="sm"
              type="button"
              variant="outline"
            >
              {allVisibleSelected
                ? `Unselect shown (${visibleActionableIds.length})`
                : `Select all shown (${visibleActionableIds.length})`}
            </Button>
          ) : null}
          {selectedStudents.length > 0 ? (
            <Button
              onClick={() => setSelectedIds(new Set())}
              size="sm"
              type="button"
              variant="outline"
            >
              Clear ({selectedStudents.length})
            </Button>
          ) : null}
        </div>
      </div>

      {filteredStudents.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center text-sm text-muted-foreground">
          No students match the current tab or search filter.
        </div>
      ) : (
        <div className="divide-y rounded-xl border bg-card">
          {filteredStudents.map((student) => {
            const promotion = student.promotion
            const isActionable = isStudentActionable(student)
            const isSelected = selectedIds.has(student.applicationId)
            const isEditingDecision = editingDecisionIds.has(
              student.applicationId
            )

            return (
              <article
                className={`p-4 transition-colors ${
                  isSelected ? "bg-primary/5" : ""
                }`}
                key={student.applicationId}
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className="pt-0.5">
                      {isActionable ? (
                        <input
                          aria-label={`Select ${student.studentName}`}
                          checked={isSelected}
                          className="h-4 w-4 rounded border"
                          onChange={() => toggleStudent(student.applicationId)}
                          type="checkbox"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="block h-4 w-4"
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold">{student.studentName}</h3>
                        <span className="text-xs text-muted-foreground">
                          {student.studentNumber}
                        </span>
                        {student.studentStatus !== "active" ? (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium capitalize">
                            {student.studentStatus}
                          </span>
                        ) : null}
                        {promotion ? (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS_CLASS[promotion.status]}`}
                          >
                            {STATUS_LABEL[promotion.status]}
                          </span>
                        ) : student.studentStatus === "active" ? (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                            Needs decision
                          </span>
                        ) : null}
                      </div>

                      <p className="text-xs text-muted-foreground">
                        {student.className} · Sec {student.sectionName} · Roll{" "}
                        {student.rollNumber}
                        {student.streamName ? ` · ${student.streamName}` : ""} ·{" "}
                        {student.email}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                        <span
                          className={
                            student.unpaidBalancePaise > 0
                              ? "font-medium text-destructive"
                              : "text-muted-foreground"
                          }
                        >
                          {student.unpaidBalancePaise > 0
                            ? `Unpaid balance: ${formatInr(student.unpaidBalancePaise)}`
                            : "Fees clear"}
                        </span>

                        {promotion && promotion.decision !== "graduate" ? (
                          <span className="text-muted-foreground">
                            <span className="font-medium capitalize text-foreground">
                              {promotion.decision}
                            </span>{" "}
                            → {promotion.targetYearLabel ?? "—"} ·{" "}
                            {promotion.targetClassName ?? "—"}
                            {promotion.catalog?.streamsEnabled
                              ? ` · ${promotion.targetStreamName ?? "Stream pending"}`
                              : ""}
                          </span>
                        ) : promotion?.decision === "graduate" ? (
                          <span className="font-medium text-foreground">
                            Decision: Graduate
                          </span>
                        ) : null}
                      </div>

                      {promotion &&
                      promotion.decision !== "graduate" &&
                      promotion.choices.length > 0 ? (
                        <p className="text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">
                            Chosen subjects:
                          </span>{" "}
                          {promotion.choices
                            .map((subject) => `${subject.code} ${subject.name}`)
                            .join(", ")}
                        </p>
                      ) : null}

                      {promotion &&
                      promotion.issues.length > 0 &&
                      promotion.status !== "placed" ? (
                        <ul className="list-inside list-disc rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                          {promotion.issues.map((issue) => (
                            <li key={issue}>{issue}</li>
                          ))}
                        </ul>
                      ) : null}

                      <details className="text-xs text-muted-foreground">
                        <summary className="cursor-pointer hover:text-foreground">
                          History ({student.history.length} year
                          {student.history.length === 1 ? "" : "s"}) · Current
                          subjects:{" "}
                          {student.sourceSubjects
                            .map((subject) => subject.code)
                            .join(", ") || "None"}
                        </summary>
                        <ul className="mt-2 space-y-1 rounded-lg bg-muted/30 p-2.5">
                          {student.history.map((entry) => (
                            <li key={entry.applicationId}>
                              <span className="font-medium text-foreground">
                                {entry.yearLabel}:
                              </span>{" "}
                              {entry.className} · Sec {entry.sectionName} ·{" "}
                              {entry.streamName ?? "General"} · Roll{" "}
                              {entry.rollNumber} ·{" "}
                              {entry.subjects
                                .map((subject) => subject.code)
                                .join(", ") || "No subjects"}
                            </li>
                          ))}
                        </ul>
                      </details>
                    </div>
                  </div>

                  <div className="shrink-0 pl-7 lg:w-80 lg:pl-0">
                    {!isActionable ? (
                      <div className="rounded-lg border bg-muted/20 p-3 text-xs">
                        {promotion?.status === "placed" ? (
                          <p className="font-medium text-primary">
                            Placed in Section{" "}
                            {promotion.targetSectionName ?? "—"} · Roll{" "}
                            {promotion.targetRollNumber ?? "—"}
                          </p>
                        ) : student.studentStatus === "left" ? (
                          <p className="text-muted-foreground">
                            Left — excluded from year-end actions.
                          </p>
                        ) : (
                          <p className="text-muted-foreground">
                            Graduated — read-only record.
                          </p>
                        )}
                      </div>
                    ) : !promotion ? (
                      <div className="rounded-lg border bg-muted/20 p-3">
                        <p className="mb-2 text-xs font-medium text-muted-foreground">
                          Step 1 — Choose decision
                        </p>
                        <PromotionDecisionForm
                          applicationId={student.applicationId}
                          key={`decision-${student.applicationId}-new`}
                          sourceYearId={sourceYear.id}
                          studentName={student.studentName}
                          targetYearId={targetYear?.id ?? null}
                          unpaidBalancePaise={student.unpaidBalancePaise}
                        />
                      </div>
                    ) : (
                      <div className="space-y-2 rounded-lg border bg-muted/20 p-3">
                        {promotion.status === "awaiting_choice" ? (
                          <p className="text-xs text-muted-foreground">
                            Step 2 — Waiting for the student to submit stream
                            and subject choices in their portal.
                          </p>
                        ) : null}

                        {promotion.status === "choice_submitted" ? (
                          <div className="space-y-2">
                            <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                              Step 3 — Review &amp; approve choices
                            </p>
                            <ApproveChoicesForm
                              hasIssues={promotion.issues.length > 0}
                              key={`approve-${promotion.id}`}
                              promotionId={promotion.id}
                            />
                          </div>
                        ) : null}

                        {promotion.status === "choice_approved" ? (
                          <div className="space-y-2">
                            <p className="text-xs font-medium text-primary">
                              Step 4 — Assign target section
                            </p>
                            <PlacePromotionForm
                              key={`place-${promotion.id}`}
                              promotionId={promotion.id}
                              sections={promotion.sections}
                            />
                          </div>
                        ) : null}

                        <div className="border-t pt-2">
                          <button
                            className="text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                            onClick={() =>
                              toggleEditingDecision(student.applicationId)
                            }
                            type="button"
                          >
                            {isEditingDecision
                              ? "Hide decision editor"
                              : "Change decision"}
                          </button>
                          {isEditingDecision ? (
                            <div className="mt-2">
                              <PromotionDecisionForm
                                applicationId={student.applicationId}
                                currentDecision={promotion.decision}
                                key={`decision-${student.applicationId}-${promotion.decision}`}
                                sourceYearId={sourceYear.id}
                                studentName={student.studentName}
                                targetYearId={targetYear?.id ?? null}
                                unpaidBalancePaise={student.unpaidBalancePaise}
                              />
                            </div>
                          ) : null}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <BulkDecisionForm
        hiddenSelectedCount={hiddenSelectedCount}
        onClear={() => setSelectedIds(new Set())}
        selectedIds={selectedStudents.map((s) => s.applicationId)}
        selectedUnpaidCount={selectedUnpaidCount}
        selectedUnpaidTotalPaise={selectedUnpaidTotalPaise}
        sourceYearId={sourceYear.id}
        targetYearId={targetYear?.id ?? null}
      />
    </div>
  )
}