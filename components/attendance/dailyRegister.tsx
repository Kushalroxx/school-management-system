"use client"

import { useEffect, useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  RotateCcw,
  Search,
  UserCheck,
  UserX,
  X,
} from "lucide-react"
import { saveDailyAttendanceAction } from "@/app/actions/attendance"
import { formatSavedTime } from "@/lib/attendance/format"
import type { DailyStudentRow } from "@/lib/attendance/queries/summaries"
import {
  formatStatusDate,
  getStatusLabel,
} from "@/lib/studentLifecycle/format"

type StatusFilter = "all" | "present" | "absent"

type Props = {
  sectionId: number
  sectionLabel: string
  attendanceDate: string
  alreadyMarked: boolean
  lastUpdatedAt: string | null
  rows: DailyStudentRow[]
  onDirtyChange?: (dirty: boolean) => void
}

function setsEqual(a: Set<number>, b: Set<number>) {
  if (a.size !== b.size) return false
  for (const id of a) {
    if (!b.has(id)) return false
  }
  return true
}

function formatDisplayDate(dateStr: string) {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${dateStr}T00:00:00Z`))
}

export function DailyRegister({
  sectionId,
  sectionLabel,
  attendanceDate,
  alreadyMarked,
  lastUpdatedAt,
  rows,
  onDirtyChange,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [message, setMessage] = useState<{
    type: "success" | "error"
    text: string
  } | null>(null)

  const initialAbsent = useMemo(
    () =>
      new Set(
        rows.filter((r) => r.status === "absent").map((r) => r.applicationId)
      ),
    [rows]
  )

  const [savedAbsentIds, setSavedAbsentIds] = useState<Set<number>>(
    () => new Set(initialAbsent)
  )
  const [absentIds, setAbsentIds] = useState<Set<number>>(
    () => new Set(initialAbsent)
  )
  const [isSaved, setIsSaved] = useState(alreadyMarked)
  const [savedAt, setSavedAt] = useState<string | null>(lastUpdatedAt)

  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<StatusFilter>("all")

  const isDirty = useMemo(
    () => !setsEqual(absentIds, savedAbsentIds),
    [absentIds, savedAbsentIds]
  )

  useEffect(() => {
    onDirtyChange?.(isDirty)
  }, [isDirty, onDirtyChange])

  useEffect(() => {
    return () => {
      onDirtyChange?.(false)
    }
  }, [onDirtyChange])

  useEffect(() => {
    if (!isDirty) return
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [isDirty])

  function handleSave() {
    if (isPending || rows.length === 0) return
    setMessage(null)

    const snapshot = new Set(absentIds)
    startTransition(async () => {
      const res = await saveDailyAttendanceAction({
        sectionId,
        attendanceDate,
        absentApplicationIds: Array.from(snapshot),
      })

      if (!res.ok) {
        setMessage({ type: "error", text: res.error })
        return
      }

      setSavedAbsentIds(snapshot)
      setIsSaved(true)
      setSavedAt(new Date().toISOString())
      setMessage({
        type: "success",
        text: `Saved attendance for ${res.savedCount} students (${res.savedCount - snapshot.size} present, ${snapshot.size} absent).`,
      })
      router.refresh()
    })
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault()
        if (!isSaved || isDirty) {
          handleSave()
        }
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  })

  function toggleStudent(applicationId: number) {
    setMessage(null)
    setAbsentIds((prev) => {
      const next = new Set(prev)
      if (next.has(applicationId)) next.delete(applicationId)
      else next.add(applicationId)
      return next
    })
  }

  function markAllPresent() {
    setMessage(null)
    setAbsentIds(new Set())
  }

  function revertChanges() {
    setMessage(null)
    setAbsentIds(new Set(savedAbsentIds))
  }

  const normalizedQuery = query.trim().toLowerCase()
  const visibleRows = useMemo(() => {
    return rows.filter((student) => {
      const isAbsent = absentIds.has(student.applicationId)
      if (filter === "absent" && !isAbsent) return false
      if (filter === "present" && isAbsent) return false

      if (!normalizedQuery) return true
      return (
        student.studentName.toLowerCase().includes(normalizedQuery) ||
        student.rollNumber.toLowerCase().includes(normalizedQuery) ||
        student.studentNumber.toLowerCase().includes(normalizedQuery)
      )
    })
  }, [rows, absentIds, filter, normalizedQuery])

  const absentCount = absentIds.size
  const presentCount = rows.length - absentCount
  const presentPct =
    rows.length > 0 ? Math.round((presentCount / rows.length) * 100) : 0

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-muted/20 p-10 text-center">
        <p className="text-sm font-medium text-foreground">
          No students enrolled in {sectionLabel}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Once students are placed into this section, they will appear here.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-24">
      {/* Status Banner */}
      <div
        className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
          isDirty
            ? "border-amber-500/40 bg-amber-500/10"
            : isSaved
              ? "border-primary/30 bg-primary/5"
              : "border-border bg-card"
        }`}
      >
        <div className="flex items-start gap-2.5">
          {isDirty ? (
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          ) : isSaved ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
          ) : (
            <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          )}
          <div>
            <p className="text-sm font-medium text-foreground">
              {isDirty
                ? "You have unsaved changes"
                : isSaved
                  ? `Attendance saved for ${formatDisplayDate(attendanceDate)}`
                  : `Not saved yet for ${formatDisplayDate(attendanceDate)}`}
            </p>
            <p className="text-xs text-muted-foreground">
              {isDirty
                ? "Press Save (or Ctrl/Cmd + S) before switching date or section."
                : isSaved && savedAt
                  ? `Last updated ${formatSavedTime(savedAt)}. Click any row to adjust and save again.`
                  : "Everyone starts as Present. Tap any absent student, then click Save—even if everyone is present."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
            <UserCheck className="size-3.5" />
            {presentCount} Present ({presentPct}%)
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-destructive/10 px-2.5 py-1 text-xs font-semibold text-destructive">
            <UserX className="size-3.5" />
            {absentCount} Absent
          </span>
        </div>
      </div>

      {/* Feedback Toast */}
      {message && (
        <div
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs font-medium ${
            message.type === "error"
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-primary/30 bg-primary/10 text-primary"
          }`}
        >
          <span>{message.text}</span>
          <button
            type="button"
            onClick={() => setMessage(null)}
            aria-label="Dismiss message"
            className="opacity-70 hover:opacity-100"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* Search, Filter & Quick Actions */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, roll no., or ID..."
            className="w-full rounded-lg border border-input bg-background py-2 pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-border bg-muted/40 p-1">
            {(
              [
                { key: "all", label: `All (${rows.length})` },
                { key: "present", label: `Present (${presentCount})` },
                { key: "absent", label: `Absent (${absentCount})` },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  filter === item.key
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={markAllPresent}
            disabled={isPending || absentCount === 0}
            className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-40"
          >
            Mark all present
          </button>

          {isDirty && (
            <button
              type="button"
              onClick={revertChanges}
              disabled={isPending}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-40"
            >
              <RotateCcw className="size-3" />
              Revert
            </button>
          )}
        </div>
      </div>

      {/* Full-Row Clickable Roster */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        {visibleRows.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-foreground">
              No matching students
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("")
                setFilter("all")
              }}
              className="mt-2 text-xs font-medium text-primary hover:underline"
            >
              Clear search and filters
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {visibleRows.map((student) => {
              const isAbsent = absentIds.has(student.applicationId)
              const changed =
                savedAbsentIds.has(student.applicationId) !== isAbsent

              return (
                <li key={student.applicationId}>
                  <button
                    type="button"
                    aria-pressed={isAbsent}
                    onClick={() => toggleStudent(student.applicationId)}
                    className={`flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors ${
                      isAbsent
                        ? "bg-destructive/5 hover:bg-destructive/10"
                        : "hover:bg-muted/40"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`inline-flex min-w-10 shrink-0 justify-center rounded-md px-2 py-1 text-xs font-semibold ${
                          isAbsent
                            ? "bg-destructive/15 text-destructive"
                            : "bg-muted text-foreground"
                        }`}
                      >
                        {student.rollNumber}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-medium text-foreground">
                            {student.studentName}
                          </p>
                          {changed && (
                            <span className="shrink-0 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-400">
                              Edited
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                          {student.studentNumber}
                        </p>
                        {student.studentStatus !== "active" ? (
                          <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                            {getStatusLabel(student.studentStatus)} ·{" "}
                            {formatStatusDate(student.statusChangedAt)}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                        isAbsent
                          ? "bg-destructive text-destructive-foreground"
                          : "bg-primary/10 text-primary"
                      }`}
                    >
                      {isAbsent ? "Absent" : "Present"}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Sticky Save Action Bar */}
      <div className="sticky bottom-3 z-10 flex flex-col gap-3 rounded-xl border border-border bg-card/95 p-3.5 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <div className="text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">{sectionLabel}</span>
          {" • "}
          {presentCount} Present, {absentCount} Absent
          {isDirty ? " • Unsaved changes" : isSaved ? " • Up to date" : " • Not saved yet"}
        </div>

        <div className="flex items-center gap-2">
          {isDirty && (
            <button
              type="button"
              onClick={revertChanges}
              disabled={isPending}
              className="rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
            >
              Revert
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={isPending || (isSaved && !isDirty)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90 disabled:opacity-50 sm:flex-initial"
          >
            <Check className="size-3.5" />
            {isPending
              ? "Saving..."
              : isSaved && !isDirty
                ? "Saved"
                : isSaved
                  ? "Save changes"
                  : "Save attendance"}
          </button>
        </div>
      </div>
    </div>
  )
}