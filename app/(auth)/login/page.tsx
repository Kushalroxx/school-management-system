import Link from "next/link"
import { redirect } from "next/navigation"

import { LoginForm } from "@/components/auth/login-form"
import { getCurrentSession } from "@/lib/auth/session"

type LoginPageProps = {
  searchParams: Promise<{ error?: string }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await getCurrentSession()
  if (session?.user?.id) {
    redirect("/dashboard")
  }

  const { error } = await searchParams
  const accessMessage =
    error === "AccessDenied"
      ? "Your account does not have permission to open that page."
      : undefined

  return (
    <section className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
      <p className="text-sm font-medium text-primary">School Management</p>
      <h1 className="mt-2 text-2xl font-semibold">Sign in</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Use your school account to continue.
      </p>
      <LoginForm initialMessage={accessMessage} />
      <p className="mt-5 text-sm">
        <Link
          className="text-primary underline-offset-4 hover:underline"
          href="/forgot-password"
        >
          Forgot your password?
        </Link>
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        New applicant?{" "}
        <Link
          className="text-primary underline-offset-4 hover:underline"
          href="/register"
        >
          Create an account
        </Link>
      </p>
    </section>
  )
}
