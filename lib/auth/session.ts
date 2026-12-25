import "server-only"

import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { auth } from "@/lib/auth/config"
import type { UserRole } from "@/lib/auth/permissions"

export async function getCurrentSession() {
  return auth.api.getSession({ headers: await headers() })
}

export async function requireUser() {
  const session = await getCurrentSession()

  if (!session?.user?.id || session.user.banned) {
    redirect("/login")
  }

  return session.user
}

export async function requireRole(role: UserRole) {
  const user = await requireUser()

  if (user.role !== role) {
    redirect("/login?error=AccessDenied")
  }

  return { ...user, role }
}

export async function assertAdmin() {
  const session = await getCurrentSession()

  if (
    !session?.user?.id ||
    session.user.role !== "admin" ||
    session.user.banned
  ) {
    throw new Error(
      "Unauthorized: an active administrator session is required."
    )
  }

  return { ...session.user, role: "admin" }
}
