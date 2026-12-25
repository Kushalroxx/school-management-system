"use client"

import { useActionState } from "react"

import { createClassAction } from "@/app/actions/class"
import { ActionFeedback } from "@/components/admin/academic-setup/action-feedback"
import { Button } from "@/components/ui/button"
import { emptyAcademicActionState } from "@/lib/validations/academic"

export function ClassForm() {
  const [state, formAction, pending] = useActionState(
    createClassAction,
    emptyAcademicActionState
  )

  return (
    <form action={formAction} className="space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">
        Class name
        <input
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          maxLength={80}
          name="name"
          placeholder="Class 11"
          required
        />
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Display order
        <input
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          min={1}
          max={999}
          name="sortOrder"
          required
          type="number"
        />
      </label>
      <ActionFeedback state={state} />
      <Button disabled={pending} type="submit">
        {pending ? "Creating..." : "Create class"}
      </Button>
    </form>
  )
}
