import Link from "next/link"

import { ResetPasswordForm } from "@/components/auth/reset-password-form"

type ResetPasswordPageProps = {
  searchParams: Promise<{ token?: string }>
}

export default async function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  const { token } = await searchParams

  return (
    <section className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
      <p className="text-sm font-medium text-primary">Account recovery</p>
      <h1 className="mt-2 text-2xl font-semibold">Choose a new password</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Use at least 12 characters. Reset links expire after one hour and work
        once.
      </p>
      <ResetPasswordForm token={token ?? ""} />
      <Link
        className="mt-5 inline-block text-sm text-primary underline-offset-4 hover:underline"
        href="/login"
      >
        Back to sign in
      </Link>
    </section>
  )
}
