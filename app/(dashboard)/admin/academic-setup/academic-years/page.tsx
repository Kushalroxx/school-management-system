import { activateAcademicYearAction } from "@/app/actions/academic-year"
import { AcademicYearForm } from "@/components/admin/academic-setup/academic-year-form"
import { Button } from "@/components/ui/button"
import { getAcademicYears } from "@/lib/services/academic"

export default async function AcademicYearsPage() {
  const years = await getAcademicYears()

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold">Academic years</h1>
        <p className="mt-2 text-muted-foreground">
          Create years and select which year is active for current setup work.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.8fr)]">
        <div className="rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Existing years</h2>
          {years.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No academic years have been created yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y">
              {years.map((year) => (
                <li
                  className="flex flex-wrap items-center justify-between gap-4 py-4"
                  key={year.id}
                >
                  <div>
                    <p className="font-medium">
                      {year.label}
                      {year.isActive ? (
                        <span className="ml-2 rounded-full bg-primary/10 px-2 py-1 text-xs text-primary">
                          Active
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {year.startDate} to {year.endDate}
                    </p>
                  </div>
                  {!year.isActive ? (
                    <form action={activateAcademicYearAction}>
                      <input name="yearId" type="hidden" value={year.id} />
                      <Button size="sm" type="submit" variant="outline">
                        Set active
                      </Button>
                    </form>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Create academic year</h2>
          <p className="mt-1 mb-5 text-sm text-muted-foreground">
            Only one academic year can be active at a time.
          </p>
          <AcademicYearForm />
        </div>
      </div>
    </section>
  )
}
