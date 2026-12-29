import Link from "next/link"

import { requireRole } from "@/lib/auth/session"
import { getStudentFeeData } from "@/lib/services/fees"

type StatusFilter = "all" | "unpaid" | "partly_paid" | "paid"
type SortOption = "unpaid_first" | "newest" | "default"

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
})

const STATUS_LABEL: Record<Exclude<StatusFilter, "all">, string> = {
  unpaid: "Unpaid",
  partly_paid: "Partly paid",
  paid: "Paid",
}

const STATUS_CLASS: Record<Exclude<StatusFilter, "all">, string> = {
  unpaid: "bg-destructive/10 text-destructive",
  partly_paid: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  paid: "bg-primary/10 text-primary",
}

function firstQueryValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

function parseStatus(value: string | undefined): StatusFilter {
  if (value === "unpaid" || value === "partly_paid" || value === "paid") {
    return value
  }
  return "all"
}

function parseSort(value: string | undefined): SortOption {
  if (value === "newest" || value === "default") return value
  return "unpaid_first"
}

function buildFeesHref(params: {
  status?: StatusFilter
  year?: string
  sort?: SortOption
  q?: string
}) {
  const search = new URLSearchParams()
  if (params.status && params.status !== "all") {
    search.set("status", params.status)
  }
  if (params.year && params.year !== "all") {
    search.set("year", params.year)
  }
  if (params.sort && params.sort !== "unpaid_first") {
    search.set("sort", params.sort)
  }
  if (params.q && params.q.trim().length > 0) {
    search.set("q", params.q.trim())
  }
  const qs = search.toString()
  return qs ? `/student/fees?${qs}` : "/student/fees"
}

