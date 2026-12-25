import Link from "next/link"
import { ArrowRight, CalendarDays } from "lucide-react"

export default function AdminDashboardPage() {
  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-medium text-primary">Administration</p>
        <h1 className="mt-1 text-3xl font-semibold">Dashboard</h1>
        <p className="mt-2 text-muted-foreground">
          Start by setting up the academic year and its offerings.
        </p>
      </div>
      <Link
        className="flex max-w-xl items-center justify-between gap-4 rounded-xl border bg-card p-5 transition-colors hover:bg-muted/40"
        href="/admin/academic-setup"
      >
        <span className="flex items-center gap-3">
          <CalendarDays aria-hidden="true" className="size-5 text-primary" />
          <span>
            <span className="block font-medium">Academic year setup</span>
            <span className="mt-1 block text-sm text-muted-foreground">
              Configure years, classes, subjects, fees and teachers.
            </span>
          </span>
        </span>
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </section>
  )
}
