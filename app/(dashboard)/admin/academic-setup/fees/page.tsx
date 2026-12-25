import { FeeStructureForm } from "@/components/admin/academic-setup/fee-structure-form"
import {
  getClassOfferings,
  getFeeStructures,
  getStreams,
  getSubjects,
} from "@/lib/services/academic"

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
})

export default async function FeesPage() {
  const [classes, streams, subjects, fees] = await Promise.all([
    getClassOfferings(),
    getStreams(),
    getSubjects(),
    getFeeStructures(),
  ])

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold">Semester fees</h1>
        <p className="mt-2 text-muted-foreground">
          Add base class fees or optional stream- and subject-specific fees.
        </p>
      </header>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.8fr)]">
        <div className="overflow-x-auto rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Fee structure</h2>
          <table className="mt-4 w-full min-w-[38rem] text-left text-sm">
            <thead className="text-muted-foreground">
              <tr>
                <th className="pb-2 font-medium">Year / class</th>
                <th className="pb-2 font-medium">Semester</th>
                <th className="pb-2 font-medium">Fee scope</th>
                <th className="pb-2 font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {fees.map((fee) => (
                <tr key={fee.id}>
                  <td className="py-3">
                    {fee.yearLabel} / {fee.className}
                  </td>
                  <td className="py-3">{fee.semester}</td>
                  <td className="py-3">
                    {fee.subjectName
                      ? `Subject: ${fee.subjectName}`
                      : fee.streamName
                        ? `Stream: ${fee.streamName}`
                        : "Base class fee"}
                  </td>
                  <td className="py-3 font-medium">
                    {inr.format(fee.amountPaise / 100)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {fees.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No semester fees configured yet.
            </p>
          ) : null}
        </div>
        <div className="rounded-xl border bg-card p-5">
          <h2 className="mb-5 text-lg font-semibold">Add semester fee</h2>
          <FeeStructureForm
            classes={classes}
            streams={streams}
            subjects={subjects}
          />
        </div>
      </div>
    </section>
  )
}
