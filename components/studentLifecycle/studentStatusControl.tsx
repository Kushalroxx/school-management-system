"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import {
  AlertTriangle,
  GraduationCap,
  RotateCcw,
  UserMinus,
  X,
} from "lucide-react"
import { updateStudentStatusAction } from "@/app/actions/studentLifecycle"
import {
  extractIsoDatePrefix,
  formatInr,
  getTodayIsoDateIst,
  type StudentStatus,
} from "@/lib/studentLifecycle/format"
import type { StudentUnpaidDueSummary } from "@/lib/studentLifecycle/queries"

type Props = {
  userId: string
  studentName: string
  currentStatus: StudentStatus
  currentDate: string | null
  currentReason: string | null
  totalBalancePaise: number
  unpaidDues: StudentUnpaidDueSummary[]
  openPromotionCount: number
}

export function StudentStatusControl({
  userId,
  studentName,
  currentStatus,
  currentDate,
  currentReason,
  totalBalancePaise,
  unpaidDues,
  openPromotionCount,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [modalMode, setModalMode] = useState<"graduated" | "left" | null>(null)
  const [effectiveDate, setEffectiveDate] = useState(getTodayIsoDateIst())
  const [reason, setReason] = useState("")
  const [ackUnpaid, setAckUnpaid] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const today = getTodayIsoDateIst()

  function openModal(mode: "graduated" | "left") {
    setError(null)
    setFeedback(null)
    setAckUnpaid(false)
    setEffectiveDate(
      currentStatus === mode
        ? extractIsoDatePrefix(currentDate) ?? today
        : today
    )
    setReason(currentStatus === mode ? currentReason ?? "" : "")
    setModalMode(mode)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!modalMode) return
    setError(null)

    startTransition(async () => {
      const request = {
        userId,
        targetStatus: modalMode,
        effectiveDate,
        reason,
        acknowledgeUnpaidBalance: ackUnpaid,
      }
      let res = await updateStudentStatusAction(request)
      if (
        !res.ok &&
        (res.requiresPromotionConfirmation ||
          res.requiresGraduatedPromotionConfirmation) &&
        window.confirm(res.error)
      ) {
        res = await updateStudentStatusAction({
          ...request,
          confirmOpenPromotions: true,
          confirmGraduatedPromotionConflict: true,
        })
      }
      if (!res.ok) {
        setError(res.error)
        return
      }
      setModalMode(null)
      setFeedback(
        modalMode === "graduated"
          ? "Student marked as Graduated. All history and receipts remain searchable."
          : "Student marked as Left. All history and receipts remain searchable."
      )
      router.refresh()
    })
  }

  function handleRestoreActive() {
    if (
      !window.confirm(
        `Restore ${studentName} to Active status? This clears the recorded exit/graduation date and reason.`
      )
    ) {
      return
    }
    setError(null)
    setFeedback(null)

    startTransition(async () => {
      const request = {
        userId,
        targetStatus: "active",
      } as const
      let res = await updateStudentStatusAction(request)
      if (
        !res.ok &&
        (res.requiresPromotionConfirmation ||
          res.requiresGraduatedPromotionConfirmation) &&
        window.confirm(res.error)
      ) {
        res = await updateStudentStatusAction({
          ...request,
          confirmOpenPromotions: true,
          confirmGraduatedPromotionConflict: true,
        })
      }
      if (!res.ok) {
        setError(res.error)
        return
      }
      setFeedback("Student restored to Active status.")
      router.refresh()
    })
  }

  return (
    <div className="space-y-3 print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        {currentStatus === "active" ? (
          <>
            <button
              type="button"
              onClick={() => openModal("graduated")}
              disabled={isPending}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              <GraduationCap aria-hidden="true" className="size-3.5" />
              Mark Graduated
            </button>
            <button
              type="button"
              onClick={() => openModal("left")}
              disabled={isPending}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/20 disabled:opacity-50"
            >
              <UserMinus aria-hidden="true" className="size-3.5" />
              Mark Left
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => openModal(currentStatus)}
              disabled={isPending}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
            >
              Edit {currentStatus === "graduated" ? "graduation" : "exit"} details
            </button>
            <button
              type="button"
              onClick={() =>
                openModal(currentStatus === "graduated" ? "left" : "graduated")
              }
              disabled={isPending}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
            >
              Switch to{" "}
              {currentStatus === "graduated" ? "Left" : "Graduated"}
            </button>
            <button
              type="button"
              onClick={handleRestoreActive}
              disabled={isPending}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-3.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
            >
              <RotateCcw aria-hidden="true" className="size-3.5" />
              Restore to Active
            </button>
          </>
        )}
      </div>

      {feedback && (
        <div className="rounded-lg border border-primary/30 bg-primary/10 px-3.5 py-2 text-xs font-medium text-primary">
          {feedback}
        </div>
      )}

      {error && !modalMode && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2 text-xs font-medium text-destructive">
          {error}
        </div>
      )}

      {modalMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-status-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg space-y-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-lg"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2
                  id="student-status-modal-title"
                  className="text-base font-semibold text-foreground"
                >
                  {modalMode === "graduated"
                    ? "Mark Student as Graduated"
                    : "Mark Student as Left"}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {studentName} — Records, receipts, and yearly history stay
                  preserved and searchable.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                aria-label="Close modal"
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Live Unpaid Balance Warning */}
            {totalBalancePaise > 0 && (
              <div className="space-y-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3.5 text-xs">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
                  <div className="space-y-1">
                    <p className="font-semibold text-destructive">
                      Unpaid balance warning: {formatInr(totalBalancePaise)}
                    </p>
                    <ul className="list-disc space-y-0.5 pl-4 text-foreground">
                      {unpaidDues.map((due) => (
                        <li key={due.feeDueId}>
                          AY {due.academicYearLabel} • Class {due.className}
                          {due.sectionName ? ` (${due.sectionName})` : ""} • Sem{" "}
                          {due.semester}:{" "}
                          <span className="font-semibold">
                            {formatInr(due.balancePaise)}
                          </span>{" "}
                          due
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <label className="mt-2 flex cursor-pointer items-start gap-2 rounded border border-destructive/30 bg-card p-2 text-foreground">
                  <input
                    type="checkbox"
                    checked={ackUnpaid}
                    onChange={(e) => setAckUnpaid(e.target.checked)}
                    className="mt-0.5 accent-destructive"
                  />
                  <span>
                    I understand this student has an unpaid balance of{" "}
                    <strong>{formatInr(totalBalancePaise)}</strong> and want to
                    mark them as{" "}
                    <strong>
                      {modalMode === "graduated" ? "Graduated" : "Left"}
                    </strong>{" "}
                    anyway.
                  </span>
                </label>
              </div>
            )}

            {openPromotionCount > 0 && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-foreground">
                This student has {openPromotionCount} open promotion{" "}
                {openPromotionCount === 1 ? "record" : "records"} in Year End.
                You will be asked to confirm before changing status.
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="status-effective-date"
                  className="block text-xs font-medium text-foreground"
                >
                  {modalMode === "graduated"
                    ? "Graduation date"
                    : "Date of leaving"}
                </label>
                <input
                  id="status-effective-date"
                  type="date"
                  required
                  max={today}
                  value={effectiveDate}
                  onChange={(e) => setEffectiveDate(e.target.value)}
                  className="mt-1.5 h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <label
                  htmlFor="status-exit-reason"
                  className="block text-xs font-medium text-foreground"
                >
                  {modalMode === "left"
                    ? "Reason for leaving (required)"
                    : "Note / Remarks (optional)"}
                </label>
                <textarea
                  id="status-exit-reason"
                  rows={3}
                  required={modalMode === "left"}
                  minLength={modalMode === "left" ? 5 : undefined}
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={
                    modalMode === "left"
                      ? "e.g. Transferred to another school due to family relocation..."
                      : "e.g. Completed Class 12 board examination"
                  }
                  className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs font-medium text-destructive">{error}</p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  isPending || (totalBalancePaise > 0 && !ackUnpaid)
                }
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 ${
                  modalMode === "graduated"
                    ? "bg-primary text-primary-foreground"
                    : "bg-destructive text-destructive-foreground"
                }`}
              >
                {isPending
                  ? "Saving..."
                  : modalMode === "graduated"
                    ? "Confirm Graduated"
                    : "Confirm Left"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}