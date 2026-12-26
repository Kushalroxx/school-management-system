"use client"

import Link from "next/link"
import { useActionState } from "react"

import { registerApplicantAction } from "@/app/actions/admission"
import { ActionFeedback } from "@/components/admin/academic-setup/action-feedback"
import { Button } from "@/components/ui/button"
import { emptyAdmissionActionState } from "@/lib/validations/admission"

export function RegistrationForm() {
  const [state, formAction, pending] = useActionState(
    registerApplicantAction,
    emptyAdmissionActionState
  )

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">
        Applicant full name
        <input
          autoComplete="name"
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          maxLength={100}
          name="name"
          required
        />
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Email
        <input
          autoComplete="email"
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          maxLength={254}
          name="email"
          required
          type="email"
        />
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Password
        <input
          autoComplete="new-password"
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          maxLength={128}
          minLength={12}
          name="password"
          required
          type="password"
        />
        <span className="block font-normal text-muted-foreground">
          Use at least 12 characters.
        </span>
      </label>
      <ActionFeedback state={state} />
      <Button className="w-full" disabled={pending} type="submit">
        {pending ? "Creating account..." : "Create applicant account"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Already registered?{" "}
        <Link
          className="text-primary underline-offset-4 hover:underline"
          href="/login"
        >
          Sign in
        </Link>
      </p>
    </form>
  )
}
