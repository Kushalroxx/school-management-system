"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from "lucide-react"
import {
  formatInr,
  formatStatusDate,
  getStatusLabel,
  type StudentStatus,
} from "@/lib/studentLifecycle/format"
import type {
  StudentDirectoryFilterOptions,
  StudentDirectoryFilters,
  StudentDirectoryRow,
} from "@/lib/studentLifecycle/queries"

type Props = {
  filters: StudentDirectoryFilters
  options: StudentDirectoryFilterOptions
  rows: StudentDirectoryRow[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

function statusBadgeClass(status: StudentStatus) {
  switch (status) {
    case "graduated":
      return "bg-primary/10 text-primary"
    case "left":
      return "bg-muted text-muted-foreground"
    default:
      return "border border-border bg-background text-foreground"
  }
}

export function AdminStudentsDirectory({
  filters,
  options,
  rows,
  total,
  page,
  pageSize,
  totalPages,
}: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [searchInput, setSearchInput] = useState(filters.q)

  function updateParams(patch: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString())
    for (const [key, val] of Object.entries(patch)) {
      if (val === null || val === "" || val === "all") {
        next.delete(key)
      } else {
        next.set(key, val)
      }
    }
    if (!("page" in patch)) {
      next.delete("page")
    }
    const qs = next.toString()
    router.push(qs ? `${pathname}?${qs}` : pathname)
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    updateParams({ q: searchInput.trim() || null })
  }

  function clearAllFilters() {
    setSearchInput("")
    router.push(pathname)
  }

  const hasFilters =
    Boolean(filters.q) ||
    filters.status !== "all" ||
    filters.yearId !== null ||
    filters.classId !== null ||
    Boolean(filters.section) ||
    Boolean(filters.stream) ||
    Boolean(filters.subject) ||
    filters.dues !== "all"

  const startIdx = total === 0 ? 0 : (page - 1) * pageSize + 1
  const endIdx = Math.min(total, page * pageSize)

  const selectClass =
    "h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"

  return (
    <div className="space-y-4">
      {/* Search + Multi-Year History Filters */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, Student ID, email, receipt no., section, stream, subject, or exit reason..."
              className="h-9 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="h-9 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90"
            >
              Search
            </button>
            {hasFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted"
              >
                <X className="size-3.5" />
                Reset
              </button>
            )}
          </div>
        </form>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-7">
          <select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => updateParams({ status: e.target.value })}
            className={selectClass}
          >
            <option value="all">Status: All</option>
            <option value="active">Active</option>
            <option value="graduated">Graduated</option>
            <option value="left">Left</option>
          </select>

          <select
            aria-label="Filter by academic year"
            value={filters.yearId ?? ""}
            onChange={(e) => updateParams({ yearId: e.target.value || null })}
            className={selectClass}
          >
            <option value="">Year: All</option>
            {options.years.map((y) => (
              <option key={y.id} value={y.id}>
                {y.label}
                {y.isActive ? " (Active)" : ""}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by class"
            value={filters.classId ?? ""}
            onChange={(e) => updateParams({ classId: e.target.value || null })}
            className={selectClass}
          >
            <option value="">Class: All</option>
            {options.classes.map((c) => (
              <option key={c.id} value={c.id}>
                Class {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by section"
            value={filters.section}
            onChange={(e) => updateParams({ section: e.target.value || null })}
            className={selectClass}
          >
            <option value="">Section: All</option>
            {options.sections.map((sec) => (
              <option key={sec} value={sec}>
                Section {sec}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by stream"
            value={filters.stream}
            onChange={(e) => updateParams({ stream: e.target.value || null })}
            className={selectClass}
          >
            <option value="">Stream: All</option>
            <option value="__none__">General (No stream)</option>
            {options.streams.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by subject"
            value={filters.subject}
            onChange={(e) => updateParams({ subject: e.target.value || null })}
            className={selectClass}
          >
            <option value="">Subject: All</option>
            {options.subjects.map((sub) => (
              <option key={sub.code} value={sub.code}>
                {sub.code} — {sub.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by fee balance"
            value={filters.dues}
            onChange={(e) => updateParams({ dues: e.target.value })}
            className={selectClass}
          >
            <option value="all">Balance: All</option>
            <option value="unpaid">Unpaid balance</option>
            <option value="cleared">Cleared / ₹0</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-xs text-muted-foreground">
          <span>
            Showing{" "}
            <strong className="font-semibold text-foreground">
              {startIdx}–{endIdx}
            </strong>{" "}
            of{" "}
            <strong className="font-semibold text-foreground">{total}</strong>{" "}
            {total === 1 ? "student" : "students"}
          </span>

          <label className="inline-flex items-center gap-1.5">
            <span>Sort:</span>
            <select
              value={filters.sort}
              onChange={(e) =>
                updateParams({
                  sort: e.target.value === "name" ? null : e.target.value,
                })
              }
              className="rounded-md border border-input bg-background px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="name">Name (A–Z)</option>
              <option value="student_number">Student ID</option>
              <option value="balance_desc">Highest unpaid balance</option>
              <option value="status_date">Latest exit / graduation</option>
            </select>
          </label>
        </div>
      </div>

      {/* Results Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Student</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">
                Yearly History (Section / Stream / Subjects)
              </th>
              <th className="px-4 py-3 text-right font-medium">Balance</th>
              <th className="px-4 py-3 text-right font-medium">Receipts</th>
              <th className="px-4 py-3 text-right font-medium">Record</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-xs text-muted-foreground"
                >
                  No students match your search or filters.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.userId} className="align-top hover:bg-muted/20">
                  <td className="px-4 py-3">
                    <div className="flex items-start gap-2.5">
                      <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-muted text-xs font-semibold text-muted-foreground">
                        {row.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={row.photoUrl}
                            alt=""
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          row.name.slice(0, 1).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground">
                          {row.name}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {row.studentNumber}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {row.email}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${statusBadgeClass(row.status)}`}
                    >
                      {getStatusLabel(row.status)}
                    </span>
                    {row.status !== "active" && row.statusChangedAt && (
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {formatStatusDate(row.statusChangedAt)}
                      </p>
                    )}
                    {row.status !== "active" && row.exitReason && (
                      <p
                        className="mt-0.5 max-w-40 truncate text-[11px] text-muted-foreground"
                        title={row.exitReason}
                      >
                        {row.exitReason}
                      </p>
                    )}
                  </td>

                  <td className="px-4 py-3">
                    {row.history.length === 0 ? (
                      <span className="text-xs text-muted-foreground">
                        No enrollment history yet
                      </span>
                    ) : (
                      <div className="space-y-1.5">
                        {row.history.slice(0, 3).map((enr) => (
                          <div
                            key={enr.applicationId}
                            className="text-xs leading-snug"
                          >
                            <span className="font-semibold text-foreground">
                              {enr.academicYearLabel}:
                            </span>{" "}
                            <span className="text-foreground">
                              Class {enr.className}, Sec {enr.sectionName}
                              {enr.streamName ? ` • ${enr.streamName}` : ""}
                              {` • Roll ${enr.rollNumber}`}
                            </span>
                            {enr.subjects.length > 0 && (
                              <p className="text-[11px] text-muted-foreground">
                                {enr.subjects.map((s) => s.code).join(", ")}
                              </p>
                            )}
                          </div>
                        ))}
                        {row.history.length > 3 && (
                          <p className="text-[11px] text-muted-foreground">
                            +{row.history.length - 3} earlier{" "}
                            {row.history.length - 3 === 1 ? "year" : "years"}
                          </p>
                        )}
                      </div>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-right text-xs">
                    {row.unpaidBalancePaise > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-destructive/10 px-2 py-0.5 font-semibold text-destructive">
                        <AlertTriangle className="size-3" />
                        {formatInr(row.unpaidBalancePaise)}
                      </span>
                    ) : row.totalBilledPaise > 0 ? (
                      <span className="font-medium text-primary">Cleared</span>
                    ) : (
                      <span className="text-muted-foreground">No dues</span>
                    )}
                  </td>

                  <td className="px-4 py-3 text-right text-xs font-medium text-foreground">
                    {row.receiptCount}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <Link
                      href={`/admin/student-lifecycle/${encodeURIComponent(row.userId)}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                    >
                      Open
                      <ArrowRight className="size-3" />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => updateParams({ page: String(page - 1) })}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 font-medium text-foreground hover:bg-muted disabled:opacity-40"
            >
              <ChevronLeft className="size-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => updateParams({ page: String(page + 1) })}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 font-medium text-foreground hover:bg-muted disabled:opacity-40"
            >
              Next
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}