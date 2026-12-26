import Link from "next/link"
import {
  BookOpenCheck,
  BookOpenText,
  CalendarDays,
  ClipboardList,
  CircleDollarSign,
  GraduationCap,
  Layers3,
  ListChecks,
  Users,
} from "lucide-react"

import { getAcademicYears } from "@/lib/services/academic"

const setupAreas = [
  { href: "academic-years", label: "Academic years", icon: CalendarDays },
  { href: "classes", label: "Classes", icon: GraduationCap },
  { href: "sections", label: "Sections and seat limits", icon: Layers3 },
  { href: "streams", label: "Streams", icon: BookOpenCheck },
  { href: "subjects", label: "Subjects", icon: BookOpenText },
  { href: "board-rules", label: "Board rules", icon: ListChecks },
  { href: "fees", label: "Semester fees", icon: CircleDollarSign },
  { href: "teachers", label: "Teacher accounts", icon: Users },
  { href: "assignments", label: "Teaching assignments", icon: BookOpenCheck },
  { href: "exams", label: "Exams and papers", icon: ClipboardList },
]

export default async function AcademicSetupPage() {
  const years = await getAcademicYears()
  const activeYear = years.find((year) => year.isActive)

  return (
    <section className="space-y-8">
      <header>
        <p className="text-sm font-medium text-primary">Administration</p>
        <h1 className="mt-1 text-3xl font-semibold">Academic setup</h1>
        <p className="mt-2 max-w-3xl text-muted-foreground">
          Configure the school year, classes, sections, subject offerings, board
          requirements, fees and teaching assignments.
        </p>
        <div className="mt-4 rounded-lg border bg-card px-4 py-3 text-sm">
          Active academic year:{" "}
          <span className="font-semibold">
            {activeYear?.label ?? "Not set"}
          </span>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {setupAreas.map(({ href, label, icon: Icon }) => (
          <Link
            className="flex min-h-24 items-center gap-3 rounded-xl border bg-card p-5 transition-colors hover:bg-muted/40"
            href={`/admin/academic-setup/${href}`}
            key={href}
          >
            <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
            <span className="font-medium">{label}</span>
          </Link>
        ))}
      </div>

      <p className="text-sm text-muted-foreground">
        Lists are limited to the latest 200 records per setup page. Existing
        records are retained; this workflow does not delete configured data.
      </p>
    </section>
  )
}
