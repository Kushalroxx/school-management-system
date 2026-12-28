import Link from "next/link"
import { ArrowLeft, ShieldAlert } from "lucide-react"
import { AdmitCardSheet } from "@/components/admitCards/admitCardSheet"
import { PrintButton } from "@/components/print-button"
import {
  formatInr,
  getStudentPrintableAdmitCard,
} from "@/lib/admitCards/queries"
import { requireRole } from "@/lib/auth/session"

export default async function StudentAdmitCardViewPage({
  params,
}: {
  params: Promise<{ examId: string }>
}) {
  const user = await requireRole("student")
  const { examId: rawExamId } = await params
  const examId = /^\d+$/.test(rawExamId) ? Number(rawExamId) : null

  if (examId === null) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-border bg-card p-6 text-center">
        <p className="text-sm font-semibold text-foreground">Invalid exam ID</p>
        <Link
          href="/student/admit-cards"
          className="mt-3 inline-flex text-xs font-medium text-primary hover:underline"
        >
          Back to admit cards
        </Link>
      </div>
    )
  }

  const result = await getStudentPrintableAdmitCard(user.id, examId)

  if (result.status !== "ok") {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-border bg-card p-6 text-center shadow-xs">
        <ShieldAlert className="mx-auto size-8 text-destructive" />
        <h1 className="mt-3 text-base font-semibold text-foreground">
          {result.status === "blocked"
            ? "Admit card unavailable"
            : result.status === "no_papers"
              ? "No exam papers scheduled"
              : "Admit card not found"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {result.status === "blocked"
            ? result.eligibility.dueExists
              ? `Pending Semester ${result.semester} balance of ${formatInr(result.eligibility.balancePaise ?? 0)}. Clear the balance or request an approved exception.`
              : `Fee due for Semester ${result.semester} has not been generated yet. Contact the school office or request an exception.`
            : result.status === "no_papers"
              ? `No papers matching your selected subjects are scheduled for Semester ${result.semester} yet.`
              : "This exam does not exist or is not assigned to your enrollment."}
        </p>
        <Link
          href="/student/admit-cards"
          className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-medium text-primary-foreground hover:opacity-90"
        >
          <ArrowLeft className="size-3.5" />
          Back to admit cards
        </Link>
      </div>
    )
  }

  return (
    <section className="space-y-4">
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 12mm; }
          body { background: #fff !important; }
        }
      `}</style>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5 print:hidden">
        <Link
          href="/student/admit-cards"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground hover:text-primary"
        >
          <ArrowLeft className="size-3.5" />
          Back to admit cards
        </Link>

        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-muted-foreground sm:inline">
            Select &quot;Save as PDF&quot; in the print dialog to download
          </span>
          <PrintButton label="Download / Print PDF" />
        </div>
      </div>

      <AdmitCardSheet card={result.card} />
    </section>
  )
}