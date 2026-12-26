import { MarksWorkbench } from "@/components/marks/marks-workbench"
import { requireRole } from "@/lib/auth/session"
import {
  getMarkingOptions,
  getMarkingWorkspace,
  resolveMarkingSelection,
} from "@/lib/services/marks"

export default async function TeacherMarksPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const user = await requireRole("teacher")
  const actor = { id: user.id, role: "teacher" as const }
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
          Enter marks for the subjects and sections assigned to you. Only
          enrolled students who chose the paper&apos;s subject are listed.
        </p>
      </header>

      <MarksWorkbench
        invalidSelection={selection.invalidSelection}
        noOptionsMessage="Papers appear here once an administrator assigns you to a section and subject that has a scheduled paper."
        options={options}
        selectedPaperId={selection.paperId}
        selectedSectionId={selection.sectionId}
        workspace={workspace}
      />
    </section>
  )
}
