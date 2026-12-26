import "server-only"

import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { getAuth } from "@/lib/auth/config"
import type { UserRole } from "@/lib/auth/permissions"

export async function getSessionFromHeaders(requestHeaders: Headers) {
  return getAuth().api.getSession({ headers: requestHeaders })
}

export async function getCurrentSession() {
  const requestHeaders = await headers()
  return getSessionFromHeaders(requestHeaders)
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

export async function assertStaff() {
  const session = await getCurrentSession()
  const role = session?.user?.role

  if (
    !session?.user?.id ||
    session.user.banned ||
    (role !== "admin" && role !== "teacher")
  ) {
    throw new Error(
      "Unauthorized: an active teacher or administrator session is required."
    )
  }

  return { ...session.user, role: role as "admin" | "teacher" }
}
