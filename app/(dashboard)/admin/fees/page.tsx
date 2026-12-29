import { FeesWorkspace } from "@/components/admin/fees/feesWorkspace"
import { getFeeManagementData } from "@/lib/services/fees"

export default async function AdminFeesPage() {
  const data = await getFeeManagementData()

  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <p className="text-sm font-medium text-primary">Administration</p>
        <h1 className="text-2xl font-semibold sm:text-3xl">
          Fees and receipts
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Create semester dues, record office payments, and print receipts for
          placed students.
        </p>
      </header>

      <FeesWorkspace
        dues={data.dues}
        hasActiveYear={Boolean(data.activeYear)}
        students={data.students}
      />
    </section>
  )
}