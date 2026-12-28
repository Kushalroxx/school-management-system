"use client"

import { useActionState } from "react"

import { saveMarksAction } from "@/app/actions/marks"
import { Button } from "@/components/ui/button"
import type { MarkingWorkspace } from "@/lib/services/marks"
import {
  formatStatusDate,
  getStatusLabel,
} from "@/lib/studentLifecycle/format"
import { emptyMarksActionState } from "@/lib/validations/marks"

function defaultMarkValue(mark: MarkingWorkspace["roster"][number]["mark"]) {
  if (!mark) {
    return ""
  }
  if (mark.isAbsent) {
    return "AB"
  }
  return mark.score === null ? "" : String(mark.score)
}

export function MarksEntryForm({ paper, section, roster }: MarkingWorkspace) {
  const [state, formAction, pending] = useActionState(
    saveMarksAction,
    emptyMarksActionState
  )
  const enteredCount = roster.filter((entry) => entry.mark !== null).length
  const pendingCount = roster.length - enteredCount

  return (
    <form action={formAction} className="space-y-4">
      <input name="paperId" type="hidden" value={paper.id} />
      <input name="sectionId" type="hidden" value={section.id} />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className="font-medium">
          {enteredCount} of {roster.length}{" "}
          {roster.length === 1 ? "student entered" : "students entered"}
        </span>
        <span className="text-muted-foreground">{pendingCount} pending</span>
        <span className="text-muted-foreground">
          Maximum marks: {paper.maxMarks}
        </span>
      </div>

      {roster.length === 0 ? (
        <div className="rounded-lg border border-dashed bg-muted/20 p-6 text-center">
          <p className="text-sm font-medium">
            No eligible students in this section
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Only enrolled students who chose {paper.subjectCode}{" "}
            {paper.subjectName} are listed for marks entry.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="pb-2 font-medium">Roll no.</th>
                  <th className="pb-2 font-medium">Student</th>
                  <th className="pb-2 font-medium">
                    Marks (0–{paper.maxMarks} or AB)
                  </th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {roster.map((entry) => (
                  <tr key={entry.applicationId}>
                    <td className="py-3 font-medium">{entry.rollNumber}</td>
                    <td className="py-3">
                      <p className="font-medium">{entry.studentName}</p>
                      <p className="text-xs text-muted-foreground">
                        {entry.studentNumber}
                      </p>
                      {entry.studentStatus !== "active" ? (
                        <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                          {getStatusLabel(entry.studentStatus)} ·{" "}
                          {formatStatusDate(entry.statusChangedAt)}
                        </p>
                      ) : null}
                    </td>
                    <td className="py-3">
                      <input
                        aria-label={`Marks for ${entry.studentName}`}
                        autoComplete="off"
                        className="h-9 w-28 rounded-lg border bg-background px-3 font-normal"
                        defaultValue={defaultMarkValue(entry.mark)}
                        inputMode="text"
                        maxLength={4}
                        name={`score_${entry.applicationId}`}
                        placeholder="—"
                      />
                    </td>
                    <td className="py-3">
                      <span
                        className={
                          entry.mark
                            ? "rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary"
                            : "rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                        }
                      >
                        {entry.mark ? "Saved" : "Pending"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-muted-foreground">
            Enter a whole-number mark from 0 to {paper.maxMarks}, or AB for
            absent. Leave a field blank and save to clear a previously saved
            entry.
          </p>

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

          <Button disabled={pending} type="submit">
            {pending ? "Saving..." : "Save marks"}
          </Button>
        </>
      )}
    </form>
  )
}
