import Link from "next/link"
import { redirect } from "next/navigation"

import { ApplicationForm } from "@/components/admissions/application-form"
import { requireRole } from "@/lib/auth/session"
import {
  getActiveAdmissionOptions,
  getAdmissionCatalog,
  getApplicationForApplicant,
} from "@/lib/services/admission"
import { getStudentLifecycleBannerData } from "@/lib/studentLifecycle/queries"

type ApplyPageProps = {
  searchParams: Promise<{ applicationId?: string }>
}

export default async function ApplyPage({ searchParams }: ApplyPageProps) {
  const user = await requireRole("student")
  const lifecycle = await getStudentLifecycleBannerData(user.id)
  if (lifecycle && lifecycle.status !== "active") {
    return (
      <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
        <header>
          <p className="text-sm font-medium text-primary">Applicant portal</p>
          <h1 className="mt-1 text-3xl font-semibold">Admission history</h1>
          <p className="mt-2 text-muted-foreground">
            New and updated applications are unavailable for inactive student
            accounts. Your existing applications remain available to review.
          </p>
        </header>
        <Link
          className="inline-flex h-9 items-center rounded-lg border px-3 text-sm font-medium hover:bg-muted"
          href="/student/admissions"
        >
          View admission history
        </Link>
      </main>
    )
  }
  const { applicationId: rawApplicationId } = await searchParams
  const offerings = await getActiveAdmissionOptions()
  const applicationId = rawApplicationId ? Number(rawApplicationId) : null
  const validApplicationId =
    applicationId !== null &&
    Number.isSafeInteger(applicationId) &&
    applicationId > 0
      ? applicationId
      : null
  const application = validApplicationId
    ? await getApplicationForApplicant(validApplicationId, user.id)
    : null

  if (
    application &&
    !offerings.some(
      (offering) => offering.id === application.academicYearClassId
    )
  ) {
    const previousOffering = await getAdmissionCatalog(
      application.academicYearClassId
    )
    if (previousOffering) {
      offerings.push({
        ...previousOffering,
        streams: previousOffering.streams.map((stream) => ({
          ...stream,
          academicYearClassId: previousOffering.id,
        })),
        subjects: previousOffering.subjects.map((subject) => ({
          ...subject,
          academicYearClassId: previousOffering.id,
        })),
      })
    }
  }

  if (
    validApplicationId &&
    (!application || application.status !== "changes_needed")
  ) {
    redirect("/student/admissions")
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <header>
        <p className="text-sm font-medium text-primary">Applicant portal</p>
        <h1 className="mt-1 text-3xl font-semibold">
          {application
            ? "Update admission application"
            : "Admission application"}
        </h1>
        <p className="mt-2 text-muted-foreground">
          Complete every required field. Subject choices are checked against
          school offerings and configured board minimums.
        </p>
      </header>
      {application?.status === "changes_needed" ? (
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
          School feedback:{" "}
          {application.adminMessage || "Please review your choices."}
        </p>
      ) : null}
      <ApplicationForm
        application={application ?? undefined}
        offerings={offerings}
      />
    </main>
  )
}
