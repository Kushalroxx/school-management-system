import { ClassOfferingForm } from "@/components/admin/academic-setup/class-offering-form"
import { ClassForm } from "@/components/admin/academic-setup/class-form"
import {
  getAcademicYears,
  getClassOfferings,
  getClasses,
} from "@/lib/services/academic"

export default async function ClassesPage() {
  const [years, classes, offerings] = await Promise.all([
    getAcademicYears(),
    getClasses(),
    getClassOfferings(),
  ])

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold">Classes</h1>
        <p className="mt-2 text-muted-foreground">
          Maintain the shared class catalogue, then offer classes in each
          academic year.
        </p>
      </header>
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="overflow-x-auto rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Class catalogue</h2>
          <table className="mt-4 w-full min-w-[24rem] text-left text-sm">
            <thead className="text-muted-foreground">
              <tr>
                <th className="pb-2 font-medium">Class</th>
                <th className="pb-2 font-medium">Order</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {classes.map((schoolClass) => (
                <tr key={schoolClass.id}>
                  <td className="py-3 font-medium">{schoolClass.name}</td>
                  <td className="py-3">{schoolClass.sortOrder}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {classes.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No classes in the shared catalogue yet.
            </p>
          ) : null}
        </div>
        <div className="overflow-x-auto rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Classes by academic year</h2>
          <table className="mt-4 w-full min-w-[24rem] text-left text-sm">
            <thead className="text-muted-foreground">
              <tr>
                <th className="pb-2 font-medium">Class</th>
                <th className="pb-2 font-medium">Academic year</th>
                <th className="pb-2 font-medium">Streams</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {offerings.map((offering) => (
                <tr key={offering.id}>
                  <td className="py-3 font-medium">{offering.name}</td>
                  <td className="py-3">{offering.yearLabel}</td>
                  <td className="py-3">
                    {offering.streamsEnabled ? "Enabled" : "Not offered"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {offerings.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No classes have been linked to an academic year.
            </p>
          ) : null}
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border bg-card p-5">
          <h2 className="mb-5 text-lg font-semibold">Add to class catalogue</h2>
          <ClassForm />
        </div>
        <div className="rounded-xl border bg-card p-5">
          <h2 className="mb-5 text-lg font-semibold">Offer class in a year</h2>
          <ClassOfferingForm classes={classes} years={years} />
        </div>
      </div>
    </section>
  )
}
