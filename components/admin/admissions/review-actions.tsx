"use client"

import { useActionState } from "react"

import {
  approveAdmissionAction,
  placeApprovedApplicantAction,
  rejectAdmissionAction,
  requestAdmissionChangesAction,
} from "@/app/actions/admission"
import { ActionFeedback } from "@/components/admin/academic-setup/action-feedback"
import { Button } from "@/components/ui/button"
import { emptyAdmissionActionState } from "@/lib/validations/admission"

type SectionOption = {
  id: number
  name: string
  seatLimit: number
  occupiedSeats: number
}

export function ReviewActions({
  applicationId,
  status,
  sections,
  placed,
}: {
  applicationId: number
  status: "submitted" | "changes_needed" | "approved" | "rejected"
  sections: SectionOption[]
  placed: boolean
}) {
  const [changeState, changeAction, changePending] = useActionState(
    requestAdmissionChangesAction,
    emptyAdmissionActionState
  )
  const [rejectState, rejectAction, rejectPending] = useActionState(
    rejectAdmissionAction,
    emptyAdmissionActionState
  )
  const [approveState, approveAction, approvePending] = useActionState(
    approveAdmissionAction,
    emptyAdmissionActionState
  )
  const [placementState, placementAction, placementPending] = useActionState(
    placeApprovedApplicantAction,
    emptyAdmissionActionState
  )

  if (status === "rejected" || placed) {
    return null
  }

  return (
    <div className="space-y-5">
      {status === "submitted" ? (
        <>
          <form action={approveAction} className="space-y-3">
            <input name="applicationId" type="hidden" value={applicationId} />
            <ActionFeedback state={approveState} />
            <Button disabled={approvePending} type="submit">
              {approvePending ? "Approving..." : "Approve application"}
            </Button>
          </form>

          <form action={changeAction} className="space-y-3">
            <input name="applicationId" type="hidden" value={applicationId} />
            <label className="block space-y-1.5 text-sm font-medium">
              Changes requested
              <textarea
                className="min-h-20 w-full rounded-lg border bg-background px-3 py-2 font-normal"
                maxLength={1000}
                minLength={3}
                name="message"
                required
              />
            </label>
            <ActionFeedback state={changeState} />
            <Button disabled={changePending} type="submit" variant="outline">
              {changePending ? "Saving..." : "Request changes"}
            </Button>
          </form>
        </>
      ) : null}

      {status === "submitted" || status === "changes_needed" ? (
        <form action={rejectAction} className="space-y-3">
          <input name="applicationId" type="hidden" value={applicationId} />
          <label className="block space-y-1.5 text-sm font-medium">
            Rejection reason
            <textarea
              className="min-h-20 w-full rounded-lg border bg-background px-3 py-2 font-normal"
              maxLength={1000}
              minLength={3}
              name="message"
              required
            />
          </label>
          <ActionFeedback state={rejectState} />
          <Button disabled={rejectPending} type="submit" variant="destructive">
            {rejectPending ? "Rejecting..." : "Reject application"}
          </Button>
        </form>
      ) : null}

      {status === "approved" ? (
        <form action={placementAction} className="space-y-3">
          <input name="applicationId" type="hidden" value={applicationId} />
          <label className="block space-y-1.5 text-sm font-medium">
            Section with an available seat
            <select
              className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
              name="sectionId"
              required
            >
              <option value="">Select a section</option>
              {sections.map((section) => (
                <option
                  disabled={section.occupiedSeats >= section.seatLimit}
                  key={section.id}
                  value={section.id}
                >
                  {section.name} — {section.occupiedSeats}/{section.seatLimit}{" "}
                  seats
                </option>
              ))}
            </select>
          </label>
          <ActionFeedback state={placementState} />
          <Button
            disabled={
              placementPending ||
              !sections.some(
                (section) => section.occupiedSeats < section.seatLimit
              )
            }
            type="submit"
          >
            {placementPending
              ? "Assigning..."
              : "Assign section and create student"}
          </Button>
          {!sections.some(
            (section) => section.occupiedSeats < section.seatLimit
          ) ? (
            <p className="text-sm text-muted-foreground">
              No seats are currently available. This approved applicant stays in
              the placement queue.
            </p>
          ) : null}
        </form>
      ) : null}
    </div>
  )
}
