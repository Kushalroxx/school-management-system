"use client"

import { useActionState, useState } from "react"

import { createFeeStructureAction } from "@/app/actions/fee"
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
type SubjectOption = {
  id: number
  code: string
  name: string
  academicYearClassId: number
  className: string
  yearLabel: string
}

export function FeeStructureForm({
  classes,
  streams,
  subjects,
}: {
  classes: ClassOption[]
  streams: StreamOption[]
  subjects: SubjectOption[]
}) {
  const [selectedOfferingId, setSelectedOfferingId] = useState("")
  const [scope, setScope] = useState<"base" | "stream" | "subject">("base")
  const [state, formAction, pending] = useActionState(
    createFeeStructureAction,
    emptyAcademicActionState
  )
  const offeringStreams = streams.filter(
    (stream) => String(stream.academicYearClassId) === selectedOfferingId
  )
  const offeringSubjects = subjects.filter(
    (subject) => String(subject.academicYearClassId) === selectedOfferingId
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
          onChange={(event) => setSelectedOfferingId(event.target.value)}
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
        Semester
        <input
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          min={1}
          max={12}
          name="semester"
          required
          type="number"
        />
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Fee scope
        <select
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          name="scope"
          value={scope}
          onChange={(event) => {
            const value = event.currentTarget.value
            if (value === "base" || value === "stream" || value === "subject") {
              setScope(value)
            }
          }}
        >
          <option value="base">Base class fee</option>
          <option value="stream">Stream fee</option>
          <option value="subject">Subject fee</option>
        </select>
      </label>
      {scope === "stream" ? (
        <label className="block space-y-1.5 text-sm font-medium">
          Stream
          <select
            className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
            name="streamId"
            required
          >
            <option value="">Select a stream</option>
            {offeringStreams.map((stream) => (
              <option key={stream.id} value={stream.id}>
                {stream.name} — {stream.className}, {stream.yearLabel}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {scope === "subject" ? (
        <label className="block space-y-1.5 text-sm font-medium">
          Subject
          <select
            className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
            name="subjectId"
            required
          >
            <option value="">Select a subject</option>
            {offeringSubjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.code} — {subject.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <p className="text-xs text-muted-foreground">
        Amounts are stored in paise and displayed as INR.
      </p>
      <label className="block space-y-1.5 text-sm font-medium">
        Amount (INR)
        <input
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          inputMode="decimal"
          name="amount"
          placeholder="2500.00"
          required
          type="text"
        />
      </label>
      <ActionFeedback state={state} />
      <Button disabled={pending || classes.length === 0} type="submit">
        {pending ? "Saving..." : "Add semester fee"}
      </Button>
    </form>
  )
}
