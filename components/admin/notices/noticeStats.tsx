import type { NoticeItem } from "@/lib/notices/queries"

type Props = {
  notices: NoticeItem[]
  academicYearLabel: string
}

export function NoticeStats({ notices, academicYearLabel }: Props) {
  const total = notices.length
  const schoolCount = notices.filter((n) => n.targetType === "school").length
  const classSectionCount = notices.filter(
    (n) => n.targetType === "class" || n.targetType === "section"
  ).length
  const streamSubjectCount = notices.filter(
    (n) => n.targetType === "stream" || n.targetType === "subject"
  ).length

  const stats = [
    {
      label: "PUBLISHED",
      value: total,
      sub: `AY ${academicYearLabel} total`,
      accent: "text-foreground",
    },
    {
      label: "ALL SCHOOL",
      value: schoolCount,
      sub: "School-wide broadcasts",
      accent: "text-primary",
    },
    {
      label: "CLASS & SECTION",
      value: classSectionCount,
      sub: "Targeted by class",
      accent: "text-foreground",
    },
    {
      label: "STREAM & SUBJECT",
      value: streamSubjectCount,
      sub: "Scoped groups",
      accent: "text-foreground",
    },
  ]

  return (
    <section className="grid grid-cols-2 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-xs sm:grid-cols-4 sm:divide-x sm:divide-y-0">
      {stats.map((stat) => (
        <div key={stat.label} className="p-4 sm:p-5">
          <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            {stat.label}
          </p>
          <p className={`mt-1.5 text-2xl font-bold tracking-tight ${stat.accent}`}>
            {stat.value}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">{stat.sub}</p>
        </div>
      ))}
    </section>
  )
}