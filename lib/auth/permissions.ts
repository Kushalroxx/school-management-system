export const userRoles = ["admin", "teacher", "student"] as const

export type UserRole = (typeof userRoles)[number]

export function isUserRole(value: unknown): value is UserRole {
  return userRoles.some((role) => role === value)
}
