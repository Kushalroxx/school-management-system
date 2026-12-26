import Link from "next/link"
import {
  BookOpenCheck,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  Users,
} from "lucide-react"

import type { UserRole } from "@/lib/auth/permissions"

const adminLinks = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  {
    href: "/admin/academic-setup",
    label: "Academic setup",
    icon: CalendarDays,
  },
  { href: "/admin/academic-setup/teachers", label: "Teachers", icon: Users },
  {
    href: "/admin/academic-setup/assignments",
    label: "Assignments",
    icon: BookOpenCheck,
  },
  {
    href: "/admin/academic-setup/exams",
    label: "Exams",
    icon: ClipboardList,
  },
]

export function Sidebar({ role }: { role: UserRole }) {
  const links = role === "admin" ? adminLinks : []

  return (
    <aside className="border-b bg-card p-4 lg:min-h-svh lg:w-64 lg:border-r lg:border-b-0">
      <Link className="text-lg font-semibold" href="/dashboard">
        School Manager
      </Link>
      <nav
        aria-label="Main navigation"
        className="mt-5 flex gap-2 overflow-x-auto lg:flex-col"
      >
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            href={href}
            key={href}
          >
            <Icon aria-hidden="true" className="size-4" />
            {label}
          </Link>
        ))}
      </nav>
    </aside>
  )
}
