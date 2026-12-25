"use client"

import { useActionState } from "react"
import { useState } from "react"

import { createSubjectAction } from "@/app/actions/subject"
import { ActionFeedback } from "@/components/admin/academic-setup/action-feedback"
import { Button } from "@/components/ui/button"
import { emptyAcademicActionState } from "@/lib/validations/academic"

type ClassOption = { id: number; name: string; yearLabel: string }
type StreamOption = {
  id: number
  name: string
  academicYearClassId: number
  className: string
  yearLabel: string
}

export function SubjectForm({
  classes,
  streams,
}: {
  classes: ClassOption[]
  streams: StreamOption[]
}) {
  const [selectedOfferingId, setSelectedOfferingId] = useState("")
  const [selectedStreamId, setSelectedStreamId] = useState("")
  const [state, formAction, pending] = useActionState(
    createSubjectAction,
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
          value={selectedOfferingId}
          onChange={(event) => {
            setSelectedOfferingId(event.target.value)
            setSelectedStreamId("")
          }}
        >
          <option value="">Select a class offering</option>
          {classes.map((schoolClass) => (
            <option key={schoolClass.id} value={schoolClass.id}>
              {schoolClass.name} — {schoolClass.yearLabel}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Stream (optional)
        <select
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          name="streamId"
          value={selectedStreamId}
          onChange={(event) => setSelectedStreamId(event.target.value)}
        >
          <option value="">All streams / no stream</option>
          {streams
            .filter(
              (stream) =>
                String(stream.academicYearClassId) === selectedOfferingId
            )
            .map((stream) => (
              <option key={stream.id} value={stream.id}>
                {stream.name} — {stream.className}, {stream.yearLabel}
              </option>
            ))}
        </select>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm font-medium">
          Subject code
          <input
            className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
            maxLength={20}
            name="code"
            placeholder="MATH"
            required
          />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          Subject name
          <input
            className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
            maxLength={80}
            name="name"
            placeholder="Mathematics"
            required
          />
        </label>
      </div>
      <label className="block space-y-1.5 text-sm font-medium">
        Category
        <select
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          name="category"
          required
        >
          <option value="">Select a category</option>
          <option value="language">Language</option>
          <option value="compulsory">Compulsory</option>
          <option value="elective">Elective</option>
          <option value="additional">Additional</option>
        </select>
      </label>
      <ActionFeedback state={state} />
      <Button disabled={pending || classes.length === 0} type="submit">
        {pending ? "Saving..." : "Add subject"}
      </Button>
      {classes.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Include a class in an academic year before adding subjects.
        </p>
      ) : null}
    </form>
  )
}
