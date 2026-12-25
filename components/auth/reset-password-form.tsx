"use client"

import { useActionState } from "react"

import { resetPasswordAction } from "@/app/actions/auth.actions"
import { Button } from "@/components/ui/button"
import { emptyAuthActionState } from "@/lib/validations/auth.schema"

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(
    resetPasswordAction,
    emptyAuthActionState
  )

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <input name="token" type="hidden" value={token} />
      <label className="block space-y-1.5 text-sm font-medium">
        New password
        <input
          autoComplete="new-password"
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          minLength={12}
          maxLength={128}
          name="password"
          required
          type="password"
        />
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Confirm password
        <input
          autoComplete="new-password"
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          minLength={12}
          maxLength={128}
          name="confirmPassword"
          required
          type="password"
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
      <Button
        className="w-full"
        disabled={pending || token.length < 32}
        type="submit"
      >
        {pending ? "Updating..." : "Update password"}
      </Button>
      {token.length < 32 ? (
        <p className="text-sm text-destructive">
          This reset link is missing or invalid. Request a new one.
        </p>
      ) : null}
    </form>
  )
}
