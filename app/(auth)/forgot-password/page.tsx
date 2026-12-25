import Link from "next/link"

import { ForgotPasswordForm } from "@/components/auth/forgot-password-form"

export default function ForgotPasswordPage() {
  return (
    <section className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
      <p className="text-sm font-medium text-primary">Account recovery</p>
      <h1 className="mt-2 text-2xl font-semibold">Forgot password?</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Enter the email address on your school account. If it is active, we will
        send a one-time reset link.
      </p>
      <ForgotPasswordForm />
      <Link
        className="mt-5 inline-block text-sm text-primary underline-offset-4 hover:underline"
        href="/login"
      >
        Back to sign in
      </Link>
    </section>
  )
}
