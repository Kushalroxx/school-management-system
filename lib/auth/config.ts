import "server-only"

import { drizzleAdapter } from "@better-auth/drizzle-adapter"
import { getCloudflareContext } from "@opennextjs/cloudflare"
import { betterAuth } from "better-auth"
import { nextCookies } from "better-auth/next-js"
import { admin, username } from "better-auth/plugins"
import { defaultRoles } from "better-auth/plugins/admin/access"
import { cache } from "react"

import { getDb, type Database } from "@/lib/db"
import {
  authAccounts,
  authSessions,
  authVerifications,
  users,
} from "@/lib/db/schema"
import { sendPasswordResetEmail } from "@/lib/services/auth-email"

type AuthRuntimeEnv = {
  BETTER_AUTH_SECRET?: string
  BETTER_AUTH_URL?: string
}

export function createAuth(db: Database, env?: AuthRuntimeEnv) {
  const baseURL =
    env?.BETTER_AUTH_URL ??
    process.env.BETTER_AUTH_URL ??
    "http://localhost:3000"
  const secret = env?.BETTER_AUTH_SECRET ?? process.env.BETTER_AUTH_SECRET

  return betterAuth({
    appName: "School Management System",
    baseURL,
    secret,
    trustedOrigins: [baseURL],
    database: drizzleAdapter(db, {
      provider: "sqlite",
      schema: {
        user: users,
        session: authSessions,
        account: authAccounts,
        verification: authVerifications,
      },
      transaction: false,
    }),
    advanced: {
      ipAddress: {
        ipAddressHeaders: ["cf-connecting-ip"],
      },
    },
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
}

export const getAuth = cache(() => {
  const { env } = getCloudflareContext()
  const db = getDb()
  return createAuth(db, env as AuthRuntimeEnv)
})

export type AuthSession = ReturnType<typeof createAuth>["$Infer"]["Session"]
