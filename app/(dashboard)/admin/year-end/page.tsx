import Link from "next/link"

import { YearEndWorkspace } from "@/components/admin/year-end/yearEndWorkspace"
import { Button } from "@/components/ui/button"
import { requireRole } from "@/lib/auth/session"
import {
  getYearEndWorkspace,
  getYearEndYearOptions,
  type YearEndYearOption,
} from "@/lib/services/year-end"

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

  const missingOfferings =
    workspace?.targetOfferings.filter(
      (offering) =>
        offering.sectionCount === 0 ||
        offering.subjectCount === 0 ||
        !offering.hasBoardRules
    ) ?? []

  return (
    <section className="space-y-5 pb-24">
      <header className="space-y-1.5">
        <p className="text-sm font-medium text-primary">Administration</p>
        <h1 className="text-2xl font-semibold sm:text-3xl">Year end</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Move students to the next academic year in 4 steps:{" "}
          <span className="font-medium text-foreground">1. Decide</span> →{" "}
          <span className="font-medium text-foreground">
            2. Student chooses
          </span>{" "}
          →{" "}
          <span className="font-medium text-foreground">
            3. Approve choices
          </span>{" "}
          →{" "}
          <span className="font-medium text-foreground">
            4. Assign section
          </span>
          . Unpaid balances carry forward automatically.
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
          className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          method="get"
        >
          <label className="block min-w-0 space-y-1 text-sm font-medium">
            <span>From year (finishing)</span>
            <select
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm font-normal"
              defaultValue={sourceYear?.id ?? ""}
              key={`source-${sourceYear?.id ?? "none"}`}
              name="sourceYearId"
            >
              {years.map((year) => (
                <option key={year.id} value={year.id}>
                  {year.label}
                  {year.isActive ? " · Active" : ""} · {year.enrollmentCount}{" "}
                  student{year.enrollmentCount === 1 ? "" : "s"}
                </option>
              ))}
            </select>
          </label>
          <label className="block min-w-0 space-y-1 text-sm font-medium">
            <span>To year (destination)</span>
            <select
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm font-normal"
              defaultValue={targetId ?? ""}
              key={`target-${targetId ?? "none"}`}
              name="targetYearId"
            >
              <option value="">None (graduation only)</option>
              {years.map((year) => (
                <option key={year.id} value={year.id}>
                  {year.label}
                  {year.isActive ? " · Active" : ""} · {year.offeringCount}{" "}
                  class{year.offeringCount === 1 ? "" : "es"}
                </option>
              ))}
            </select>
          </label>
          <Button className="h-10" type="submit">
            Load cohort
          </Button>
        </form>
      )}

      {workspace && workspace.sourceYear ? (
        <>
          {!workspace.targetYear ? (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
              No destination year selected. You can graduate students now, or
              pick a <strong>To year</strong> above to promote or repeat them.
            </div>
          ) : workspace.targetOfferings.length === 0 ? (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
              No classes are set up for{" "}
              <strong>{workspace.targetYear.label}</strong> yet.{" "}
              <Link
                className="font-medium underline"
                href="/admin/academic-setup/classes"
              >
                Configure classes
              </Link>
            </div>
          ) : (
            <details
              className={`rounded-xl border px-4 py-3 text-sm ${
                missingOfferings.length > 0
                  ? "border-amber-500/40 bg-amber-500/10"
                  : "bg-card"
              }`}
              open={missingOfferings.length > 0}
            >
              <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 font-medium">
                <span>
                  {missingOfferings.length > 0
                    ? `${workspace.targetYear.label} setup incomplete (${missingOfferings.length} of ${workspace.targetOfferings.length} classes need attention)`
                    : `${workspace.targetYear.label} ready (${workspace.targetOfferings.length} class${workspace.targetOfferings.length === 1 ? "" : "es"} configured)`}
                </span>
                <span className="text-xs font-normal text-muted-foreground">
                  Show details
                </span>
              </summary>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {workspace.targetOfferings.map((offering) => {
                  const incomplete =
                    offering.sectionCount === 0 ||
                    offering.subjectCount === 0 ||
                    !offering.hasBoardRules
                  return (
                    <div
                      className={`rounded-lg border p-3 text-xs ${
                        incomplete
                          ? "border-amber-500/40 bg-background"
                          : "bg-muted/20"
                      }`}
                      key={offering.id}
                    >
                      <p className="text-sm font-medium">
                        {offering.className}
                      </p>
                      <p className="mt-1 text-muted-foreground">
                        {offering.sectionCount} sec · {offering.subjectCount}{" "}
                        subj ·{" "}
                        {offering.hasBoardRules
                          ? "Rules set"
                          : "Missing board rules"}
                        {offering.streamsEnabled ? " · Streams" : ""}
                      </p>
                    </div>
                  )
                })}
              </div>
            </details>
          )}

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
            <YearEndWorkspace
              sourceYear={workspace.sourceYear}
              students={workspace.students}
              targetYear={workspace.targetYear}
            />
          )}
        </>
      ) : null}
    </section>
  )
}