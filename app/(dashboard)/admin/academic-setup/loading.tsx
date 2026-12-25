export default function AcademicSetupLoading() {
  return (
    <div aria-label="Loading academic setup" className="space-y-5">
      <div className="h-8 w-64 animate-pulse rounded bg-muted" />
      <div className="h-5 w-full max-w-xl animate-pulse rounded bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            className="h-24 animate-pulse rounded-xl border bg-card"
            key={index}
          />
        ))}
      </div>
    </div>
  )
}
