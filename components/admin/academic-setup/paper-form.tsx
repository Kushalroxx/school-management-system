"use client"

import { useActionState, useState } from "react"

import { createPaperAction } from "@/app/actions/exam"
import { ActionFeedback } from "@/components/admin/academic-setup/action-feedback"
import { Button } from "@/components/ui/button"
import { emptyExamActionState } from "@/lib/validations/exam"

type ExamOption = {
  id: number
  academicYearClassId: number
  className: string
  yearLabel: string
  semester: number
  boardName: string
  yearStartDate: string
  yearEndDate: string
}

type SubjectOption = {
  id: number
  academicYearClassId: number
  code: string
  name: string
  streamName: string | null
}

export function PaperForm({
  exams,
  subjects,
}: {
  exams: ExamOption[]
  subjects: SubjectOption[]
}) {
  const [selectedExamId, setSelectedExamId] = useState("")
  const [selectedSubjectId, setSelectedSubjectId] = useState("")
  const [state, formAction, pending] = useActionState(
    createPaperAction,
    emptyExamActionState
  )
  const selectedExam = exams.find((exam) => String(exam.id) === selectedExamId)
  const examSubjects = subjects.filter(
    (subject) =>
      subject.academicYearClassId === selectedExam?.academicYearClassId
  )

  return (
    <form action={formAction} className="space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">
        Exam
        <select
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          name="examId"
          required
          value={selectedExamId}
          onChange={(event) => {
            setSelectedExamId(event.target.value)
            setSelectedSubjectId("")
          }}
        >
          <option value="">Select an exam</option>
          {exams.map((exam) => (
            <option key={exam.id} value={exam.id}>
              {exam.className} — {exam.yearLabel} · Semester {exam.semester} ·{" "}
              {exam.boardName}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Subject
        <select
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          disabled={!selectedExam || examSubjects.length === 0}
          name="subjectId"
          required
          value={selectedSubjectId}
          onChange={(event) => setSelectedSubjectId(event.target.value)}
        >
          <option value="">Select a subject</option>
          {examSubjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.code} — {subject.name}
              {subject.streamName ? ` (${subject.streamName})` : ""}
            </option>
          ))}
        </select>
        {selectedExam && examSubjects.length === 0 ? (
          <span className="block text-xs font-normal text-muted-foreground">
            Add subjects to this class and year before scheduling papers.
          </span>
        ) : null}
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm font-medium">
          Exam date
          <input
            className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
            disabled={!selectedExam}
            max={selectedExam?.yearEndDate}
            min={selectedExam?.yearStartDate}
            name="examDate"
            required
            type="date"
          />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          Maximum marks
          <input
            className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
            disabled={!selectedExam}
            max={1000}
            min={1}
            name="maxMarks"
            required
            type="number"
          />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          Start time
          <input
            className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
            disabled={!selectedExam}
            name="startTime"
            required
            type="time"
          />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          End time
          <input
            className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
            disabled={!selectedExam}
            name="endTime"
            required
            type="time"
          />
        </label>
      </div>
      <ActionFeedback state={state} />
      {state.warning ? (
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
          {state.warning}
        </p>
      ) : null}
      <Button
        disabled={pending || !selectedExam || examSubjects.length === 0}
        type="submit"
      >
        {pending ? "Adding..." : "Add paper"}
      </Button>
      {exams.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Create a semester exam before adding papers.
        </p>
      ) : null}
    </form>
  )
}
