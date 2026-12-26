import type { ReactNode } from "react"

import { Header } from "@/components/dashboard/header"
import { Sidebar } from "@/components/dashboard/sidebar"
import { requireRole } from "@/lib/auth/session"

export default async function TeacherLayout({
  children,
}: {
  children: ReactNode
}) {
  const user = await requireRole("teacher")

  return (
    <div className="min-h-svh bg-background lg:flex">
      <Sidebar role="teacher" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header name={user.name ?? "Teacher"} role="teacher" />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  )
}
