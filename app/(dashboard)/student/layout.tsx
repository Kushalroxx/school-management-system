import Link from "next/link"
import { Header } from "@/components/dashboard/header"
import { Sidebar } from "@/components/dashboard/sidebar"
import { requireRole } from "@/lib/auth/session"
import {
  formatInr,
  formatStatusDate,
  getStatusLabel,
} from "@/lib/studentLifecycle/format"
import { getStudentLifecycleBannerData } from "@/lib/studentLifecycle/queries"

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await requireRole("student")
  const lifecycle = await getStudentLifecycleBannerData(user.id)

  return (
    <div className="min-h-svh bg-background lg:flex">
      <Sidebar role="student" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header name={user.name ?? "Student"} role="student" />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {lifecycle && lifecycle.status !== "active" ? (
            <aside
              aria-label="Student account status"
              className="mb-6 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm"
            >
              <p className="font-semibold">
                Account status: {getStatusLabel(lifecycle.status)}
              </p>
              <p className="mt-1 text-muted-foreground">
                Effective {formatStatusDate(lifecycle.statusChangedAt)}. Your
                academic history, published results, receipts, and balances
                remain available; new admission and progression submissions
                are unavailable.
              </p>
              {lifecycle.balancePaise > 0 ? (
                <p className="mt-2 font-medium text-destructive">
                  Outstanding balance: {formatInr(lifecycle.balancePaise)}.{" "}
                  <Link
                    className="underline underline-offset-2"
                    href="/student/fees"
                  >
                    Review dues and receipts
                  </Link>
                </p>
              ) : null}
            </aside>
          ) : null}
          {children}
        </main>
      </div>
    </div>
  )
}