export default async function StudentFeesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const user = await requireRole("student")
  const [data, params] = await Promise.all([
    getStudentFeeData(user.id),
    searchParams,
  ])

  let totalBilledPaise = 0
  let totalPaidPaise = 0
  const counts: Record<StatusFilter, number> = {
    all: data.dues.length,
    unpaid: 0,
    partly_paid: 0,
    paid: 0,
  }

  for (const due of data.dues) {
    totalBilledPaise += due.totalPaise
    totalPaidPaise += due.paidPaise
    counts[due.status] += 1
  }

  const pendingCount = counts.unpaid + counts.partly_paid
  const paidPct =
    totalBilledPaise > 0
      ? Math.min(100, Math.round((totalPaidPaise / totalBilledPaise) * 100))
      : data.dues.length > 0 && pendingCount === 0
        ? 100
        : 0

  const yearOptions = Array.from(
    new Set(data.dues.map((due) => due.yearLabel))
  ).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))

  const statusFilter = parseStatus(firstQueryValue(params.status))
  const requestedYear = firstQueryValue(params.year)
  const yearFilter =
    requestedYear && yearOptions.includes(requestedYear) ? requestedYear : "all"
  const sortBy = parseSort(firstQueryValue(params.sort))
  const receiptQuery = (firstQueryValue(params.q) ?? "").trim()

  const matchingDues = data.dues.filter((due) => {
    if (statusFilter !== "all" && due.status !== statusFilter) return false
    if (yearFilter !== "all" && due.yearLabel !== yearFilter) return false
    return true
  })

  const filteredDues =
    sortBy === "unpaid_first"
      ? [...matchingDues].sort((a, b) => {
          const aPending = a.balancePaise > 0 ? 0 : 1
          const bPending = b.balancePaise > 0 ? 0 : 1
          if (aPending !== bPending) return aPending - bPending
          const yearCmp = b.yearLabel.localeCompare(a.yearLabel, undefined, {
            numeric: true,
          })
          return yearCmp !== 0 ? yearCmp : b.semester - a.semester
        })
      : sortBy === "newest"
        ? [...matchingDues].sort((a, b) => {
            const yearCmp = b.yearLabel.localeCompare(a.yearLabel, undefined, {
              numeric: true,
            })
            return yearCmp !== 0 ? yearCmp : b.semester - a.semester
          })
        : matchingDues

  const normalizedQuery = receiptQuery.toLowerCase()
  const filteredReceipts = normalizedQuery
    ? data.receipts.filter(
        (receipt) =>
          receipt.receiptNumber.toLowerCase().includes(normalizedQuery) ||
          `semester ${receipt.semester}`.includes(normalizedQuery) ||
          `sem ${receipt.semester}`.includes(normalizedQuery)
      )
    : data.receipts

  const hasActiveDueFilters =
    statusFilter !== "all" || yearFilter !== "all" || sortBy !== "unpaid_first"

  const tabs: Array<{ key: StatusFilter; label: string }> = [
    { key: "all", label: "All" },
    { key: "unpaid", label: "Unpaid" },
    { key: "partly_paid", label: "Partly paid" },
    { key: "paid", label: "Paid" },
  ]

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">Fees and receipts</h1>
          <p className="text-sm text-muted-foreground">
            Semester balances and printable office payment receipts.
          </p>
        </div>
        {data.dues.length > 0 ? (
          <p
            className={`text-xs font-medium ${
              data.balancePaise > 0 ? "text-destructive" : "text-primary"
            }`}
          >
            {data.balancePaise > 0
              ? `${pendingCount} semester${pendingCount === 1 ? "" : "s"} due — pay at school office`
              : "All billed dues settled"}
          </p>
        ) : null}
      </header>

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-4">
        <div className="bg-card px-4 py-2.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Outstanding
          </p>
          <p
            className={`mt-0.5 text-lg font-semibold tabular-nums ${
              data.balancePaise > 0 ? "text-destructive" : "text-primary"
            }`}
          >
            {inr.format(data.balancePaise / 100)}
          </p>
        </div>

        <div className="bg-card px-4 py-2.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Paid
          </p>
          <p className="mt-0.5 flex items-baseline gap-1.5 text-lg font-semibold tabular-nums">
            <span>{inr.format(totalPaidPaise / 100)}</span>
            {totalBilledPaise > 0 ? (
              <span className="text-xs font-normal text-muted-foreground">
                {paidPct}%
              </span>
            ) : null}
          </p>
        </div>

        <div className="bg-card px-4 py-2.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Billed
          </p>
          <p className="mt-0.5 flex items-baseline gap-1.5 text-lg font-semibold tabular-nums">
            <span>{inr.format(totalBilledPaise / 100)}</span>
            <span className="text-xs font-normal text-muted-foreground">
              {data.dues.length} sem{data.dues.length === 1 ? "" : "s"}
            </span>
          </p>
        </div>

        <div className="bg-card px-4 py-2.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Receipts
          </p>
          <p className="mt-0.5 flex items-baseline gap-2 text-lg font-semibold tabular-nums">
            <span>{data.receipts.length}</span>
            {data.receipts.length > 0 ? (
              <a
                className="text-xs font-medium text-primary underline-offset-4 hover:underline xl:hidden"
                href="#receipts"
              >
                View
              </a>
            ) : null}
          </p>
        </div>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="overflow-hidden rounded-lg border bg-card">
          <div className="flex flex-col gap-2 border-b bg-muted/30 px-4 py-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1">
              <h2 className="mr-2 text-sm font-semibold">Semester dues</h2>
              {data.dues.length > 1 || hasActiveDueFilters ? (
                <nav
                  aria-label="Filter dues by status"
                  className="flex flex-wrap gap-1"
                >
                  {tabs.map((tab) => {
                    const active = statusFilter === tab.key
                    return (
                      <Link
                        aria-current={active ? "page" : undefined}
                        className={`rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                          active
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                        href={buildFeesHref({
                          status: tab.key,
                          year: yearFilter,
                          sort: sortBy,
                          q: receiptQuery,
                        })}
                        key={tab.key}
                        scroll={false}
                      >
                        {tab.label}{" "}
                        <span
                          className={
                            active ? "opacity-80" : "text-muted-foreground/70"
                          }
                        >
                          {counts[tab.key]}
                        </span>
                      </Link>
                    )
                  })}
                </nav>
              ) : null}
            </div>

            {data.dues.length > 1 || hasActiveDueFilters ? (
              <form
                action="/student/fees"
                className="flex flex-wrap items-center gap-1.5"
                method="get"
              >
                {statusFilter !== "all" ? (
                  <input name="status" type="hidden" value={statusFilter} />
                ) : null}
                {receiptQuery ? (
                  <input name="q" type="hidden" value={receiptQuery} />
                ) : null}

                {yearOptions.length > 1 ? (
                  <select
                    aria-label="Filter by academic year"
                    className="h-8 rounded-md border bg-background px-2 text-xs"
                    defaultValue={yearFilter}
                    key={`year-${yearFilter}`}
                    name="year"
                  >
                    <option value="all">All years</option>
                    {yearOptions.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                ) : null}

                <select
                  aria-label="Sort semester dues"
                  className="h-8 rounded-md border bg-background px-2 text-xs"
                  defaultValue={sortBy}
                  key={`sort-${sortBy}`}
                  name="sort"
                >
                  <option value="unpaid_first">Unpaid first</option>
                  <option value="newest">Newest first</option>
                  <option value="default">Default</option>
                </select>

                <button
                  className="inline-flex h-8 items-center rounded-md border bg-background px-2.5 text-xs font-medium hover:bg-muted"
                  type="submit"
                >
                  Apply
                </button>

                {hasActiveDueFilters ? (
                  <Link
                    className="px-1.5 text-xs text-muted-foreground hover:text-foreground hover:underline"
                    href={buildFeesHref({ q: receiptQuery })}
                    scroll={false}
                  >
                    Reset
                  </Link>
                ) : null}
              </form>
            ) : null}
          </div>

          {data.dues.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted-foreground">
              No semester dues have been billed to your account yet.
            </p>
          ) : filteredDues.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm">
              <p className="text-muted-foreground">
                No semester dues match these filters.
              </p>
              <Link
                className="text-xs font-medium text-primary hover:underline"
                href={buildFeesHref({ q: receiptQuery })}
                scroll={false}
              >
                Show all dues
              </Link>
            </div>
          ) : (
            <>
              <div className="hidden grid-cols-[minmax(0,1fr)_6rem_6rem_6.5rem] gap-3 border-b bg-muted/15 px-4 py-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground md:grid">
                <span>Semester</span>
                <span className="text-right">Total</span>
                <span className="text-right">Paid</span>
                <span className="text-right">Balance</span>
              </div>

              <ul className="divide-y">
                {filteredDues.map((due) => {
                  const dueBalance = Math.max(0, due.balancePaise)
                  return (
                    <li
                      className={
                        dueBalance > 0
                          ? "border-l-2 border-l-destructive"
                          : undefined
                      }
                      key={due.id}
                    >
                      <div className="grid grid-cols-1 gap-2 px-4 py-3 md:grid-cols-[minmax(0,1fr)_6rem_6rem_6.5rem] md:items-center md:gap-3">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-medium">
                              {due.className} · Sem {due.semester}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-medium leading-none ${STATUS_CLASS[due.status]}`}
                            >
                              {STATUS_LABEL[due.status]}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {due.yearLabel} · Sec {due.sectionName}
                          </p>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-xs tabular-nums md:contents">
                          <div className="md:text-right">
                            <span className="block text-[11px] text-muted-foreground md:hidden">
                              Total
                            </span>
                            <span className="text-sm font-medium">
                              {inr.format(due.totalPaise / 100)}
                            </span>
                          </div>
                          <div className="md:text-right">
                            <span className="block text-[11px] text-muted-foreground md:hidden">
                              Paid
                            </span>
                            <span className="text-sm text-muted-foreground">
                              {inr.format(due.paidPaise / 100)}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="block text-[11px] text-muted-foreground md:hidden">
                              Balance
                            </span>
                            <span
                              className={`text-sm font-semibold ${
                                dueBalance > 0
                                  ? "text-destructive"
                                  : "text-primary"
                              }`}
                            >
                              {inr.format(dueBalance / 100)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {due.items.length > 0 ? (
                        <details className="group border-t border-dashed bg-muted/15 text-xs">
                          <summary className="cursor-pointer select-none px-4 py-1.5 font-medium text-muted-foreground hover:text-foreground">
                            Fee breakdown ({due.items.length})
                          </summary>
                          <ul className="divide-y divide-border/60 border-t px-4">
                            {due.items.map((item, index) => (
                              <li
                                className="flex items-center justify-between gap-3 py-1.5"
                                key={`${due.id}-${item.description}-${index}`}
                              >
                                <span className="text-muted-foreground">
                                  {item.description}
                                </span>
                                <span className="shrink-0 font-medium tabular-nums">
                                  {inr.format(item.amountPaise / 100)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </details>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </div>

        <aside
          className="overflow-hidden rounded-lg border bg-card"
          id="receipts"
        >
          <div className="flex items-center justify-between gap-2 border-b bg-muted/30 px-4 py-2.5">
            <h2 className="text-sm font-semibold">Receipts</h2>
            <span className="text-xs tabular-nums text-muted-foreground">
              {data.receipts.length}
            </span>
          </div>

          {data.receipts.length > 3 || receiptQuery.length > 0 ? (
            <form
              action="/student/fees#receipts"
              className="flex items-center gap-1.5 border-b px-3 py-2"
              method="get"
            >
              {statusFilter !== "all" ? (
                <input name="status" type="hidden" value={statusFilter} />
              ) : null}
              {yearFilter !== "all" ? (
                <input name="year" type="hidden" value={yearFilter} />
              ) : null}
              {sortBy !== "unpaid_first" ? (
                <input name="sort" type="hidden" value={sortBy} />
              ) : null}
              <input
                aria-label="Search receipts"
                className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2.5 text-xs"
                defaultValue={receiptQuery}
                key={`q-${receiptQuery}`}
                name="q"
                placeholder="Receipt # or sem..."
                type="search"
              />
              <button
                className="inline-flex h-8 shrink-0 items-center rounded-md border bg-background px-2.5 text-xs font-medium hover:bg-muted"
                type="submit"
              >
                Find
              </button>
              {receiptQuery.length > 0 ? (
                <Link
                  className="shrink-0 px-1 text-xs text-muted-foreground hover:text-foreground hover:underline"
                  href={`${buildFeesHref({
                    status: statusFilter,
                    year: yearFilter,
                    sort: sortBy,
                  })}#receipts`}
                >
                  Clear
                </Link>
              ) : null}
            </form>
          ) : null}

          {data.receipts.length === 0 ? (
            <p className="px-4 py-5 text-xs text-muted-foreground">
              No payment receipts issued yet.
            </p>
          ) : filteredReceipts.length === 0 ? (
            <p className="px-4 py-5 text-xs text-muted-foreground">
              No receipts match &ldquo;{receiptQuery}&rdquo;.
            </p>
          ) : (
            <ul className="divide-y">
              {filteredReceipts.map((receipt) => (
                <li
                  className="flex items-center justify-between gap-3 px-4 py-2.5"
                  key={receipt.id}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {receipt.receiptNumber}
                    </p>
                    <p className="text-xs tabular-nums text-muted-foreground">
                      Sem {receipt.semester} ·{" "}
                      {inr.format(receipt.amountPaise / 100)}
                    </p>
                  </div>
                  <Link
                    className="shrink-0 text-xs font-medium text-primary underline-offset-4 hover:underline"
                    href={`/student/fees/receipts/${receipt.id}`}
                  >
                    Print
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </section>
  )
}