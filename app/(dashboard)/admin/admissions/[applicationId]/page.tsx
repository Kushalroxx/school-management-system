import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"

import { ReviewActions } from "@/components/admin/admissions/review-actions"
import { getAdminAdmissionReview } from "@/lib/services/admission"

type AdmissionReviewPageProps = {
  params: Promise<{ applicationId: string }>
}

const genderLabels = {
  female: "Female",
  male: "Male",
  non_binary: "Non-binary",
  prefer_not_to_say: "Prefer not to say",
} as const

export default async function AdmissionReviewPage({
  params,
}: AdmissionReviewPageProps) {
  const { applicationId: rawId } = await params
  const applicationId = Number(rawId)
  if (!Number.isSafeInteger(applicationId) || applicationId < 1) {
    notFound()
  }
  const application = await getAdminAdmissionReview(applicationId)
  if (!application) {
    notFound()
  }

  return (
    <section className="space-y-6">
      <header>
        <Link
          className="text-sm text-primary underline-offset-4 hover:underline"
          href="/admin/admissions"
        >
          Admissions
        </Link>
        <h1 className="mt-2 text-3xl font-semibold">
          Review {application.applicantName}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {application.className} — {application.yearLabel}
          {application.streamName ? ` · ${application.streamName} stream` : ""}
          {` · ${application.status.replace("_", " ")}`}
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
        <div className="space-y-6">
          <section className="rounded-xl border bg-card p-5">
            <h2 className="text-lg font-semibold">Applicant details</h2>
            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <p>
                <span className="text-muted-foreground">Email:</span>{" "}
                {application.email}
              </p>
              <p>
                <span className="text-muted-foreground">Date of birth:</span>{" "}
                {application.dateOfBirth}
              </p>
              <p>
                <span className="text-muted-foreground">Gender:</span>{" "}
                {genderLabels[application.gender]}
              </p>
              <p>
                <span className="text-muted-foreground">Guardian:</span>{" "}
                {application.guardianName}
              </p>
              <p>
                <span className="text-muted-foreground">Guardian phone:</span>{" "}
                {application.guardianPhone}
              </p>
              <p>
                <span className="text-muted-foreground">Previous school:</span>{" "}
                {application.previousSchool || "Not provided"}
              </p>
              <p className="sm:col-span-2">
                <span className="text-muted-foreground">Address:</span>{" "}
                {application.address}
              </p>
            </div>
            <Image
              alt={`${application.applicantName} applicant photo`}
              className="mt-5 size-40 rounded-xl border object-cover"
              height={320}
              src={`/api/admissions/${application.id}/photo`}
              unoptimized
              width={320}
            />
          </section>

          <section className="rounded-xl border bg-card p-5">
            <h2 className="text-lg font-semibold">Selected subjects</h2>
            <ul className="mt-3 divide-y">
              {application.subjects.map((subject) => (
                <li
                  className="flex items-center justify-between gap-3 py-2 text-sm"
                  key={subject.id}
                >
                  <span>{subject.name}</span>
                  <span className="text-muted-foreground">
                    {subject.code} · {subject.category}
                  </span>
                </li>
              ))}
              {application.subjects.length === 0 ? (
                <li className="py-2 text-sm text-muted-foreground">
                  No subjects selected.
                </li>
              ) : null}
            </ul>
            {application.boardRules ? (
              <div className="mt-4 rounded-lg bg-muted p-3 text-sm">
                <p className="font-medium">
                  {application.boardRules.boardName} minimums:{" "}
                  {application.boardRules.minimumLanguages} language,{" "}
                  {application.boardRules.minimumCompulsory} compulsory,{" "}
                  {application.boardRules.minimumElectives} elective
                </p>
                {application.boardRules.combinationNotes ? (
                  <p className="mt-2 text-muted-foreground">
                    Notes: {application.boardRules.combinationNotes}
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="mt-4 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                Board rules are not configured for this class and year.
              </p>
            )}
            {application.validationIssues.length > 0 ? (
              <div className="mt-4 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                <p className="font-medium">Selection flags</p>
                <ul className="mt-1 list-inside list-disc">
                  {application.validationIssues.map((issue) => (
                    <li key={issue}>{issue}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="mt-4 text-sm font-medium text-primary">
                School offerings and configured board minimums are satisfied.
              </p>
            )}
          </section>

          {application.adminMessage ? (
            <p className="rounded-lg border bg-card p-4 text-sm">
              Latest school message: {application.adminMessage}
            </p>
          ) : null}
        </div>

        <aside className="h-fit space-y-5 rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Decision and placement</h2>
          {application.studentNumber ? (
            <div className="rounded-lg bg-muted p-3 text-sm">
              <p>
                Student ID:{" "}
                <strong className="font-semibold">
                  {application.studentNumber}
                </strong>
              </p>
              {application.sectionName && application.rollNumber ? (
                <p className="mt-1">
                  Section {application.sectionName} · Roll{" "}
                  {application.rollNumber}
                </p>
              ) : null}
            </div>
          ) : null}
          <ReviewActions
            applicationId={application.id}
            placed={Boolean(application.rollNumber)}
            sections={application.sections}
            status={application.status}
          />
        </aside>
      </div>
    </section>
  )
}
