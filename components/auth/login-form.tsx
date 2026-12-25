"use client"

import { useActionState } from "react"

import { loginAction } from "@/app/actions/auth.actions"
import { Button } from "@/components/ui/button"
import {
  emptyAuthActionState,
  type AuthActionState,
} from "@/lib/validations/auth.schema"

export function LoginForm({ initialMessage }: { initialMessage?: string }) {
  const initialState: AuthActionState = {
    ...emptyAuthActionState,
    message: initialMessage ?? "",
  }
  const [state, formAction, pending] = useActionState(loginAction, initialState)

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">
        Email or username
        <input
          autoComplete="username"
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          name="identifier"
          required
          type="text"
        />
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Password
        <input
          autoComplete="current-password"
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          name="password"
          required
          type="password"
        />
      </label>
      {state.message ? (
        <p aria-live="polite" className="text-sm text-destructive">
          {state.message}
        </p>
      ) : null}
      <Button className="w-full" disabled={pending} type="submit">
        {pending ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  )
}
