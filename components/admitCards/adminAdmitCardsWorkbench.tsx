"use client"

import { useMemo, useState, useTransition } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Printer,
  Search,
  X,
} from "lucide-react"
import {
  decideAdmitCardExceptionAction,
  revokeAdmitCardExceptionAction,
} from "@/app/actions/admitCards"
import type {
  AdminAdmitCardStudentRow,
  AdminExamOption,
  AdminSectionOption,
} from "@/lib/admitCards/queries"

type StatusFilter = "all" | "eligible" | "blocked" | "pending"

type Props = {
  exams: AdminExamOption[]
  sections: AdminSectionOption[]
  selectedExamId: number | null
  selectedSectionId: number | null
  rows: AdminAdmitCardStudentRow[]
  inactiveStudentCount: number
}

function formatInrClient(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(paise / 100)
}

export function AdminAdmitCardsWorkbench({
  exams,
  sections,
  selectedExamId,
  selectedSectionId,
  rows,
  inactiveStudentCount,
}: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const [filter, setFilter] = useState<StatusFilter>("all")
  const [query, setQuery] = useState("")
  const [error, setError] = useState<string | null>(null)

  const [modal, setModal] = useState<{
    row: AdminAdmitCardStudentRow
    decision: "approved" | "rejected"
  } | null>(null)
  const [reason, setReason] = useState("")
  const [decisionNote, setDecisionNote] = useState("")

  function updateParams(patch: Record<string, string>) {
    const next = new URLSearchParams(searchParams.toString())
    for (const [key, val] of Object.entries(patch)) {
      next.set(key, val)
    }
    router.push(`${pathname}?${next.toString()}`)
  }

  const stats = useMemo(() => {
    const printable = rows.filter((r) => r.canPrint).length
    const cleared = rows.filter((r) => r.eligibility.isFeeCleared).length
    const approvedExc = rows.filter(
      (r) =>
        !r.eligibility.isFeeCleared && r.eligibility.isExceptionApproved
    ).length
    const pendingExc = rows.filter(
      (r) => r.eligibility.exception?.status === "pending"
    ).length
    const blocked = rows.filter((r) => !r.eligibility.isEligible).length
    return { printable, cleared, approvedExc, pendingExc, blocked }
  }, [rows])

  const visibleRows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter((row) => {
      if (filter === "eligible" && !row.eligibility.isEligible) return false
      if (filter === "blocked" && row.eligibility.isEligible) return false
      if (
        filter === "pending" &&
        row.eligibility.exception?.status !== "pending"
      ) {
        return false
      }
      if (!q) return true
      return (
        row.studentName.toLowerCase().includes(q) ||
        row.rollNumber.toLowerCase().includes(q) ||
        row.studentNumber.toLowerCase().includes(q)
      )
    })
  }, [rows, filter, query])

  function openDecisionModal(
    row: AdminAdmitCardStudentRow,
    decision: "approved" | "rejected"
  ) {
    setError(null)
    setReason(row.eligibility.exception?.reason ?? "")
    setDecisionNote(row.eligibility.exception?.decisionNote ?? "")
    setModal({ row, decision })
  }

  function submitDecision(e: React.FormEvent) {
    e.preventDefault()
    if (!modal || selectedExamId === null) return
    setError(null)

    startTransition(async () => {
      const res = await decideAdmitCardExceptionAction({
        examId: selectedExamId,
        applicationId: modal.row.applicationId,
        decision: modal.decision,
        reason,
        decisionNote,
      })
      if (!res.ok) {
        setError(res.error)
        return
      }
      setModal(null)
      router.refresh()
    })
  }

  function handleRevoke(applicationId: number) {
    if (selectedExamId === null) return
    if (!window.confirm("Remove this exception record?")) return
    setError(null)

    startTransition(async () => {
      const res = await revokeAdmitCardExceptionAction({
        examId: selectedExamId,
        applicationId,
      })
      if (!res.ok) {
        setError(res.error)
        return
      }
      router.refresh()
    })
  }

  if (exams.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-muted/20 p-10 text-center">
        <p className="text-sm font-medium text-foreground">
          No exams scheduled in the active academic year
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Create semester exams and schedule papers before managing admit cards.
        </p>
      </div>
    )
  }

  const printHref =
    selectedExamId !== null && selectedSectionId !== null
      ? `/admin/admit-cards/print?examId=${selectedExamId}&sectionId=${selectedSectionId}`
      : "#"

  return (
    <div className="space-y-5">
      {/* Selector & Batch Print */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div>
            <label
              htmlFor="admit-exam-select"
              className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase"
            >
              Exam
            </label>
            <select
              id="admit-exam-select"
              value={selectedExamId ?? ""}
              onChange={(e) =>
                updateParams({ examId: e.target.value, sectionId: "" })
              }
              className="mt-1.5 h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring sm:w-64"
            >
              {exams.map((exam) => (
                <option key={exam.examId} value={exam.examId}>
                  {exam.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="admit-section-select"
              className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase"
            >
              Section
            </label>
            <select
              id="admit-section-select"
              value={selectedSectionId ?? ""}
              onChange={(e) => updateParams({ sectionId: e.target.value })}
              disabled={sections.length === 0}
              className="mt-1.5 h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring sm:w-44"
            >
              {sections.length === 0 ? (
                <option value="">No sections</option>
              ) : (
                sections.map((sec) => (
                  <option key={sec.sectionId} value={sec.sectionId}>
                    Section {sec.name}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        <Link
          href={stats.printable > 0 ? printHref : "#"}
          aria-disabled={stats.printable === 0}
          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-xs transition-opacity ${
            stats.printable === 0
              ? "pointer-events-none opacity-40"
              : "hover:opacity-90"
          }`}
        >
          <Printer className="size-3.5" />
          Print Section ({stats.printable})
        </Link>
      </div>

      {inactiveStudentCount > 0 ? (
        <p className="text-xs text-muted-foreground">
          {inactiveStudentCount} inactive (left or graduated){" "}
          {inactiveStudentCount === 1 ? "student is" : "students are"} excluded
          from admit-card actions.
        </p>
      ) : null}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Ready to print
          </p>
          <p className="mt-1 text-2xl font-bold text-primary">
            {stats.printable}
          </p>
          <p className="text-xs text-muted-foreground">
            Of {rows.length} active students
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Fees cleared
          </p>
          <p className="mt-1 text-2xl font-bold text-foreground">
            {stats.cleared}
          </p>
          <p className="text-xs text-muted-foreground">Zero balance</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Approved exceptions
          </p>
          <p className="mt-1 text-2xl font-bold text-foreground">
            {stats.approvedExc}
          </p>
          <p className="text-xs text-muted-foreground">
            {stats.pendingExc} pending requests
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Blocked</p>
          <p className="mt-1 text-2xl font-bold text-destructive">
            {stats.blocked}
          </p>
          <p className="text-xs text-muted-foreground">Unpaid or missing due</p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-xs font-medium text-destructive">
          {error}
        </div>
      )}

      {/* Search + Filter */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:w-64">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, roll, or ID..."
            className="w-full rounded-lg border border-input bg-background py-1.5 pr-3 pl-9 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div className="flex overflow-x-auto rounded-lg border border-border bg-muted/40 p-1">
          {(
            [
              { key: "all", label: `All (${rows.length})` },
              { key: "eligible", label: "Eligible" },
              { key: "blocked", label: `Blocked (${stats.blocked})` },
              { key: "pending", label: `Pending (${stats.pendingExc})` },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ${
                filter === item.key
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Student</th>
              <th className="px-4 py-3 text-right font-medium">Papers</th>
              <th className="px-4 py-3 text-right font-medium">Balance</th>
              <th className="px-4 py-3 font-medium">Eligibility</th>
              <th className="px-4 py-3 font-medium">Exception</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visibleRows.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-xs text-muted-foreground"
                >
                  {rows.length === 0
                    ? "No active students enrolled in this section."
                    : "No students match your search or filter."}
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => {
                const { eligibility } = row
                const exc = eligibility.exception

                return (
                  <tr key={row.applicationId} className="hover:bg-muted/20">
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">
                        {row.studentName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Roll {row.rollNumber} • {row.studentNumber}
                        {row.streamName ? ` • ${row.streamName}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-medium text-foreground">
                      {row.paperCount === 0 ? (
                        <span className="text-amber-600 dark:text-amber-400">
                          0 scheduled
                        </span>
                      ) : (
                        row.paperCount
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-xs font-semibold">
                      {eligibility.dueExists ? (
                        <span
                          className={
                            eligibility.isFeeCleared
                              ? "text-primary"
                              : "text-destructive"
                          }
                        >
                          {formatInrClient(eligibility.balancePaise ?? 0)}
                        </span>
                      ) : (
                        <span className="font-normal text-muted-foreground">
                          Not generated
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {eligibility.isEligible ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                          <CheckCircle2 className="size-3" />
                          {eligibility.isFeeCleared ? "Cleared" : "Approved"}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2.5 py-0.5 text-[11px] font-medium text-destructive">
                          <AlertCircle className="size-3" />
                          Blocked
                        </span>
                      )}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-xs">
                      {exc ? (
                        <div>
                          <span
                            className={`inline-flex items-center gap-1 font-medium capitalize ${
                              exc.status === "pending"
                                ? "text-amber-600 dark:text-amber-400"
                                : exc.status === "approved"
                                  ? "text-primary"
                                  : "text-destructive"
                            }`}
                          >
                            {exc.status === "pending" && (
                              <Clock className="size-3" />
                            )}
                            {exc.status}
                          </span>
                          <p className="mt-0.5 truncate text-muted-foreground" title={exc.reason}>
                            {exc.reason}
                          </p>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {!eligibility.isFeeCleared &&
                          exc?.status !== "approved" && (
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => openDecisionModal(row, "approved")}
                              className="rounded-md bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/20 disabled:opacity-50"
                            >
                              {exc?.status === "pending"
                                ? "Approve"
                                : "Grant exception"}
                            </button>
                          )}
                        {exc?.status === "pending" && (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => openDecisionModal(row, "rejected")}
                            className="rounded-md bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive hover:bg-destructive/20 disabled:opacity-50"
                          >
                            Reject
                          </button>
                        )}
                        {exc && exc.status !== "pending" && (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleRevoke(row.applicationId)}
                            className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Exception Decision Modal */}
      {modal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <form
            onSubmit={submitDecision}
            className="w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-lg"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold">
                  {modal.decision === "approved"
                    ? "Approve Admit Card Exception"
                    : "Reject Exception Request"}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {modal.row.studentName} • Roll {modal.row.rollNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Close modal"
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            {!modal.row.eligibility.exception && modal.decision === "approved" && (
              <div>
                <label className="block text-xs font-medium text-foreground">
                  Reason (optional)
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Fee installment approved by principal"
                  className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            )}

            {modal.row.eligibility.exception && (
              <div className="rounded-lg bg-muted/50 p-3 text-xs">
                <p className="font-medium text-foreground">Student reason</p>
                <p className="mt-0.5 text-muted-foreground">
                  {modal.row.eligibility.exception.reason}
                </p>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-foreground">
                Office note (visible to student)
              </label>
              <textarea
                rows={3}
                maxLength={500}
                value={decisionNote}
                onChange={(e) => setDecisionNote(e.target.value)}
                placeholder="Add a brief note..."
                className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-destructive">{error}</p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                className={`rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 ${
                  modal.decision === "approved"
                    ? "bg-primary text-primary-foreground hover:opacity-90"
                    : "bg-destructive text-destructive-foreground hover:opacity-90"
                }`}
              >
                {isPending
                  ? "Saving..."
                  : modal.decision === "approved"
                    ? "Approve exception"
                    : "Reject request"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}