"use client"

import { useActionState } from "react"

import { saveBoardRuleAction } from "@/app/actions/subject"
import { ActionFeedback } from "@/components/admin/academic-setup/action-feedback"
import { Button } from "@/components/ui/button"
import { emptyAcademicActionState } from "@/lib/validations/academic"

type ClassOption = { id: number; name: string; yearLabel: string }

export function BoardRuleForm({ classes }: { classes: ClassOption[] }) {
  const [state, formAction, pending] = useActionState(
    saveBoardRuleAction,
    emptyAcademicActionState
  )

  return (
    <form action={formAction} className="space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">
        Class and academic year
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
        Board name
        <input
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          maxLength={80}
          name="boardName"
          placeholder="Enter the applicable board"
          required
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField
          label="Semesters in year"
          max={12}
          min={1}
          name="semesterCount"
        />
        <NumberField
          label="Pass percentage"
          max={100}
          min={1}
          name="passPercentage"
        />
        <NumberField
          label="Minimum language subjects"
          max={20}
          min={0}
          name="minimumLanguages"
        />
        <NumberField
          label="Minimum compulsory subjects"
          max={20}
          min={0}
          name="minimumCompulsory"
        />
        <NumberField
          label="Minimum elective subjects"
          max={20}
          min={0}
          name="minimumElectives"
        />
      </div>
      <label className="block space-y-1.5 text-sm font-medium">
        Subject combination policy notes
        <textarea
          className="min-h-24 w-full rounded-lg border bg-background px-3 py-2 font-normal"
          maxLength={2000}
          name="combinationNotes"
          placeholder="Record the board's subject combination policy for reference."
        />
      </label>
      <p className="text-xs text-muted-foreground">
        Semester and subject-count limits are stored as setup values.
        Combination notes are reference-only; the application does not
        automatically evaluate board subject combinations.
      </p>
      <ActionFeedback state={state} />
      <Button disabled={pending || classes.length === 0} type="submit">
        {pending ? "Saving..." : "Save board settings"}
      </Button>
    </form>
  )
}

function NumberField({
  label,
  name,
  min,
  max,
}: {
  label: string
  name: string
  min: number
  max: number
}) {
  return (
    <label className="block space-y-1.5 text-sm font-medium">
      {label}
      <input
        className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
        max={max}
        min={min}
        name={name}
        required
        type="number"
      />
    </label>
  )
}
