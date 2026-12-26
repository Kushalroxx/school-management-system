import { Header } from "@/components/dashboard/header"
import { Sidebar } from "@/components/dashboard/sidebar"
import { requireRole } from "@/lib/auth/session"

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await requireRole("student")

  return (
    <div className="min-h-svh bg-background lg:flex">
      <Sidebar role="student" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header name={user.name ?? "Student"} role="student" />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  )
}