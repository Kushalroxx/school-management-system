"use client"

import { useActionState } from "react"

import { requestPasswordResetAction } from "@/app/actions/auth.actions"
import { Button } from "@/components/ui/button"
import {
  emptyAuthActionState,
  type AuthActionState,
} from "@/lib/validations/auth.schema"

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(
    requestPasswordResetAction,
    emptyAuthActionState satisfies AuthActionState
  )

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">
        Email
        <input
          autoComplete="email"
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          name="email"
          required
          type="email"
        />
      </label>
      {state.message ? (
        <p
          aria-live="polite"
          className={
            state.success ? "text-sm text-primary" : "text-sm text-destructive"
          }
        >
          {state.message}
        </p>
      ) : null}
      <Button className="w-full" disabled={pending} type="submit">
        {pending ? "Sending..." : "Send reset link"}
      </Button>
    </form>
  )
}
