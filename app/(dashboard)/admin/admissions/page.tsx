import Link from "next/link"

import { getAdminAdmissionApplications } from "@/lib/services/admission"

const statusLabels = {
  submitted: "Submitted",
  changes_needed: "Changes needed",
  approved: "Approved",
  rejected: "Rejected",
} as const

export default async function AdminAdmissionsPage() {
  const applications = await getAdminAdmissionApplications()

  return (
    <section className="space-y-6">
      <header>
        <p className="text-sm font-medium text-primary">Administration</p>
        <h1 className="mt-1 text-3xl font-semibold">Admissions</h1>
        <p className="mt-2 text-muted-foreground">
          Review applicant details and board flags, request corrections, decide
          applications, and place approved students into sections.
        </p>
      </header>
      <div className="overflow-x-auto rounded-xl border bg-card p-5">
        <table className="w-full min-w-[42rem] text-left text-sm">
          <thead className="text-muted-foreground">
            <tr>
              <th className="pb-2 font-medium">Applicant</th>
              <th className="pb-2 font-medium">Class / year</th>
              <th className="pb-2 font-medium">Status</th>
              <th className="pb-2 font-medium">Submitted</th>
              <th className="pb-2 font-medium">
                <span className="sr-only">Review application</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {applications.map((application) => (
              <tr key={application.id}>
                <td className="py-3">
                  <p className="font-medium">{application.applicantName}</p>
                  <p className="text-muted-foreground">{application.email}</p>
                </td>
                <td className="py-3">
                  {application.className} / {application.yearLabel}
                </td>
                <td className="py-3">{statusLabels[application.status]}</td>
                <td className="py-3">
                  {new Date(application.createdAt).toLocaleDateString()}
                </td>
                <td className="py-3 text-right">
                  <Link
                    className="font-medium text-primary underline-offset-4 hover:underline"
                    href={`/admin/admissions/${application.id}`}
                  >
                    Review
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {applications.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">
            No admission applications have been submitted.
          </p>
        ) : null}
      </div>
    </section>
  )
}
