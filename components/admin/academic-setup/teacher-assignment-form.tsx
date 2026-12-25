"use client"

import { useActionState } from "react"
import { useState } from "react"

import { createTeacherAssignmentAction } from "@/app/actions/teacher"
import { ActionFeedback } from "@/components/admin/academic-setup/action-feedback"
import { Button } from "@/components/ui/button"
import { emptyAcademicActionState } from "@/lib/validations/academic"

type TeacherOption = { id: number; name: string; employeeCode: string }
type SectionOption = {
  id: number
  name: string
  className: string
  yearLabel: string
  academicYearClassId: number
}
type SubjectOption = {
  id: number
  name: string
  code: string
  className: string
  yearLabel: string
  academicYearClassId: number
}

export function TeacherAssignmentForm({
  teachers,
  sections,
  subjects,
}: {
  teachers: TeacherOption[]
  sections: SectionOption[]
  subjects: SubjectOption[]
}) {
  const [selectedSectionId, setSelectedSectionId] = useState("")
  const [selectedSubjectId, setSelectedSubjectId] = useState("")
  const [state, formAction, pending] = useActionState(
    createTeacherAssignmentAction,
    emptyAcademicActionState
  )

  return (
    <form action={formAction} className="space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">
        Teacher
        <select
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          name="teacherId"
          required
        >
          <option value="">Select a teacher</option>
          {teachers.map((teacher) => (
            <option key={teacher.id} value={teacher.id}>
              {teacher.name} ({teacher.employeeCode})
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Section
        <select
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          name="sectionId"
          required
          value={selectedSectionId}
          onChange={(event) => {
            setSelectedSectionId(event.target.value)
            setSelectedSubjectId("")
          }}
        >
          <option value="">Select a section</option>
          {sections.map((section) => (
            <option key={section.id} value={section.id}>
              {section.className} — {section.name}, {section.yearLabel}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Subject
        <select
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          name="subjectId"
          required
          value={selectedSubjectId}
          onChange={(event) => setSelectedSubjectId(event.target.value)}
        >
          <option value="">Select a subject</option>
          {subjects
            .filter((subject) => {
              const selectedSection = sections.find(
                (section) => String(section.id) === selectedSectionId
              )
              return (
                selectedSection?.academicYearClassId ===
                subject.academicYearClassId
              )
            })
            .map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.code} — {subject.name} ({subject.className},{" "}
                {subject.yearLabel})
              </option>
            ))}
        </select>
      </label>
      <p className="text-xs text-muted-foreground">
        The selected subject must be offered to the section&apos;s class.
      </p>
      <ActionFeedback state={state} />
      <Button
        disabled={
          pending ||
          teachers.length === 0 ||
          sections.length === 0 ||
          subjects.length === 0
        }
        type="submit"
      >
        {pending ? "Assigning..." : "Assign teacher"}
      </Button>
    </form>
  )
}
