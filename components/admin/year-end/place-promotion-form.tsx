"use client"

import { useActionState, useState } from "react"

import { placePromotedStudentAction } from "@/app/actions/year-end"
import { Button } from "@/components/ui/button"
import {
  emptyYearEndActionState,
  type YearEndActionState,
} from "@/lib/validations/year-end"

export function PlacePromotionForm({
  promotionId,
  sections,
}: {
  promotionId: number
  sections: Array<{
    id: number
    name: string
    seatLimit: number
    occupiedSeats: number
  }>
}) {
  const openSections = sections.filter(
    (section) => section.occupiedSeats < section.seatLimit
  )
  const [sectionId, setSectionId] = useState(() =>
    openSections.length === 1 ? String(openSections[0].id) : ""
  )
  const [state, formAction, pending] = useActionState<
    YearEndActionState,
    FormData
  >(placePromotedStudentAction, emptyYearEndActionState)

  if (sections.length === 0) {
    return (
      <p className="text-xs text-destructive">
        No sections are set up for the target class.
      </p>
    )
  }

  const allFull = openSections.length === 0
  const selectedStillOpen = openSections.some(
    (section) => String(section.id) === sectionId
  )
  const effectiveSectionId = selectedStillOpen ? sectionId : ""

  return (
    <form action={formAction} className="space-y-2">
      <input name="promotionId" type="hidden" value={promotionId} />
      <select
        aria-label="Target section"
        className="h-9 w-full rounded-lg border bg-background px-2 text-sm"
        disabled={allFull}
        name="sectionId"
        onChange={(event) => setSectionId(event.currentTarget.value)}
        required
        value={effectiveSectionId}
      >
        <option disabled value="">
          {allFull ? "All sections are full" : "Select section"}
        </option>
        {sections.map((section) => {
          const full = section.occupiedSeats >= section.seatLimit
          const left = Math.max(0, section.seatLimit - section.occupiedSeats)
          const over = Math.max(0, section.occupiedSeats - section.seatLimit)
          return (
            <option disabled={full} key={section.id} value={section.id}>
              Section {section.name} ({section.occupiedSeats}/{section.seatLimit}
              {over > 0
                ? ` · ${over} over`
                : full
                  ? " · full"
                  : ` · ${left} left`}
              )
            </option>
          )
        })}
      </select>
      <Button
        className="w-full"
        disabled={pending || allFull || !effectiveSectionId}
        size="sm"
        type="submit"
      >
        {pending ? "Placing..." : allFull ? "No open seats" : "Place student"}
      </Button>
      {allFull ? (
        <p className="text-[11px] text-destructive">
          Raise a section seat limit in Academic setup to place this student.
        </p>
      ) : null}
      {state.message ? (
        <p
          aria-live="polite"
          className={
            state.success
              ? "text-xs font-medium text-primary"
              : "text-xs font-medium text-destructive"
          }
        >
          {state.message}
        </p>
      ) : null}
    </form>
  )
}