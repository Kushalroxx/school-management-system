"use client"

import { useMemo, useState } from "react"

import { CreateDuesForm } from "@/components/admin/fees/create-dues-form"
import { RecordPaymentForm } from "@/components/admin/fees/record-payment-form"
import { Button } from "@/components/ui/button"

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
})

export type FeeStudentOption = {
  applicationId: number
  studentName: string
  studentNumber: string
  className: string
  sectionName: string
  semesterCount: number | null
}

export type FeeDueRow = {
  id: number
  studentName: string
  studentNumber: string
  className: string
  sectionName: string
  semester: number
  totalPaise: number
  paidPaise: number
  status: "unpaid" | "partly_paid" | "paid"
  items: Array<{
    description: string
    amountPaise: number
  }>
  payments: Array<{
    id: number
    amountPaise: number
    receiptId?: number | null
    receiptNumber?: string | null
  }>
}

type StatusFilter = "all" | "unpaid" | "partly_paid" | "paid"
type SortOption = "balance_desc" | "name_asc" | "semester_asc" | "default"
type TopPanel = "create" | "pay" | null

const STATUS_LABEL: Record<FeeDueRow["status"], string> = {
  unpaid: "Unpaid",
  partly_paid: "Partly paid",
  paid: "Paid",
}

const STATUS_CLASS: Record<FeeDueRow["status"], string> = {
  unpaid: "bg-destructive/10 text-destructive",
  partly_paid: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  paid: "bg-primary/10 text-primary",
}

