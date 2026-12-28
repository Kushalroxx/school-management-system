import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { AdmitCardSheet } from "@/components/admitCards/admitCardSheet"
import { PrintButton } from "@/components/print-button"
import { getAdminSectionAdmitCards } from "@/lib/admitCards/queries"
import { requireRole } from "@/lib/auth/session"
import { formatClassLabel } from "@/lib/studentLifecycle/format"

export default async function AdminAdmitCardsPrintPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  await requireRole("admin")
  const params = await searchParams

  const examId =
    typeof params.examId === "string" && /^\d+$/.test(params.examId)
      ? Number(params.examId)
      : null
  const sectionId =
    typeof params.sectionId === "string" && /^\d+$/.test(params.sectionId)
      ? Number(params.sectionId)
      : null

  if (examId === null || sectionId === null) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-border bg-card p-6 text-center">
        <p className="text-sm font-medium text-foreground">
          Select an exam and section first.
        </p>
        <Link
          href="/admin/admit-cards"
          className="mt-3 inline-flex text-xs font-medium text-primary hover:underline"
        >
          Back to Admit Cards
        </Link>
      </div>
    )
  }

  const workspace = await getAdminSectionAdmitCards(examId, sectionId)
  if (!workspace) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-border bg-card p-6 text-center">
        <p className="text-sm font-medium text-foreground">
          Exam or section not found.
        </p>
        <Link
          href="/admin/admit-cards"
          className="mt-3 inline-flex text-xs font-medium text-primary hover:underline"
        >
          Back to Admit Cards
        </Link>
      </div>
    )
  }

  const skippedCount = workspace.rows.length - workspace.printableCards.length

  return (
    <section className="space-y-6 print:space-y-0">
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 12mm; }
          body { background: #fff !important; }
          .admit-card-page { break-after: page; page-break-after: always; }
          .admit-card-page:last-child { break-after: auto; page-break-after: auto; }
        }
      `}</style>

      <div className="sticky top-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/95 p-3.5 shadow-sm backdrop-blur print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/admin/admit-cards?examId=${examId}&sectionId=${sectionId}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground hover:text-primary"
          >
            <ArrowLeft className="size-3.5" />
            Back
          </Link>
          <span className="text-xs text-muted-foreground">
            {formatClassLabel(workspace.exam.className)} — Section{" "}
            {workspace.section.name}{" "}
            • Semester {workspace.exam.semester} •{" "}
            <strong className="text-foreground">
              {workspace.printableCards.length} printable
            </strong>
            {skippedCount > 0 ? ` (${skippedCount} skipped)` : ""}
            {workspace.inactiveStudentCount > 0
              ? ` · ${workspace.inactiveStudentCount} inactive students excluded`
              : ""}
          </span>
        </div>

        <PrintButton
          label={`Print ${workspace.printableCards.length} ${
            workspace.printableCards.length === 1 ? "Card" : "Cards"
          }`}
        />
      </div>

      {workspace.printableCards.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/20 p-10 text-center">
          <p className="text-sm font-medium text-foreground">
            No eligible students with scheduled papers to print
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Clear pending dues, approve exceptions, or schedule exam papers
            first.
          </p>
        </div>
      ) : (
        <div className="space-y-6 print:space-y-0">
          {workspace.printableCards.map((card) => (
            <AdmitCardSheet key={card.cardNumber} card={card} />
          ))}
        </div>
      )}
    </section>
  )
}