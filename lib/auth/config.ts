import "server-only"

import { drizzleAdapter } from "@better-auth/drizzle-adapter"
import { betterAuth } from "better-auth"
import { admin } from "better-auth/plugins"
import { defaultRoles } from "better-auth/plugins/admin/access"
import { nextCookies } from "better-auth/next-js"
import { username } from "better-auth/plugins"

import { db } from "@/lib/db"
import {
  authAccounts,
  authSessions,
  authVerifications,
  users,
} from "@/lib/db/schema"
import { sendPasswordResetEmail } from "@/lib/services/auth-email"

export const auth = betterAuth({
  appName: "School Management System",
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [process.env.BETTER_AUTH_URL ?? "http://localhost:3000"],
  database: drizzleAdapter(db, {
    provider: "sqlite",
    schema: {
      user: users,
      session: authSessions,
      account: authAccounts,
      verification: authVerifications,
    },
    transaction: true,
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: false,
    minPasswordLength: 12,
    maxPasswordLength: 128,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      try {
        await sendPasswordResetEmail({
          email: user.email,
          name: user.name,
          url,
        })
      } catch (error) {
        console.error("Password reset email delivery failed.", error)
      }
    },
  },
  session: {
    expiresIn: 60 * 60 * 8,
    updateAge: 60 * 60,
  },
  disabledPaths: ["/is-username-available"],
  plugins: [
    admin({
      defaultRole: "student",
      adminRoles: ["admin"],
      roles: {
        admin: defaultRoles.admin,
        teacher: defaultRoles.user,
        student: defaultRoles.user,
      },
    }),
    username({
      minUsernameLength: 3,
      maxUsernameLength: 32,
      usernameNormalization: (value) => value.toLowerCase(),
      usernameValidator: (value) => /^[a-zA-Z0-9_.-]+$/.test(value),
    }),
    nextCookies(),
  ],
})

export type AuthSession = typeof auth.$Infer.Session