export function FeesWorkspace({
  hasActiveYear,
  students,
  dues,
}: {
  hasActiveYear: boolean
  students: FeeStudentOption[]
  dues: FeeDueRow[]
}) {
  const [topPanel, setTopPanel] = useState<TopPanel>(() =>
    dues.length === 0 && hasActiveYear && students.length > 0 ? "create" : null
  )
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [classFilter, setClassFilter] = useState("all")
  const [semesterFilter, setSemesterFilter] = useState("all")
  const [search, setSearch] = useState("")
  const [sortBy, setSortBy] = useState<SortOption>("balance_desc")
  const [inlinePaymentDueId, setInlinePaymentDueId] = useState<number | null>(
    null
  )

  const summary = useMemo(() => {
    let totalBilledPaise = 0
    let totalPaidPaise = 0
    let totalBalancePaise = 0
    const counts: Record<StatusFilter, number> = {
      all: dues.length,
      unpaid: 0,
      partly_paid: 0,
      paid: 0,
    }

    for (const due of dues) {
      const balance = Math.max(0, due.totalPaise - due.paidPaise)
      totalBilledPaise += due.totalPaise
      totalPaidPaise += due.paidPaise
      totalBalancePaise += balance
      counts[due.status] += 1
    }

    const collectionPct =
      totalBilledPaise > 0
        ? Math.round((totalPaidPaise / totalBilledPaise) * 100)
        : 0

    return {
      totalBilledPaise,
      totalPaidPaise,
      totalBalancePaise,
      collectionPct,
      counts,
      outstandingCount: counts.unpaid + counts.partly_paid,
    }
  }, [dues])

  const classOptions = useMemo(
    () =>
      Array.from(new Set(dues.map((due) => due.className))).sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true })
      ),
    [dues]
  )

  const semesterOptions = useMemo(
    () =>
      Array.from(new Set(dues.map((due) => due.semester))).sort(
        (a, b) => a - b
      ),
    [dues]
  )

  const paymentOptions = useMemo(
    () =>
      dues.map((due) => ({
        id: due.id,
        studentName: due.studentName,
        studentNumber: due.studentNumber,
        className: due.className,
        sectionName: due.sectionName,
        semester: due.semester,
        balancePaise: Math.max(0, due.totalPaise - due.paidPaise),
      })),
    [dues]
  )

  const filteredDues = useMemo(() => {
    const query = search.trim().toLowerCase()
    const matches = dues.filter((due) => {
      if (statusFilter !== "all" && due.status !== statusFilter) return false
      if (classFilter !== "all" && due.className !== classFilter) return false
      if (
        semesterFilter !== "all" &&
        String(due.semester) !== semesterFilter
      ) {
        return false
      }
      if (!query) return true
      const receiptMatch = due.payments.some((payment) =>
        (payment.receiptNumber ?? "").toLowerCase().includes(query)
      )
      return (
        due.studentName.toLowerCase().includes(query) ||
        due.studentNumber.toLowerCase().includes(query) ||
        due.className.toLowerCase().includes(query) ||
        due.sectionName.toLowerCase().includes(query) ||
        receiptMatch
      )
    })

    if (sortBy === "balance_desc") {
      return [...matches].sort((a, b) => {
        const diff =
          Math.max(0, b.totalPaise - b.paidPaise) -
          Math.max(0, a.totalPaise - a.paidPaise)
        return diff !== 0
          ? diff
          : a.studentName.localeCompare(b.studentName)
      })
    }
    if (sortBy === "name_asc") {
      return [...matches].sort(
        (a, b) =>
          a.studentName.localeCompare(b.studentName) || a.semester - b.semester
      )
    }
    if (sortBy === "semester_asc") {
      return [...matches].sort(
        (a, b) =>
          a.semester - b.semester || a.studentName.localeCompare(b.studentName)
      )
    }
    return matches
  }, [dues, statusFilter, classFilter, semesterFilter, search, sortBy])

  const hasActiveFilters =
    statusFilter !== "all" ||
    classFilter !== "all" ||
    semesterFilter !== "all" ||
    search.trim().length > 0

  const tabs: Array<{ key: StatusFilter; label: string }> = [
    { key: "all", label: "All" },
    { key: "unpaid", label: "Unpaid" },
    { key: "partly_paid", label: "Partly paid" },
    { key: "paid", label: "Paid" },
  ]

  function togglePanel(panel: Exclude<TopPanel, null>) {
    setTopPanel((current) => (current === panel ? null : panel))
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Total billed
          </p>
          <p className="mt-1 text-xl font-semibold">
            {inr.format(summary.totalBilledPaise / 100)}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {summary.counts.all} due record{summary.counts.all === 1 ? "" : "s"}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Collected</p>
          <p className="mt-1 text-xl font-semibold text-primary">
            {inr.format(summary.totalPaidPaise / 100)}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {summary.collectionPct}% of billed total
          </p>
        </div>

        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Outstanding
          </p>
          <p
            className={`mt-1 text-xl font-semibold ${
              summary.totalBalancePaise > 0 ? "text-destructive" : "text-primary"
            }`}
          >
            {inr.format(summary.totalBalancePaise / 100)}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {summary.outstandingCount} due
            {summary.outstandingCount === 1 ? "" : "s"} with balance
          </p>
        </div>

        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Paid in full
          </p>
          <p className="mt-1 text-xl font-semibold">
            {summary.counts.paid}
            <span className="text-sm font-normal text-muted-foreground">
              {" "}
              / {summary.counts.all}
            </span>
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {summary.counts.unpaid} unpaid · {summary.counts.partly_paid} partial
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          disabled={!hasActiveYear}
          onClick={() => togglePanel("create")}
          type="button"
          variant={topPanel === "create" ? "default" : "outline"}
        >
          {topPanel === "create" ? "Close dues form" : "+ Create semester dues"}
        </Button>
        <Button
          disabled={summary.outstandingCount === 0}
          onClick={() => togglePanel("pay")}
          type="button"
          variant={topPanel === "pay" ? "default" : "outline"}
        >
          {summary.outstandingCount === 0
            ? "All dues paid"
            : topPanel === "pay"
              ? "Close payment form"
              : "Record payment"}
        </Button>
        {!hasActiveYear ? (
          <p className="text-xs text-amber-700 dark:text-amber-400">
            Activate an academic year before creating semester dues.
          </p>
        ) : null}
      </div>

      {topPanel === "create" ? (
        <div className="max-w-2xl rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Create semester dues</h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">
            Generate dues from configured class, stream, and subject fees, or
            set one flat amount per selected student.
          </p>
          {hasActiveYear ? (
            <CreateDuesForm students={students} />
          ) : (
            <p className="text-sm text-muted-foreground">
              Activate an academic year first.
            </p>
          )}
        </div>
      ) : null}

      {topPanel === "pay" ? (
        <div className="max-w-2xl rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Record office payment</h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">
            Choose a student&apos;s semester due or click{" "}
            <strong className="text-foreground">Record payment</strong> directly
            on any row below.
          </p>
          <RecordPaymentForm dues={paymentOptions} />
        </div>
      ) : null}

      {dues.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center">
          <p className="text-sm font-medium">No semester dues created yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {!hasActiveYear
              ? "Activate an academic year before creating semester dues."
              : students.length === 0
                ? "Place students into sections first before generating dues."
                : "Use Create semester dues above to generate fees from your configured class, stream, and subject rules."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const active = statusFilter === tab.key
              return (
                <button
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-card text-foreground hover:bg-muted"
                  }`}
                  key={tab.key}
                  onClick={() => setStatusFilter(tab.key)}
                  type="button"
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-xs ${
                      active
                        ? "bg-background/20"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {summary.counts[tab.key]}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex flex-col gap-2 rounded-xl border bg-card p-3 sm:flex-row sm:flex-wrap sm:items-center">
            <input
              aria-label="Search student, ID, class, or receipt number"
              className="h-9 w-full rounded-lg border bg-background px-3 text-sm sm:max-w-xs"
              onChange={(event) => setSearch(event.currentTarget.value)}
              placeholder="Search name, ID, class, or receipt..."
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

            {semesterOptions.length > 1 ? (
              <select
                aria-label="Filter by semester"
                className="h-9 rounded-lg border bg-background px-3 text-sm"
                onChange={(event) =>
                  setSemesterFilter(event.currentTarget.value)
                }
                value={semesterFilter}
              >
                <option value="all">All semesters</option>
                {semesterOptions.map((sem) => (
                  <option key={sem} value={sem}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            ) : null}

            <select
              aria-label="Sort dues"
              className="h-9 rounded-lg border bg-background px-3 text-sm sm:ml-auto"
              onChange={(event) => {
                const value = event.currentTarget.value
                if (
                  value === "balance_desc" ||
                  value === "name_asc" ||
                  value === "semester_asc" ||
                  value === "default"
                ) {
                  setSortBy(value)
                }
              }}
              value={sortBy}
            >
              <option value="balance_desc">Sort: Highest balance</option>
              <option value="name_asc">Sort: Name (A–Z)</option>
              <option value="semester_asc">Sort: Semester</option>
              <option value="default">Sort: Default order</option>
            </select>

            {hasActiveFilters ? (
              <Button
                onClick={() => {
                  setStatusFilter("all")
                  setClassFilter("all")
                  setSemesterFilter("all")
                  setSearch("")
                }}
                size="sm"
                type="button"
                variant="outline"
              >
                Reset
              </Button>
            ) : null}
          </div>

          {filteredDues.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center text-sm text-muted-foreground">
              No fee records match your current search or filters.
            </div>
          ) : (
            <div className="divide-y rounded-xl border bg-card">
              {filteredDues.map((due) => {
                const balancePaise = Math.max(0, due.totalPaise - due.paidPaise)
                const isInlinePayOpen = inlinePaymentDueId === due.id

                return (
                  <article className="space-y-3 p-4 sm:p-5" key={due.id}>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-semibold">{due.studentName}</h2>
                          <span className="text-xs text-muted-foreground">
                            {due.studentNumber}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${STATUS_CLASS[due.status]}`}
                          >
                            {STATUS_LABEL[due.status]}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {due.className} · Section {due.sectionName} · Semester{" "}
                          {due.semester}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 sm:justify-end">
                        <div className="flex items-center gap-4 text-xs sm:text-right">
                          <div>
                            <p className="text-muted-foreground">Billed</p>
                            <p className="text-sm font-medium">
                              {inr.format(due.totalPaise / 100)}
                            </p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Paid</p>
                            <p className="text-sm font-medium">
                              {inr.format(due.paidPaise / 100)}
                            </p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Balance</p>
                            <p
                              className={`text-sm font-semibold ${
                                balancePaise > 0
                                  ? "text-destructive"
                                  : "text-primary"
                              }`}
                            >
                              {inr.format(balancePaise / 100)}
                            </p>
                          </div>
                        </div>

                        {balancePaise > 0 ? (
                          <Button
                            onClick={() =>
                              setInlinePaymentDueId((current) =>
                                current === due.id ? null : due.id
                              )
                            }
                            size="sm"
                            type="button"
                            variant={isInlinePayOpen ? "outline" : "default"}
                          >
                            {isInlinePayOpen ? "Cancel" : "Record payment"}
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    {isInlinePayOpen ? (
                      <div className="max-w-lg rounded-lg border bg-muted/20 p-4">
                        <p className="mb-3 text-xs font-medium text-muted-foreground">
                          Record payment for {due.studentName} · Semester{" "}
                          {due.semester}
                        </p>
                        <RecordPaymentForm
                          dues={paymentOptions}
                          initialDueId={due.id}
                          key={`inline-pay-${due.id}-${balancePaise}`}
                          lockDue
                        />
                      </div>
                    ) : null}

                    {due.payments.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-muted-foreground">
                          Receipts:
                        </span>
                        {due.payments.map((payment) => (
                          <span
                            className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-2.5 py-1 text-xs"
                            key={payment.id}
                          >
                            <span className="font-medium">
                              {payment.receiptNumber ?? "Pending"}
                            </span>
                            <span className="text-muted-foreground">
                              · {inr.format(payment.amountPaise / 100)}
                            </span>
                            {payment.receiptId ? (
                              <a
                                className="font-medium text-primary underline-offset-4 hover:underline"
                                href={`/admin/fees/receipts/${payment.receiptId}`}
                              >
                                Print
                              </a>
                            ) : null}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    <details className="text-xs">
                      <summary className="cursor-pointer font-medium text-muted-foreground hover:text-foreground">
                        Fee breakdown ({due.items.length} item
                        {due.items.length === 1 ? "" : "s"})
                      </summary>
                      {due.items.length === 0 ? (
                        <p className="mt-2 text-muted-foreground">
                          No fee items configured.
                        </p>
                      ) : (
                        <ul className="mt-2 max-w-md divide-y rounded-lg border bg-background px-3">
                          {due.items.map((item, index) => (
                            <li
                              className="flex justify-between gap-3 py-2"
                              key={`${due.id}-${item.description}-${index}`}
                            >
                              <span>{item.description}</span>
                              <strong>
                                {inr.format(item.amountPaise / 100)}
                              </strong>
                            </li>
                          ))}
                        </ul>
                      )}
                    </details>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}