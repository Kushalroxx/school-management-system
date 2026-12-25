import { StreamForm } from "@/components/admin/academic-setup/stream-form"
import { getClassOfferings, getStreams } from "@/lib/services/academic"

export default async function StreamsPage() {
  const [classes, streams] = await Promise.all([
    getClassOfferings(),
    getStreams(),
  ])
  const streamEnabledClasses = classes.filter(
    (schoolClass) => schoolClass.streamsEnabled
  )

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold">Streams</h1>
        <p className="mt-2 text-muted-foreground">
          Configure streams within the classes that offer them.
        </p>
      </header>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.8fr)]">
        <div className="overflow-x-auto rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Configured streams</h2>
          <table className="mt-4 w-full min-w-[24rem] text-left text-sm">
            <thead className="text-muted-foreground">
              <tr>
                <th className="pb-2 font-medium">Class</th>
                <th className="pb-2 font-medium">Academic year</th>
                <th className="pb-2 font-medium">Stream</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {streams.map((stream) => (
                <tr key={stream.id}>
                  <td className="py-3">{stream.className}</td>
                  <td className="py-3">{stream.yearLabel}</td>
                  <td className="py-3 font-medium">{stream.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {streams.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No streams yet.
            </p>
          ) : null}
        </div>
        <div className="rounded-xl border bg-card p-5">
          <h2 className="mb-5 text-lg font-semibold">Add stream</h2>
          <StreamForm classes={streamEnabledClasses} />
        </div>
      </div>
    </section>
  )
}
