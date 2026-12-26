"use client"

import { useTransition } from "react"
import { deleteNoticeAction } from "@/app/actions/notices"
import type { NoticeItem } from "@/lib/notices/queries"

type Props = {
  notice: NoticeItem
  canDelete?: boolean
}

export function NoticeCard({ notice, canDelete = false }: Props) {
  const [isPending, startTransition] = useTransition()

  function handleDelete() {
    startTransition(async () => {
      await deleteNoticeAction(notice.id)
    })
  }

  const badgeTone =
    notice.targetType === "school"
      ? "bg-muted text-foreground"
      : "bg-primary/10 text-primary"

  return (
    <article className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs transition-colors hover:border-border/80">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center rounded-md px-2.5 py-0.5 font-medium ${badgeTone}`}
          >
            {notice.targetLabel}
          </span>
          <span className="text-muted-foreground">
            Posted by{" "}
            <span className="font-medium text-foreground">
              {notice.authorName}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-3">
          <time className="text-xs text-muted-foreground">
            {new Date(notice.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </time>

          {canDelete && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={isPending}
              className="rounded-md px-2 py-0.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
            >
              {isPending ? "Deleting..." : "Delete"}
            </button>
          )}
        </div>
      </div>

      <h3 className="mt-3 text-base font-semibold leading-snug text-foreground">
        {notice.title}
      </h3>

      <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
        {notice.body}
      </p>
    </article>
  )
}