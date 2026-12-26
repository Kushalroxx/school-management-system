import { MarksEntryForm } from "@/components/marks/marks-entry-form"
import { MarkingScopeForm } from "@/components/marks/marking-scope-form"
import type { MarkingPaper, MarkingWorkspace } from "@/lib/services/marks"

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

function formatExamDate(date: string) {
  return dateFormatter.format(new Date(`${date}T00:00:00Z`))
}

export function MarksWorkbench({
  options,
  selectedPaperId,
  selectedSectionId,
  workspace,
  invalidSelection,
  noOptionsMessage,
}: {
  options: MarkingPaper[]
  selectedPaperId: number | null
  selectedSectionId: number | null
  workspace: MarkingWorkspace | null
  invalidSelection: boolean
  noOptionsMessage: string
}) {
  if (options.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center">
        <p className="text-sm font-medium">No papers available</p>
        <p className="mx-auto mt-1 max-w-xl text-sm text-muted-foreground">
          {noOptionsMessage}
        </p>
      </div>
    )
  }

  const hasAnySections = options.some((paper) => paper.sections.length > 0)

  return (
    <div className="space-y-6">
      <div className="rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">Choose paper and section</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Select a scheduled paper, then the section whose roster you want to
          manage.
        </p>
        <div className="mt-5">
          <MarkingScopeForm
            key={`${selectedPaperId ?? "none"}-${selectedSectionId ?? "none"}`}
            options={options}
            selectedPaperId={selectedPaperId}
            selectedSectionId={selectedSectionId}
          />
        </div>
      </div>

      {invalidSelection ? (
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-5">
          <p className="text-sm font-medium text-destructive">
            That paper and section are not available for this account.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose another option above and load the roster again.
          </p>
        </div>
      ) : null}

      {!invalidSelection && !workspace ? (
        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">
            {hasAnySections
              ? "Choose a paper and section above to view its marks roster."
              : "No sections are configured for the classes with scheduled papers. Add sections in academic setup before entering marks."}
          </p>
        </div>
      ) : null}

      {workspace ? (
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-5">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Marks roster
            </p>
            <h2 className="mt-1 text-xl font-semibold">
              {workspace.paper.className} · {workspace.paper.subjectName} —
              Section {workspace.section.name}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {workspace.paper.yearLabel} · Semester {workspace.paper.semester}{" "}
              · {workspace.paper.subjectCode} ·{" "}
              {formatExamDate(workspace.paper.examDate)}{" "}
              {workspace.paper.startTime}–{workspace.paper.endTime} · Maximum{" "}
              {workspace.paper.maxMarks} marks
            </p>
          </div>
          <div className="rounded-xl border bg-card p-5">
            <MarksEntryForm
              paper={workspace.paper}
              roster={workspace.roster}
              section={workspace.section}
            />
          </div>
        </div>
      ) : null}
    </div>
  )
}
