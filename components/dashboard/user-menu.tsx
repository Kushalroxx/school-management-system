import { logoutAction } from "@/app/actions/auth.actions"
import { Button } from "@/components/ui/button"

export function UserMenu() {
  return (
    <form action={logoutAction}>
      <Button size="sm" type="submit" variant="outline">
        Sign out
      </Button>
    </form>
  )
}
