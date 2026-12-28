"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  BookOpenCheck,
  BookUser,
  CalendarCheck,
  CalendarDays,
  CircleDollarSign,
  ClipboardCheck,
  ClipboardList,
  FileCheck2,
  GraduationCap,
  History,
  IdCard,
  LayoutDashboard,
  Megaphone,
  RefreshCw,
  Users,
} from "lucide-react"

import type { UserRole } from "@/lib/auth/permissions"

const adminLinks = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/admissions", label: "Admissions", icon: FileCheck2 },
  { href: "/admin/fees", label: "Fees & receipts", icon: CircleDollarSign },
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
  { href: "/admin/admit-cards", label: "Admit cards", icon: IdCard },
  { href: "/admin/attendance", label: "Attendance", icon: CalendarCheck },
  { href: "/admin/marks", label: "Marks", icon: ClipboardCheck },
  { href: "/admin/results", label: "Results", icon: GraduationCap },
  { href: "/admin/year-end", label: "Year end", icon: RefreshCw },
  { href: "/admin/notices", label: "Notices", icon: Megaphone },
  { href: "/admin/student-lifecycle", label: "Students", icon: BookUser },
]

const studentLinks = [
  { href: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/student/admissions", label: "Admissions", icon: FileCheck2 },
  { href: "/student/attendance", label: "Attendance", icon: CalendarCheck },
  { href: "/student/fees", label: "Fees & receipts", icon: CircleDollarSign },
  { href: "/student/exams", label: "Exams", icon: ClipboardList },
  { href: "/student/admit-cards", label: "Admit cards", icon: IdCard },
  { href: "/student/results", label: "Results", icon: GraduationCap },
  { href: "/student/progression", label: "Progression", icon: History },
  { href: "/student/notices", label: "Notices", icon: Megaphone },
]

const teacherLinks = [
  { href: "/teacher/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/teacher/attendance", label: "Attendance", icon: CalendarCheck },
  { href: "/teacher/marks", label: "Marks", icon: ClipboardCheck },
]

export function Sidebar({ role }: { role: UserRole }) {
  const pathname = usePathname()
  const links =
    role === "admin"
      ? adminLinks
      : role === "student"
        ? studentLinks
        : teacherLinks

  const activeHref = links
    .filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href

  return (
    <aside className="border-b bg-card p-4 lg:sticky lg:top-0 lg:h-svh lg:w-64 lg:shrink-0 lg:overflow-y-auto lg:border-r lg:border-b-0 print:hidden">
      <Link className="text-lg font-semibold text-foreground" href="/dashboard">
        School Manager
      </Link>
      <nav
        aria-label="Main navigation"
        className="mt-4 flex gap-1.5 overflow-x-auto pb-1 lg:mt-6 lg:flex-col lg:pb-0"
      >
        {links.map(({ href, label, icon: Icon }) => {
          const isActive = href === activeHref

          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon aria-hidden="true" className="size-4" />
              {label}
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}