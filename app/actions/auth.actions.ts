"use server"

import { APIError } from "better-auth/api"
import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { auth } from "@/lib/auth/config"
import {
  assertPasswordResetEmailConfigured,
  AuthEmailConfigurationError,
} from "@/lib/services/auth-email"
import {
  loginSchema,
  requestPasswordResetSchema,
  resetPasswordSchema,
  type AuthActionState,
} from "@/lib/validations/auth.schema"

export async function loginAction(
  _previousState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    identifier: formData.get("identifier"),
    password: formData.get("password"),
  })

  if (!parsed.success) {
    return {
      message: parsed.error.issues[0]?.message ?? "Check your sign-in details.",
      success: false,
    }
  }

  try {
    const requestHeaders = await headers()
    if (parsed.data.identifier.includes("@")) {
      await auth.api.signInEmail({
        body: {
          email: parsed.data.identifier,
          password: parsed.data.password,
        },
        headers: requestHeaders,
      })
    } else {
      await auth.api.signInUsername({
        body: {
          username: parsed.data.identifier,
          password: parsed.data.password,
        },
        headers: requestHeaders,
      })
    }
  } catch (error) {
    if (error instanceof APIError) {
      return { message: "Invalid email/username or password.", success: false }
    }
    throw error
  }

  redirect("/dashboard")
}

export async function logoutAction() {
  await auth.api.signOut({ headers: await headers() })
  redirect("/login")
}

export async function requestPasswordResetAction(
  _previousState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = requestPasswordResetSchema.safeParse({
    email: formData.get("email"),
  })

  if (!parsed.success) {
    return { message: "Enter a valid email address.", success: false }
  }

  try {
    assertPasswordResetEmailConfigured()
  } catch (error) {
    if (error instanceof AuthEmailConfigurationError) {
      return { message: error.message, success: false }
    }
    throw error
  }

  await auth.api.requestPasswordReset({
    body: {
      email: parsed.data.email,
      redirectTo: "/reset-password",
    },
    headers: await headers(),
  })

  return {
    message:
      "If an account uses that email, a password reset link will be sent.",
    success: true,
  }
}

export async function resetPasswordAction(
  _previousState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  })

  if (!parsed.success) {
    return {
      message: parsed.error.issues[0]?.message ?? "Check the password fields.",
      success: false,
    }
  }

  try {
    await auth.api.resetPassword({
      body: {
        token: parsed.data.token,
        newPassword: parsed.data.password,
      },
      headers: await headers(),
    })
  } catch (error) {
    if (error instanceof APIError) {
      return {
        message: "This reset link is invalid or expired. Request a new link.",
        success: false,
      }
    }
    throw error
  }

  return {
    message: "Password updated. You can now sign in with the new password.",
    success: true,
  }
}
