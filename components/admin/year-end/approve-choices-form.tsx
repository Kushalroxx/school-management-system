"use client"

import { useActionState } from "react"

import { approvePromotionChoicesAction } from "@/app/actions/year-end"
import { Button } from "@/components/ui/button"
import {
  emptyYearEndActionState,
  type YearEndActionState,
} from "@/lib/validations/year-end"

export function ApproveChoicesForm({
  promotionId,
  hasIssues = false,
}: {
  promotionId: number
  hasIssues?: boolean
}) {
  const [state, formAction, pending] = useActionState<
    YearEndActionState,
    FormData
  >(approvePromotionChoicesAction, emptyYearEndActionState)

  return (
    <form action={formAction} className="space-y-2">
      <input name="promotionId" type="hidden" value={promotionId} />
      {hasIssues ? (
        <p className="text-[11px] text-amber-800 dark:text-amber-300">
          Check the warnings on the left before approving.
        </p>
      ) : null}
      <Button className="w-full" disabled={pending} size="sm" type="submit">
        {pending ? "Approving..." : "Approve choices"}
      </Button>
      {state.message ? (
        <p
          aria-live="polite"
          className={
            state.success
              ? "text-xs font-medium text-primary"
              : "text-xs font-medium text-destructive"
          }
        >
          {state.message}
        </p>
      ) : null}
    </form>
  )
}