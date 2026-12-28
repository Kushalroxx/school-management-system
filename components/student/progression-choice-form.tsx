"use client"

import { useActionState } from "react"

import { saveProgressionChoicesAction } from "@/app/actions/year-end"
import { Button } from "@/components/ui/button"
import {
  emptyYearEndActionState,
  type YearEndActionState,
} from "@/lib/validations/year-end"

export function ProgressionChoiceForm({
  promotionId,
  streamsEnabled,
  streams,
  subjects,
  boardRules,
  targetStreamId,
  selectedSubjectIds,
  issues,
}: {
  promotionId: number
  streamsEnabled: boolean
  streams: Array<{ id: number; name: string }>
  subjects: Array<{
    id: number
    code: string
    name: string
    category: "language" | "compulsory" | "elective" | "additional"
    streamId: number | null
  }>
  boardRules: {
    minimumLanguages: number
    minimumCompulsory: number
    minimumElectives: number
    combinationNotes: string
  } | null
  targetStreamId: number | null
  selectedSubjectIds: number[]
  issues: string[]
}) {
  const [state, formAction, pending] = useActionState<
    YearEndActionState,
    FormData
  >(saveProgressionChoicesAction, emptyYearEndActionState)
  const selected = new Set(selectedSubjectIds)
  const streamNameById = new Map(
    streams.map((stream) => [stream.id, stream.name])
  )

  return (
    <form action={formAction} className="mt-4 space-y-4">
      <input name="promotionId" type="hidden" value={promotionId} />

      {issues.length > 0 ? (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
          <p className="font-medium">Review flags</p>
          <ul className="mt-1 list-inside list-disc space-y-0.5">
            {issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {redirectNote(boardRules)}

      {streamsEnabled ? (
        <label className="block space-y-1.5 text-sm font-medium">
          Stream
          <select
            className="h-10 w-full max-w-xs rounded-lg border bg-background px-3 font-normal"
            defaultValue={targetStreamId ?? ""}
            name="streamId"
          >
            <option disabled value="">
              Select stream
            </option>
            {streams.map((stream) => (
              <option key={stream.id} value={stream.id}>
                {stream.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Subjects</legend>
        {subjects.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No subjects are configured for this class yet.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {subjects.map((subject) => (
              <label
                className="flex items-start gap-2.5 rounded-lg border bg-background p-3 text-sm"
                key={subject.id}
              >
                <input
                  className="mt-0.5"
                  defaultChecked={selected.has(subject.id)}
                  name="subjectIds"
                  type="checkbox"
                  value={subject.id}
                />
                <span className="min-w-0">
                  <span className="block font-medium">
                    {subject.code} — {subject.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {subject.category}
                    {subject.streamId
                      ? ` · ${streamNameById.get(subject.streamId) ?? "Stream"}`
                      : ""}
                  </span>
                </span>
              </label>
            ))}
          </div>
        )}
      </fieldset>

      {state.message ? (
        <p
          aria-live="polite"
          className={
            state.success
              ? "text-sm font-medium text-primary"
              : "text-sm font-medium text-destructive"
          }
        >
          {state.message}
        </p>
      ) : null}

      <Button disabled={pending || subjects.length === 0} type="submit">
        {pending ? "Submitting..." : "Submit choices for approval"}
      </Button>
    </form>
  )
}

function redirectNote(
  boardRules: {
    minimumLanguages: number
    minimumCompulsory: number
    minimumElectives: number
    combinationNotes: string
  } | null
) {
  if (!boardRules) {
    return (
      <p className="text-xs text-destructive">
        Board rules are not configured for the target class yet.
      </p>
    )
  }
  return (
    <p className="text-xs text-muted-foreground">
      Minimum choices: {boardRules.minimumLanguages} language,{" "}
      {boardRules.minimumCompulsory} compulsory, {boardRules.minimumElectives}{" "}
      elective.
      {boardRules.combinationNotes ? ` ${boardRules.combinationNotes}` : ""}
    </p>
  )
}
