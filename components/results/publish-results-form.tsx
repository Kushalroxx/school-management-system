"use client"

import { useActionState } from "react"

import {
  publishResultsAction,
  type PublishResultsActionState,
} from "@/app/actions/results"
import { Button } from "@/components/ui/button"

const initialPublishResultsState: PublishResultsActionState = {
  message: "",
  success: false,
}

export function PublishResultsForm({
  examId,
  hasPublication,
  changedSincePublication,
  disabled = false,
}: {
  examId: number
  hasPublication: boolean
  changedSincePublication: boolean
  disabled?: boolean
}) {
  const [state, formAction, pending] = useActionState(
    publishResultsAction,
    initialPublishResultsState
  )

  return (
    <form action={formAction} className="space-y-3">
      <input name="examId" type="hidden" value={examId} />
      <Button disabled={pending || disabled} type="submit">
        {pending
          ? "Publishing..."
          : !hasPublication
            ? "Publish results"
            : changedSincePublication
              ? "Publish again"
              : "Republish results"}
      </Button>
      {state.message ? (
        <p
          aria-live="polite"
          className={
            state.success
              ? "text-sm font-medium text-primary"
              : "text-sm font-medium text-destructive"
          }
        >
          {state.message}
        </p>
      ) : null}
    </form>
  )
}
