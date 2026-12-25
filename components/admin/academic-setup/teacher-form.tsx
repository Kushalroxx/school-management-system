"use client"

import { useActionState } from "react"

import { createTeacherAction } from "@/app/actions/teacher"
import { ActionFeedback } from "@/components/admin/academic-setup/action-feedback"
import { Button } from "@/components/ui/button"
import { emptyAcademicActionState } from "@/lib/validations/academic"

export function TeacherForm() {
  const [state, formAction, pending] = useActionState(
    createTeacherAction,
    emptyAcademicActionState
  )

  return (
    <form action={formAction} className="space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">
        Full name
        <input
          autoComplete="name"
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          maxLength={80}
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
        Username
        <input
          autoComplete="username"
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          maxLength={32}
          minLength={3}
          name="username"
          required
        />
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Employee code
        <input
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          maxLength={20}
          name="employeeCode"
          required
        />
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Initial password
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
      <p className="text-xs text-muted-foreground">
        Use a unique password of at least 12 characters and deliver it to the
        teacher securely. It is stored using Better Auth password hashing.
      </p>
      <ActionFeedback state={state} />
      <Button disabled={pending} type="submit">
        {pending ? "Creating..." : "Create teacher account"}
      </Button>
    </form>
  )
}
