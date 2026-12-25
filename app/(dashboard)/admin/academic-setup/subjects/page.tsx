import { SubjectForm } from "@/components/admin/academic-setup/subject-form"
import {
  getClassOfferings,
  getStreams,
  getSubjects,
} from "@/lib/services/academic"

const categoryLabels = {
  language: "Language",
  compulsory: "Compulsory",
  elective: "Elective",
  additional: "Additional",
}

export default async function SubjectsPage() {
  const [classes, streams, subjects] = await Promise.all([
    getClassOfferings(),
    getStreams(),
    getSubjects(),
  ])

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold">Subjects</h1>
        <p className="mt-2 text-muted-foreground">
          Offer subjects by academic year, class and optional stream.
        </p>
      </header>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.8fr)]">
        <div className="overflow-x-auto rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Subject offerings</h2>
          <table className="mt-4 w-full min-w-[38rem] text-left text-sm">
            <thead className="text-muted-foreground">
              <tr>
                <th className="pb-2 font-medium">Code / subject</th>
                <th className="pb-2 font-medium">Class / stream</th>
                <th className="pb-2 font-medium">Category</th>
                <th className="pb-2 font-medium">Year</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {subjects.map((subject) => (
                <tr key={subject.id}>
                  <td className="py-3">
                    <span className="font-medium">{subject.code}</span>
                    <span className="block text-muted-foreground">
                      {subject.name}
                    </span>
                  </td>
                  <td className="py-3">
                    {subject.className}
                    {subject.streamName ? ` / ${subject.streamName}` : ""}
                  </td>
                  <td className="py-3">{categoryLabels[subject.category]}</td>
                  <td className="py-3">{subject.yearLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {subjects.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No subject offerings yet.
            </p>
          ) : null}
        </div>
        <div className="rounded-xl border bg-card p-5">
          <h2 className="mb-5 text-lg font-semibold">Add subject offering</h2>
          <SubjectForm classes={classes} streams={streams} />
        </div>
      </div>
    </section>
  )
}
