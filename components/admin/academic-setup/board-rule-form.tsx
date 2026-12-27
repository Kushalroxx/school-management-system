"use client"

import { useState, useActionState } from "react"
import { Trash2 } from "lucide-react"

import { saveBoardRuleAction } from "@/app/actions/subject"
import { ActionFeedback } from "@/components/admin/academic-setup/action-feedback"
import { Button } from "@/components/ui/button"
import { DEFAULT_GRADE_SCALE, type GradeBand } from "@/lib/grading"
import { emptyAcademicActionState } from "@/lib/validations/academic"

type ClassOption = { id: number; name: string; yearLabel: string }

export type BoardRuleFormRule = {
  academicYearClassId: number
  boardName: string
  semesterCount: number
  minimumLanguages: number
  minimumCompulsory: number
  minimumElectives: number
  passPercentage: number
  combinationNotes: string
  gradeScale: GradeBand[]
}

function cloneGradeScale(scale: GradeBand[]) {
  return scale.map((band) => ({ ...band }))
}

export function BoardRuleForm({
  classes,
  rules,
}: {
  classes: ClassOption[]
  rules: BoardRuleFormRule[]
}) {
  const [state, formAction, pending] = useActionState(
    saveBoardRuleAction,
    emptyAcademicActionState
  )
  const [selectedClassId, setSelectedClassId] = useState("")
  const selectedRule = rules.find(
    (rule) => String(rule.academicYearClassId) === selectedClassId
  )
  const [gradeScale, setGradeScale] = useState<GradeBand[]>(() =>
    cloneGradeScale(DEFAULT_GRADE_SCALE)
  )

  function handleClassChange(value: string) {
    setSelectedClassId(value)
    const rule = rules.find(
      (candidate) => String(candidate.academicYearClassId) === value
    )
    setGradeScale(
      rule ? cloneGradeScale(rule.gradeScale) : cloneGradeScale(DEFAULT_GRADE_SCALE)
    )
  }

  function updateBand(
    index: number,
    field: "grade" | "minPercentage",
    value: string
  ) {
    setGradeScale((current) =>
      current.map((band, bandIndex) => {
        if (bandIndex !== index) return band
        return field === "grade"
          ? { ...band, grade: value }
          : { ...band, minPercentage: Number(value) }
      })
    )
  }

  function addBand() {
    setGradeScale((current) => [
      ...current,
      { grade: "", minPercentage: 0 },
    ])
  }

  function removeBand(index: number) {
    setGradeScale((current) =>
      current.length <= 1
        ? current
        : current.filter((_, bandIndex) => bandIndex !== index)
    )
  }

  return (
    <form action={formAction} className="space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">
        Class and academic year
        <select
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          name="academicYearClassId"
          onChange={(event) => handleClassChange(event.target.value)}
          required
          value={selectedClassId}
        >
          <option value="">Select a class</option>
          {classes.map((schoolClass) => (
            <option key={schoolClass.id} value={schoolClass.id}>
              {schoolClass.name} — {schoolClass.yearLabel}
            </option>
          ))}
        </select>
      </label>
      <div className="space-y-4" key={selectedClassId || "new"}>
        <label className="block space-y-1.5 text-sm font-medium">
          Board name
          <input
            className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
            defaultValue={selectedRule?.boardName ?? ""}
            maxLength={80}
            name="boardName"
            placeholder="Enter the applicable board"
            required
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField
            defaultValue={selectedRule?.semesterCount}
            label="Semesters in year"
            max={12}
            min={1}
            name="semesterCount"
          />
          <NumberField
            defaultValue={selectedRule?.passPercentage}
            label="Pass percentage"
            max={100}
            min={1}
            name="passPercentage"
          />
          <NumberField
            defaultValue={selectedRule?.minimumLanguages}
            label="Minimum language subjects"
            max={20}
            min={0}
            name="minimumLanguages"
          />
          <NumberField
            defaultValue={selectedRule?.minimumCompulsory}
            label="Minimum compulsory subjects"
            max={20}
            min={0}
            name="minimumCompulsory"
          />
          <NumberField
            defaultValue={selectedRule?.minimumElectives}
            label="Minimum elective subjects"
            max={20}
            min={0}
            name="minimumElectives"
          />
        </div>
        <fieldset className="space-y-3 rounded-lg border bg-muted/20 p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <legend className="text-sm font-medium">Grade scale</legend>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Minimum percentage needed for each grade. Failed results always
                show F. The lowest band must start at 0%.
              </p>
            </div>
            <Button
              onClick={() => setGradeScale(cloneGradeScale(DEFAULT_GRADE_SCALE))}
              size="xs"
              type="button"
              variant="ghost"
            >
              Reset defaults
            </Button>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2rem] gap-2 px-1 text-xs font-medium text-muted-foreground">
            <span>Grade label</span>
            <span>Minimum %</span>
            <span className="sr-only">Remove</span>
          </div>
          <div className="space-y-2">
            {gradeScale.map((band, index) => (
              <div
                className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2rem] items-center gap-2"
                key={index}
              >
                <input
                  aria-label={`Grade label ${index + 1}`}
                  className="h-9 w-full rounded-lg border bg-background px-3 text-sm"
                  maxLength={10}
                  name="gradeLabel"
                  onChange={(event) =>
                    updateBand(index, "grade", event.target.value)
                  }
                  placeholder="e.g. A+"
                  required
                  value={band.grade}
                />
                <input
                  aria-label={`Minimum percentage for grade ${index + 1}`}
                  className="h-9 w-full rounded-lg border bg-background px-3 text-sm"
                  max={100}
                  min={0}
                  name="gradeMinPercentage"
                  onChange={(event) =>
                    updateBand(index, "minPercentage", event.target.value)
                  }
                  required
                  type="number"
                  value={band.minPercentage}
                />
                <Button
                  aria-label={`Remove grade band ${index + 1}`}
                  disabled={gradeScale.length <= 1}
                  onClick={() => removeBand(index)}
                  size="icon-sm"
                  type="button"
                  variant="ghost"
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            ))}
          </div>
          <Button onClick={addBand} size="xs" type="button" variant="outline">
            Add grade band
          </Button>
        </fieldset>
        <label className="block space-y-1.5 text-sm font-medium">
          Subject combination policy notes
          <textarea
            className="min-h-24 w-full rounded-lg border bg-background px-3 py-2 font-normal"
            defaultValue={selectedRule?.combinationNotes ?? ""}
            maxLength={2000}
            name="combinationNotes"
            placeholder="Record the board's subject combination policy for reference."
          />
        </label>
      </div>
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
  defaultValue,
}: {
  label: string
  name: string
  min: number
  max: number
  defaultValue?: number
}) {
  return (
    <label className="block space-y-1.5 text-sm font-medium">
      {label}
      <input
        className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
        defaultValue={defaultValue}
        max={max}
        min={min}
        name={name}
        required
        type="number"
      />
    </label>
  )
}
