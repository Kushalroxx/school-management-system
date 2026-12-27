import { CreateDuesForm } from "@/components/admin/fees/create-dues-form"
import { RecordPaymentForm } from "@/components/admin/fees/record-payment-form"
import { getFeeManagementData } from "@/lib/services/fees"

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
})

export default async function AdminFeesPage() {
  const data = await getFeeManagementData()

  return (
    <section className="space-y-6">
      <header>
        <p className="text-sm font-medium text-primary">Administration</p>
        <h1 className="mt-1 text-3xl font-semibold">Fees and receipts</h1>
        <p className="mt-2 text-muted-foreground">
          Create semester dues, record office payments and issue printable
          receipts.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <aside className="h-fit rounded-xl border bg-card p-5">
          <h2 className="mb-4 text-lg font-semibold">Create semester dues</h2>
          {data.activeYear ? (
            <CreateDuesForm students={data.students} />
          ) : (
            <p className="text-sm text-muted-foreground">
              Activate an academic year first.
            </p>
          )}
        </aside>

        <aside className="h-fit rounded-xl border bg-card p-5">
          <h2 className="mb-2 text-lg font-semibold">
            Record individual student payment
          </h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Choose a student&apos;s semester due and enter the amount received.
          </p>
          <RecordPaymentForm
            dues={data.dues.map((due) => ({
              id: due.id,
              studentName: due.studentName,
              studentNumber: due.studentNumber,
              semester: due.semester,
              balancePaise: due.totalPaise - due.paidPaise,
            }))}
          />
        </aside>
      </div>

      <div className="space-y-4">
        {data.dues.map((due) => {
          const balancePaise = due.totalPaise - due.paidPaise
          return (
            <article className="rounded-xl border bg-card p-5" key={due.id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="font-semibold">
                    {due.studentName} — {due.studentNumber}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {due.className} {due.sectionName} · Semester {due.semester}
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

              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <p className="text-sm">
                  Amount due{" "}
                  <strong className="block text-base">
                    {inr.format(due.totalPaise / 100)}
                  </strong>
                </p>
                <p className="text-sm">
                  Paid so far{" "}
                  <strong className="block text-base">
                    {inr.format(due.paidPaise / 100)}
                  </strong>
                </p>
                <p className="text-sm">
                  Dues{" "}
                  <strong
                    className={
                      balancePaise > 0
                        ? "block text-base text-destructive"
                        : "block text-base text-primary"
                    }
                  >
                    {inr.format(balancePaise / 100)}
                  </strong>
                </p>
              </div>

              <div className="mt-5">
                <h3 className="text-sm font-medium">Fee items</h3>
                <ul className="mt-2 divide-y text-sm">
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
                {due.items.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    No fee items configured.
                  </p>
                ) : null}
              </div>

              {due.payments.length > 0 ? (
                <div className="mt-5">
                  <h3 className="text-sm font-medium">Receipts</h3>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {due.payments.map((payment) => (
                      <li
                        className="rounded-lg border px-3 py-2 text-xs"
                        key={payment.id}
                      >
                        <span className="font-medium">
                          {payment.receiptNumber ?? "Receipt pending"}
                        </span>
                        {" · "}
                        {inr.format(payment.amountPaise / 100)}
                        {payment.receiptId ? (
                          <>
                            {" · "}
                            <a
                              className="text-primary underline-offset-4 hover:underline"
                              href={`/admin/fees/receipts/${payment.receiptId}`}
                            >
                              Print
                            </a>
                          </>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </article>
          )
        })}
        {data.dues.length === 0 ? (
          <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
            {!data.activeYear
              ? "Activate an academic year before creating semester dues."
              : data.students.length === 0
                ? "No placed students exist for the active academic year."
                : "No semester dues have been created. Configure the applicable class, stream, and selected-subject fees before generating them."}
          </p>
        ) : null}
      </div>
    </section>
  )
}
