import {
  FileClock,
  GraduationCap,
  IndianRupee,
  Megaphone,
  Users,
  Wallet,
} from "lucide-react"

import { formatInr } from "@/lib/studentLifecycle/format"

type Props = {
  stats: {
    enrolledStudents: number
    totalSeats: number
    pendingApplications: number
    changesNeededApplications: number
    totalTeachers: number
    activeAssignments: number
    publishedNotices: number
    feesCollectedPaise: number
    feesDuePaise: number
  }
}

export function DashboardStats({ stats }: Props) {
  const fillRate =
    stats.totalSeats > 0
      ? Math.round((stats.enrolledStudents / stats.totalSeats) * 100)
      : 0

  const cards = [
    {
      label: "Enrolled Students",
      value: stats.enrolledStudents,
      sub: `${stats.totalSeats} total seats (${fillRate}% filled)`,
      icon: GraduationCap,
    },
    {
      label: "Pending Applications",
      value: stats.pendingApplications,
      sub: `${stats.changesNeededApplications} waiting on changes`,
      icon: FileClock,
    },
    {
      label: "Teachers",
      value: stats.totalTeachers,
      sub: `${stats.activeAssignments} section-subject assignments`,
      icon: Users,
    },
    {
      label: "Published Notices",
      value: stats.publishedNotices,
      sub: "Active academic year",
      icon: Megaphone,
    },
    {
      label: "Fees Collected",
      value: formatInr(stats.feesCollectedPaise),
      sub: "Payments received",
      icon: IndianRupee,
    },
    {
      label: "Fees Due",
      value: formatInr(stats.feesDuePaise),
      sub: "Outstanding balance",
      icon: Wallet,
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <div
            key={card.label}
            className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                {card.label}
              </p>
              <Icon className="size-4 text-primary" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight">
              {card.value}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{card.sub}</p>
          </div>
        )
      })}
    </div>
  )
}