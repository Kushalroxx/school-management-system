import { MarksWorkbench } from "@/components/marks/marks-workbench"
import { requireRole } from "@/lib/auth/session"
import {
  getMarkingOptions,
  getMarkingWorkspace,
  resolveMarkingSelection,
} from "@/lib/services/marks"

export default async function AdminMarksPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const user = await requireRole("admin")
  const actor = { id: user.id, role: "admin" as const }
  const [options, params] = await Promise.all([
    getMarkingOptions(actor),
    searchParams,
  ])
  const selection = resolveMarkingSelection(
    options,
    params.paperId,
    params.sectionId
  )
  const workspace =
    selection.paperId !== null && selection.sectionId !== null
      ? await getMarkingWorkspace(actor, selection.paperId, selection.sectionId)
      : null

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold">Marks entry</h1>
        <p className="mt-2 max-w-3xl text-muted-foreground">
          Enter or correct marks for any scheduled paper and section. Only
          enrolled students who chose the paper&apos;s subject are listed.
        </p>
      </header>

      <MarksWorkbench
        invalidSelection={selection.invalidSelection}
        noOptionsMessage="Create exams and schedule papers in Academic setup first, then add sections to the class before entering marks."
        options={options}
        selectedPaperId={selection.paperId}
        selectedSectionId={selection.sectionId}
        workspace={workspace}
      />
    </section>
  )
}
