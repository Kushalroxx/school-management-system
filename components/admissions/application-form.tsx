"use client"

import { useState } from "react"
import { useActionState } from "react"

import { saveAdmissionApplicationAction } from "@/app/actions/admission"
import { ActionFeedback } from "@/components/admin/academic-setup/action-feedback"
import { Button } from "@/components/ui/button"
import type { AdmissionOption } from "@/lib/services/admission"
import { emptyAdmissionActionState } from "@/lib/validations/admission"

type ExistingApplication = {
  id: number
  academicYearClassId: number
  streamId: number | null
  subjectIds: number[]
  dateOfBirth: string
  gender: "female" | "male" | "non_binary" | "prefer_not_to_say"
  guardianName: string
  guardianPhone: string
  address: string
  previousSchool: string
  photoKey: string
}

const fieldClass =
  "h-10 w-full rounded-lg border bg-background px-3 font-normal"

export function ApplicationForm({
  offerings,
  application,
}: {
  offerings: AdmissionOption[]
  application?: ExistingApplication
}) {
  const [state, formAction, pending] = useActionState(
    saveAdmissionApplicationAction,
    emptyAdmissionActionState
  )
  const [offeringId, setOfferingId] = useState(
    String(application?.academicYearClassId ?? offerings[0]?.id ?? "")
  )
  const [streamId, setStreamId] = useState(
    application?.streamId ? String(application.streamId) : ""
  )
  const [subjectIds, setSubjectIds] = useState(
    application?.subjectIds.map(String) ?? []
  )

  const offering = offerings.find((item) => item.id === Number(offeringId))
  const availableSubjects =
    offering?.subjects.filter(
      (subject) =>
        subject.streamId === null || String(subject.streamId) === streamId
    ) ?? []
  const selectedSubjects = availableSubjects.filter((subject) =>
    subjectIds.includes(String(subject.id))
  )
  const counts = selectedSubjects.reduce(
    (result, subject) => {
      result[subject.category] += 1
      return result
    },
    { language: 0, compulsory: 0, elective: 0, additional: 0 }
  )

  const boardFlags = []
  if (offering?.streamsEnabled && !streamId) {
    boardFlags.push("Choose an available stream for this class.")
  }
  if (offering && !offering.boardRules) {
    boardFlags.push("Board rules are not configured for this class and year.")
  }
  if (offering?.boardRules) {
    if (counts.language < offering.boardRules.minimumLanguages) {
      boardFlags.push(
        `Choose at least ${offering.boardRules.minimumLanguages} language subject(s).`
      )
    }
    if (counts.compulsory < offering.boardRules.minimumCompulsory) {
      boardFlags.push(
        `Choose at least ${offering.boardRules.minimumCompulsory} compulsory subject(s).`
      )
    }
    if (counts.elective < offering.boardRules.minimumElectives) {
      boardFlags.push(
        `Choose at least ${offering.boardRules.minimumElectives} elective subject(s).`
      )
    }
  }

  function changeOffering(value: string) {
    setOfferingId(value)
    setStreamId("")
    setSubjectIds([])
  }

  function toggleSubject(id: string) {
    setSubjectIds((selected) =>
      selected.includes(id)
        ? selected.filter((item) => item !== id)
        : [...selected, id]
    )
  }

  return (
    <form action={formAction} className="space-y-6">
      {application ? (
        <input name="applicationId" type="hidden" value={application.id} />
      ) : null}
      <section className="space-y-4 rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">Class and subject choices</h2>
        <label className="block space-y-1.5 text-sm font-medium">
          Class and academic year
          <select
            className={fieldClass}
            disabled={Boolean(application)}
            name="academicYearClassId"
            onChange={(event) => changeOffering(event.target.value)}
            required
            value={offeringId}
          >
            <option value="">Select a class</option>
            {offerings.map((item) => (
              <option key={item.id} value={item.id}>
                {item.className} — {item.yearLabel}
              </option>
            ))}
          </select>
        </label>
        {application ? (
          <input
            name="academicYearClassId"
            type="hidden"
            value={application.academicYearClassId}
          />
        ) : null}
        {offering?.streamsEnabled ? (
          <label className="block space-y-1.5 text-sm font-medium">
            Stream
            <select
              className={fieldClass}
              name="streamId"
              onChange={(event) => {
                setStreamId(event.target.value)
                setSubjectIds((selected) =>
                  selected.filter((id) =>
                    offering.subjects.some(
                      (subject) =>
                        String(subject.id) === id &&
                        (subject.streamId === null ||
                          String(subject.streamId) === event.target.value)
                    )
                  )
                )
              }}
              required
              value={streamId}
            >
              <option value="">Select a stream</option>
              {offering.streams.map((stream) => (
                <option key={stream.id} value={stream.id}>
                  {stream.name}
                </option>
              ))}
            </select>
            {offering.streams.length === 0 ? (
              <span className="block font-normal text-destructive">
                No streams have been configured for this class yet.
              </span>
            ) : null}
          </label>
        ) : offeringId ? (
          <input name="streamId" type="hidden" value="" />
        ) : null}

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium">Choose subjects</legend>
          {(["language", "compulsory", "elective", "additional"] as const).map(
            (category) => {
              const subjects = availableSubjects.filter(
                (subject) => subject.category === category
              )
              if (subjects.length === 0) {
                return null
              }
              return (
                <div className="space-y-2" key={category}>
                  <h3 className="text-sm text-muted-foreground capitalize">
                    {category}
                  </h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {subjects.map((subject) => {
                      const id = String(subject.id)
                      return (
                        <label
                          className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
                          key={subject.id}
                        >
                          <input
                            checked={subjectIds.includes(id)}
                            name="subjectIds"
                            onChange={() => toggleSubject(id)}
                            type="checkbox"
                            value={id}
                          />
                          <span>
                            {subject.name}{" "}
                            <span className="text-muted-foreground">
                              ({subject.code})
                            </span>
                          </span>
                        </label>
                      )
                    })}
                  </div>
                </div>
              )
            }
          )}
          {availableSubjects.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Choose a class and stream to view the offered subjects.
            </p>
          ) : null}
        </fieldset>
        {offering?.boardRules?.combinationNotes ? (
          <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
            {offering.boardRules.boardName} combination notes:{" "}
            {offering.boardRules.combinationNotes}
          </p>
        ) : null}
        {boardFlags.length > 0 ? (
          <div
            aria-live="polite"
            className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm"
          >
            <p className="font-medium">Selection needs attention</p>
            <ul className="mt-1 list-inside list-disc">
              {boardFlags.map((flag) => (
                <li key={flag}>{flag}</li>
              ))}
            </ul>
            <p className="mt-2 text-muted-foreground">
              You may submit these choices; the school will request changes
              before approval if the requirements are not met.
            </p>
          </div>
        ) : null}
      </section>

      <section className="space-y-4 rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">Applicant details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5 text-sm font-medium">
            Date of birth
            <input
              className={fieldClass}
              defaultValue={application?.dateOfBirth}
              name="dateOfBirth"
              required
              type="date"
            />
          </label>
          <label className="block space-y-1.5 text-sm font-medium">
            Gender
            <select
              className={fieldClass}
              defaultValue={application?.gender ?? ""}
              name="gender"
              required
            >
              <option value="">Select</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="non_binary">Non-binary</option>
              <option value="prefer_not_to_say">Prefer not to say</option>
            </select>
          </label>
          <label className="block space-y-1.5 text-sm font-medium">
            Parent or guardian name
            <input
              autoComplete="name"
              className={fieldClass}
              defaultValue={application?.guardianName}
              maxLength={100}
              name="guardianName"
              required
            />
          </label>
          <label className="block space-y-1.5 text-sm font-medium">
            Parent or guardian phone
            <input
              autoComplete="tel"
              className={fieldClass}
              defaultValue={application?.guardianPhone}
              maxLength={20}
              name="guardianPhone"
              required
              type="tel"
            />
          </label>
        </div>
        <label className="block space-y-1.5 text-sm font-medium">
          Home address
          <textarea
            autoComplete="street-address"
            className="min-h-24 w-full rounded-lg border bg-background px-3 py-2 font-normal"
            defaultValue={application?.address}
            maxLength={1000}
            name="address"
            required
          />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          Previous school{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
          <input
            className={fieldClass}
            defaultValue={application?.previousSchool}
            maxLength={160}
            name="previousSchool"
          />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          Student photo
          <input
            accept="image/jpeg,image/png,image/webp"
            className="block w-full text-sm font-normal file:mr-3 file:rounded-md file:border file:bg-background file:px-3 file:py-2"
            name="photo"
            required={!application}
            type="file"
          />
          <span className="block font-normal text-muted-foreground">
            JPEG, PNG or WebP; maximum 2 MB. Only you and school administrators
            can view it.
          </span>
        </label>
        <ActionFeedback state={state} />
        <Button disabled={pending || offerings.length === 0} type="submit">
          {pending
            ? "Submitting..."
            : application
              ? "Resubmit application"
              : "Submit application"}
        </Button>
        {offerings.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Applications are unavailable until the school opens an active
            academic year and class offerings.
          </p>
        ) : null}
      </section>
    </form>
  )
}
