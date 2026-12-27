import Link from "next/link"

import { requireRole } from "@/lib/auth/session"
import { getStudentFeeData } from "@/lib/services/fees"

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
})

export default async function StudentFeesPage() {
  const user = await requireRole("student")
  const data = await getStudentFeeData(user.id)

  return (
    <section className="space-y-6">
      <header>
        <p className="text-sm font-medium text-primary">Student account</p>
        <h1 className="mt-1 text-3xl font-semibold">Fees and receipts</h1>
        <p className="mt-2 text-muted-foreground">
          View semester balances and print official payment receipts.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <article className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">Total outstanding</p>
          <p className="mt-2 text-2xl font-semibold">
            {inr.format(data.balancePaise / 100)}
          </p>
        </article>
      </div>

      <div className="space-y-4">
        {data.dues.map((due) => (
          <article className="rounded-xl border bg-card p-5" key={due.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">
                  {due.className} · Semester {due.semester}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {due.yearLabel} · Section {due.sectionName}
                </p>
              </div>
              <span
                className={
                  due.status === "paid"
                    ? "rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                    : due.status === "partly_paid"
                      ? "rounded-full bg-amber-500/10 px-3 py-1 text-xs font-medium"
                      : "rounded-full bg-destructive/10 px-3 py-1 text-xs font-medium text-destructive"
                }
              >
                {due.status === "paid"
                  ? "Paid"
                  : due.status === "partly_paid"
                    ? "Partly paid"
                    : "Unpaid"}
              </span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <p className="text-sm text-muted-foreground">
                Total
                <strong className="block text-base text-foreground">
                  {inr.format(due.totalPaise / 100)}
                </strong>
              </p>
              <p className="text-sm text-muted-foreground">
                Paid
                <strong className="block text-base text-foreground">
                  {inr.format(due.paidPaise / 100)}
                </strong>
              </p>
              <p className="text-sm text-muted-foreground">
                Balance
                <strong
                  className={
                    due.balancePaise > 0
                      ? "block text-base text-destructive"
                      : "block text-base text-primary"
                  }
                >
                  {inr.format(due.balancePaise / 100)}
                </strong>
              </p>
            </div>
            <ul className="mt-4 divide-y text-sm">
              {due.items.map((item, index) => (
                <li
                  className="flex justify-between gap-3 py-2"
                  key={`${item.description}-${index}`}
                >
                  <span>{item.description}</span>
                  <strong>{inr.format(item.amountPaise / 100)}</strong>
                </li>
              ))}
            </ul>
          </article>
        ))}
        {data.dues.length === 0 ? (
          <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
            No semester dues have been created for your account.
          </p>
        ) : null}
      </div>

      <section className="rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">Receipts</h2>
        {data.receipts.length > 0 ? (
          <ul className="mt-3 divide-y">
            {data.receipts.map((receipt) => (
              <li
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                key={receipt.id}
              >
                <div>
                  <p className="font-medium">{receipt.receiptNumber}</p>
                  <p className="text-xs text-muted-foreground">
                    Semester {receipt.semester} ·{" "}
                    {inr.format(receipt.amountPaise / 100)}
                  </p>
                </div>
                <Link
                  className="text-primary underline-offset-4 hover:underline"
                  href={`/student/fees/receipts/${receipt.id}`}
                >
                  Print receipt
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            No payment receipts issued yet.
          </p>
        )}
      </section>
    </section>
  )
}
