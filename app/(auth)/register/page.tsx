import Link from "next/link"
import { redirect } from "next/navigation"

import { RegistrationForm } from "@/components/admissions/registration-form"
import { getCurrentSession } from "@/lib/auth/session"

export default async function ApplicantRegistrationPage() {
  const session = await getCurrentSession()
  if (session?.user?.id) {
    redirect("/dashboard")
  }

  return (
    <section className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
      <p className="text-sm font-medium text-primary">School Management</p>
      <h1 className="mt-2 text-2xl font-semibold">Create applicant account</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Create a student login first, then complete and track your admission
        application.
      </p>
      <RegistrationForm />
      <p className="mt-5 text-center text-sm">
        <Link
          className="text-primary underline-offset-4 hover:underline"
          href="/"
        >
          Return to school home
        </Link>
      </p>
    </section>
  )
}
