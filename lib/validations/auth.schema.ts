import { z } from "zod"

const normalizedEmail = z
  .string()
  .trim()
  .email("Enter a valid email address.")
  .max(254, "Email address is too long.")
  .transform((email) => email.toLowerCase())

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Enter your email or username.")
    .max(254, "Email or username is too long.")
    .refine(
      (identifier) =>
        identifier.includes("@")
          ? z.email().safeParse(identifier).success
          : /^[a-zA-Z0-9_.-]{3,32}$/.test(identifier),
      "Enter a valid email address or username."
    )
    .transform((identifier) => identifier.toLowerCase()),
  password: z.string().min(1, "Enter your password.").max(128),
})

export const requestPasswordResetSchema = z.object({
  email: normalizedEmail,
})

export const resetPasswordSchema = z
  .object({
    token: z.string().min(32).max(256),
    password: z
      .string()
      .min(12, "Use at least 12 characters.")
      .max(128, "Password must be 128 characters or fewer."),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })

export type AuthActionState = {
  message: string
  success: boolean
}

export const emptyAuthActionState: AuthActionState = {
  message: "",
  success: false,
}
