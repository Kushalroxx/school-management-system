import { UserMenu } from "@/components/dashboard/user-menu"
import type { UserRole } from "@/lib/auth/permissions"

const roleLabels: Record<UserRole, string> = {
  admin: "Administrator",
  teacher: "Teacher",
  student: "Student",
}

export function Header({ name, role }: { name: string; role: UserRole }) {
  return (
    <header className="flex min-h-16 items-center justify-between gap-4 border-b bg-background px-4 py-3 sm:px-6 print:hidden">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="text-xs text-muted-foreground">{roleLabels[role]}</p>
      </div>
      <UserMenu />
    </header>
  )
}
