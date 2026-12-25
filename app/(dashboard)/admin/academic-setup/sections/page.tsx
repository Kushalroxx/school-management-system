import { SectionForm } from "@/components/admin/academic-setup/section-form"
import { getClassOfferings, getSections } from "@/lib/services/academic"

export default async function SectionsPage() {
  const [classes, sections] = await Promise.all([
    getClassOfferings(),
    getSections(),
  ])

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold">Sections and seat limits</h1>
        <p className="mt-2 text-muted-foreground">
          Create sections and set the maximum number of seats for each.
        </p>
      </header>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.8fr)]">
        <div className="overflow-x-auto rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Configured sections</h2>
          <table className="mt-4 w-full min-w-[28rem] text-left text-sm">
            <thead className="text-muted-foreground">
              <tr>
                <th className="pb-2 font-medium">Class</th>
                <th className="pb-2 font-medium">Academic year</th>
                <th className="pb-2 font-medium">Section</th>
                <th className="pb-2 font-medium">Seat limit</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {sections.map((section) => (
                <tr key={section.id}>
                  <td className="py-3">{section.className}</td>
                  <td className="py-3">{section.yearLabel}</td>
                  <td className="py-3 font-medium">{section.name}</td>
                  <td className="py-3">{section.seatLimit}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {sections.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No sections yet.
            </p>
          ) : null}
        </div>
        <div className="rounded-xl border bg-card p-5">
          <h2 className="mb-5 text-lg font-semibold">Add section</h2>
          <SectionForm classes={classes} />
        </div>
      </div>
    </section>
  )
}
