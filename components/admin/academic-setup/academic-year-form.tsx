"use client"

import { useActionState } from "react"

import { createAcademicYearAction } from "@/app/actions/academic-year"
import { ActionFeedback } from "@/components/admin/academic-setup/action-feedback"
import { Button } from "@/components/ui/button"
import { emptyAcademicActionState } from "@/lib/validations/academic"

export function AcademicYearForm() {
  const [state, formAction, pending] = useActionState(
    createAcademicYearAction,
    emptyAcademicActionState
  )

  return (
    <form action={formAction} className="space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">
        Academic year label
        <input
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          maxLength={20}
          name="label"
          placeholder="2026-2027"
          required
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm font-medium">
          Start date
          <input
            className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
            name="startDate"
            required
            type="date"
          />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          End date
          <input
            className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
            name="endDate"
            required
            type="date"
          />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          className="size-4 accent-primary"
          name="isActive"
          type="checkbox"
        />
        Make this the active academic year
      </label>
      <ActionFeedback state={state} />
      <Button disabled={pending} type="submit">
        {pending ? "Creating..." : "Create academic year"}
      </Button>
    </form>
  )
}
