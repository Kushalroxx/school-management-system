import Link from "next/link"

import { requireRole } from "@/lib/auth/session"
import { getApplicantApplications } from "@/lib/services/admission"
import { getStudentLifecycleBannerData } from "@/lib/studentLifecycle/queries"

const statusLabels = {
  submitted: "Submitted — waiting for school review",
  changes_needed: "Changes needed — update and resubmit",
  approved: "Approved",
  rejected: "Rejected",
} as const

export default async function ApplicantAdmissionsPage() {
  const user = await requireRole("student")
  const [applications, lifecycle] = await Promise.all([
    getApplicantApplications(user.id),
    getStudentLifecycleBannerData(user.id),
  ])
  const canSubmit = !lifecycle || lifecycle.status === "active"

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <header>
        <p className="text-sm font-medium text-primary">Applicant portal</p>
        <h1 className="mt-1 text-3xl font-semibold">Admission applications</h1>
        <p className="mt-2 text-muted-foreground">
          Review your application status, school feedback and placement details.
        </p>
      </header>

      {applications.length === 0 ? (
        <section className="rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">No application submitted</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Choose a class in the active academic year and submit your details,
            photo and subject choices.
          </p>
          {canSubmit ? (
            <Link
              className="mt-4 inline-flex h-9 items-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground"
              href="/student/admissions/apply"
            >
              Start an application
            </Link>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              New admission submissions are unavailable for inactive student
              accounts.
            </p>
          )}
        </section>
      ) : (
        <div className="space-y-4">
          {applications.map((application) => (
            <section
              className="space-y-3 rounded-xl border bg-card p-5"
              key={application.id}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">
                    {application.className} — {application.yearLabel}
                  </h2>
                  {application.streamName ? (
                    <p className="text-sm text-muted-foreground">
                      {application.streamName} stream
                    </p>
                  ) : null}
                </div>
                <span className="rounded-full bg-muted px-3 py-1 text-sm">
                  {application.status === "approved" && application.rollNumber
                    ? "Placed"
                    : application.status === "approved"
                      ? "Approved — waiting for section placement"
                      : statusLabels[application.status]}
                </span>
              </div>
              <p className="text-sm">
                Subjects:{" "}
                {application.subjects.length
                  ? application.subjects
                      .map((subject) => subject.name)
                      .join(", ")
                  : "No subjects selected"}
              </p>
              {application.adminMessage ? (
                <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                  School feedback: {application.adminMessage}
                </p>
              ) : null}
              {application.studentNumber ? (
                <p className="text-sm">
                  Student ID:{" "}
                  <strong className="font-semibold">
                    {application.studentNumber}
                  </strong>
                  {application.sectionName && application.rollNumber ? (
                    <>
                      {" · "}Section:{" "}
                      <strong className="font-semibold">
                        {application.sectionName}
                      </strong>
                      {" · "}Roll number:{" "}
                      <strong className="font-semibold">
                        {application.rollNumber}
                      </strong>
                    </>
                  ) : null}
                </p>
              ) : application.status === "approved" ? (
                <p className="text-sm text-muted-foreground">
                  Your place is reserved in the approved queue. The school will
                  assign a section when a seat is available.
                </p>
              ) : null}
              {application.status === "changes_needed" && canSubmit ? (
                <Link
                  className="inline-flex h-9 items-center rounded-lg border px-3 text-sm font-medium hover:bg-muted"
                  href={`/student/admissions/apply?applicationId=${application.id}`}
                >
                  Update application
                </Link>
              ) : application.status === "changes_needed" ? (
                <p className="text-sm text-muted-foreground">
                  This application remains available as history; updates are
                  unavailable for inactive student accounts.
                </p>
              ) : null}
            </section>
          ))}
        </div>
      )}
     
    </main>
  )
}
