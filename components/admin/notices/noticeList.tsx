"use client"

import { useState } from "react"
import type { NoticeItem } from "@/lib/notices/queries"
import { NoticeCard } from "./noticeCard"

type FilterKey = "all" | "school" | "class_section" | "stream_subject"

type Props = {
  notices: NoticeItem[]
  canDelete?: boolean
}

export function NoticeList({ notices, canDelete = false }: Props) {
  const [filter, setFilter] = useState<FilterKey>("all")

  const filtered = notices.filter((n) => {
    if (filter === "all") return true
    if (filter === "school") return n.targetType === "school"
    if (filter === "class_section") {
      return n.targetType === "class" || n.targetType === "section"
    }
    return n.targetType === "stream" || n.targetType === "subject"
  })

  const tabs: { key: FilterKey; label: string }[] = [
    { key: "all", label: `All (${notices.length})` },
    { key: "school", label: "All School" },
    { key: "class_section", label: "Class & Section" },
    { key: "stream_subject", label: "Stream & Subject" },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-full items-center gap-1 overflow-x-auto rounded-lg border border-border bg-muted/40 p-1 sm:w-auto">
          {tabs.map((tab) => {
            const active = filter === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <p className="text-xs text-muted-foreground">
          Showing {filtered.length} of {notices.length}
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center">
          <p className="text-sm font-medium text-foreground">
            No notices found
          </p>
          <p className="mt-1 max-w-xs text-xs text-muted-foreground">
            {canDelete
              ? "Publish a notice using the composer on the right, or switch filters."
              : "Notices for your class, stream, or subjects will appear here."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((notice) => (
            <NoticeCard key={notice.id} notice={notice} canDelete={canDelete} />
          ))}
        </div>
      )}
    </div>
  )
}