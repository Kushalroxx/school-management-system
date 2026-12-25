"use client"

import { useActionState } from "react"

import { createStreamAction } from "@/app/actions/class"
import { ActionFeedback } from "@/components/admin/academic-setup/action-feedback"
import { Button } from "@/components/ui/button"
import { emptyAcademicActionState } from "@/lib/validations/academic"

type ClassOption = {
  id: number
  name: string
  yearLabel: string
}

export function StreamForm({ classes }: { classes: ClassOption[] }) {
  const [state, formAction, pending] = useActionState(
    createStreamAction,
    emptyAcademicActionState
  )

  return (
    <form action={formAction} className="space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">
        Class
        <select
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          name="academicYearClassId"
          required
        >
          <option value="">Select a class</option>
          {classes.map((schoolClass) => (
            <option key={schoolClass.id} value={schoolClass.id}>
              {schoolClass.name} — {schoolClass.yearLabel}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Stream name
        <input
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          maxLength={80}
          name="name"
          placeholder="Science"
          required
        />
      </label>
      <ActionFeedback state={state} />
      <Button disabled={pending || classes.length === 0} type="submit">
        {pending ? "Creating..." : "Create stream"}
      </Button>
      {classes.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Include a stream-enabled class in an academic year before adding
          streams.
        </p>
      ) : null}
    </form>
  )
}
