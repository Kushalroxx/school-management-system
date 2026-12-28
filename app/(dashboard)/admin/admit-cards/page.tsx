import { AdminAdmitCardsWorkbench } from "@/components/admitCards/adminAdmitCardsWorkbench"
import {
  getAdminAdmitCardOptions,
  getAdminSectionAdmitCards,
} from "@/lib/admitCards/queries"
import { requireRole } from "@/lib/auth/session"

export default async function AdminAdmitCardsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  await requireRole("admin")
  const [options, params] = await Promise.all([
    getAdminAdmitCardOptions(),
    searchParams,
  ])

  const requestedExamId =
    typeof params.examId === "string" && /^\d+$/.test(params.examId)
      ? Number(params.examId)
      : null
  const selectedExam =
    options.exams.find((e) => e.examId === requestedExamId) ??
    options.exams[0] ??
    null

  const examSections = selectedExam
    ? options.sections.filter(
        (s) => s.academicYearClassId === selectedExam.academicYearClassId
      )
    : []

  const requestedSectionId =
    typeof params.sectionId === "string" && /^\d+$/.test(params.sectionId)
      ? Number(params.sectionId)
      : null
  const selectedSectionId =
    examSections.find((s) => s.sectionId === requestedSectionId)?.sectionId ??
    examSections[0]?.sectionId ??
    null

  const workspace =
    selectedExam && selectedSectionId !== null
      ? await getAdminSectionAdmitCards(selectedExam.examId, selectedSectionId)
      : null

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            Admit Cards
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Check fee clearance, review or grant exceptions, and print admit
            cards for an entire section.
          </p>
        </div>

        {options.activeYear && (
          <span className="inline-flex w-fit items-center rounded-md border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-foreground">
            AY {options.activeYear.label}
          </span>
        )}
      </header>

      <AdminAdmitCardsWorkbench
        exams={options.exams}
        sections={examSections}
        selectedExamId={selectedExam?.examId ?? null}
        selectedSectionId={selectedSectionId}
        rows={workspace?.rows ?? []}
        inactiveStudentCount={workspace?.inactiveStudentCount ?? 0}
      />
    </section>
  )
}