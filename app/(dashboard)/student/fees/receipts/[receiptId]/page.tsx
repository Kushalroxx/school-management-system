import { notFound } from "next/navigation"
import { and, eq } from "drizzle-orm"

import { PrintButton } from "@/components/print-button"
import { requireRole } from "@/lib/auth/session"
import { getDb } from "@/lib/db"
import { feePayments, feeReceipts, feeDues } from "@/lib/db/schema"

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
})

export default async function StudentFeeReceiptPage({
  params,
}: {
  params: Promise<{ receiptId: string }>
}) {
  const user = await requireRole("student")
  const { receiptId } = await params
  const id = Number(receiptId)
  if (!Number.isSafeInteger(id) || id < 1) notFound()

  const [receipt] = await getDb()
    .select({
      receiptNumber: feeReceipts.receiptNumber,
      studentName: feeReceipts.studentName,
      studentNumber: feeReceipts.studentNumber,
      className: feeReceipts.className,
      sectionName: feeReceipts.sectionName,
      semester: feeReceipts.semester,
      amountPaise: feeReceipts.amountPaise,
      balancePaise: feeReceipts.balancePaise,
      issuedAt: feeReceipts.issuedAt,
    })
    .from(feeReceipts)
    .innerJoin(feePayments, eq(feeReceipts.paymentId, feePayments.id))
    .innerJoin(feeDues, eq(feePayments.feeDueId, feeDues.id))
    .where(and(eq(feeReceipts.id, id), eq(feeDues.userId, user.id)))
    .limit(1)
  if (!receipt) notFound()

  return (
    <section className="mx-auto max-w-2xl space-y-5 print:max-w-none">
      <div className="flex justify-end print:hidden">
        <PrintButton />
      </div>
      <article className="rounded-xl border bg-card p-8 print:border-0 print:p-0">
        <header className="border-b pb-5">
          <p className="text-sm font-medium text-primary">School receipt</p>
          <h1 className="mt-1 text-2xl font-semibold">Fee payment receipt</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Receipt number: {receipt.receiptNumber}
          </p>
        </header>
        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Student</dt>
            <dd className="mt-1 font-medium">{receipt.studentName}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Student ID</dt>
            <dd className="mt-1 font-medium">{receipt.studentNumber}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Class and section</dt>
            <dd className="mt-1 font-medium">
              {receipt.className} · {receipt.sectionName}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Semester</dt>
            <dd className="mt-1 font-medium">{receipt.semester}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Amount paid</dt>
            <dd className="mt-1 text-lg font-semibold">
              {inr.format(receipt.amountPaise / 100)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Balance after payment</dt>
            <dd className="mt-1 text-lg font-semibold">
              {inr.format(receipt.balancePaise / 100)}
            </dd>
          </div>
        </dl>
        <p className="mt-8 border-t pt-5 text-sm text-muted-foreground">
          Issued: {new Date(receipt.issuedAt).toLocaleString("en-IN")}
        </p>
      </article>
    </section>
  )
}
