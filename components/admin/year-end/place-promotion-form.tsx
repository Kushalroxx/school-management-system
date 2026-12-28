"use client"

import { useActionState } from "react"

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
  const [state, formAction, pending] = useActionState<
    YearEndActionState,
    FormData
  >(placePromotedStudentAction, emptyYearEndActionState)

  if (sections.length === 0) {
    return (
      <p className="text-xs text-destructive">
        No sections are configured for the target class.
      </p>
    )
  }

  return (
    <form action={formAction} className="space-y-2">
      <input name="promotionId" type="hidden" value={promotionId} />
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Target section"
          className="h-9 rounded-lg border bg-background px-2 text-sm"
          defaultValue=""
          name="sectionId"
          required
        >
          <option disabled value="">
            Select section
          </option>
          {sections.map((section) => {
            const full = section.occupiedSeats >= section.seatLimit
            return (
              <option disabled={full} key={section.id} value={section.id}>
                Section {section.name} ({section.occupiedSeats}/
                {section.seatLimit}
                {full ? " · full" : ""})
              </option>
            )
          })}
        </select>
        <Button disabled={pending} size="sm" type="submit">
          {pending ? "Placing..." : "Place student"}
        </Button>
      </div>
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
