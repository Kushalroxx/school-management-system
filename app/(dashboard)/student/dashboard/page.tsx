import Link from "next/link"

import { requireRole } from "@/lib/auth/session"

export default async function StudentDashboardPage() {
  const user = await requireRole("student")
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-6">
      <p className="text-sm font-medium text-primary">
        Welcome, {user.name ?? "student"}
      </p>
      <h1 className="text-2xl font-semibold">Student dashboard</h1>
      <p className="text-muted-foreground">
        View admission progress, school feedback and placement details in the
        applicant portal.
      </p>
      <Link
        className="inline-flex h-9 items-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground"
        href="/admissions"
      >
        Open admissions
      </Link>
    </main>
  )
}
