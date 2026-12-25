"use client"

import { useActionState } from "react"

import { addClassToAcademicYearAction } from "@/app/actions/class"
import { ActionFeedback } from "@/components/admin/academic-setup/action-feedback"
import { Button } from "@/components/ui/button"
import { emptyAcademicActionState } from "@/lib/validations/academic"

type YearOption = { id: number; label: string; isActive: boolean }
type ClassOption = { id: number; name: string }

export function ClassOfferingForm({
  years,
  classes,
}: {
  years: YearOption[]
  classes: ClassOption[]
}) {
  const [state, formAction, pending] = useActionState(
    addClassToAcademicYearAction,
    emptyAcademicActionState
  )

  return (
    <form action={formAction} className="space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">
        Academic year
        <select
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          name="academicYearId"
          required
        >
          <option value="">Select a year</option>
          {years.map((year) => (
            <option key={year.id} value={year.id}>
              {year.label}
              {year.isActive ? " (active)" : ""}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Class
        <select
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          name="classId"
          required
        >
          <option value="">Select a class</option>
          {classes.map((schoolClass) => (
            <option key={schoolClass.id} value={schoolClass.id}>
              {schoolClass.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input
          className="size-4 accent-primary"
          name="streamsEnabled"
          type="checkbox"
        />
        Streams are offered for this class in this academic year
      </label>
      <ActionFeedback state={state} />
      <Button
        disabled={pending || years.length === 0 || classes.length === 0}
        type="submit"
      >
        {pending ? "Adding..." : "Offer class this year"}
      </Button>
      {years.length === 0 || classes.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Create an academic year and a class before linking them.
        </p>
      ) : null}
    </form>
  )
}
