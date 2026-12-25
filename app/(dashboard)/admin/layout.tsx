import type { ReactNode } from "react"

import { Header } from "@/components/dashboard/header"
import { Sidebar } from "@/components/dashboard/sidebar"
import { requireRole } from "@/lib/auth/session"

export default async function AdminLayout({
  children,
}: {
  children: ReactNode
}) {
  const user = await requireRole("admin")

  return (
    <div className="min-h-svh lg:flex">
      <Sidebar role={user.role} />
      <div className="min-w-0 flex-1">
        <Header
          name={user.name ?? user.email ?? "Administrator"}
          role={user.role}
        />
        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}
