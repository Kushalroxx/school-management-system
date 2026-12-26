import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { requireRole } from "@/lib/auth/session"

export default async function TeacherDashboardPage() {
  await requireRole("teacher")

  return (
    <section className="space-y-6">
      <header>
        <p className="text-sm font-medium text-primary">Teaching</p>
        <h1 className="mt-1 text-3xl font-semibold">Teacher dashboard</h1>
        <p className="mt-2 text-muted-foreground">
          Enter marks for your assigned sections and subjects.
        </p>
      </header>

      <div className="rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">Marks entry</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Your account can enter marks for papers in the subjects and sections
          assigned by the school. Only students enrolled in that section who
          chose the subject are listed.
        </p>
        <Link
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          href="/teacher/marks"
        >
          Open marks entry
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </section>
  )
}
