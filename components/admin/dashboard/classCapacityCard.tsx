import { AlertCircle, CheckCircle2 } from "lucide-react"

type ClassRow = {
  id: number
  className: string
  sectionCount: number
  subjectCount: number
  enrolled: number
  seats: number
  hasBoardRules: boolean
  hasFeeStructure: boolean
}

export function ClassCapacityCard({ rows }: { rows: ClassRow[] }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold">
            Class Capacity &amp; Setup Status
          </h2>
          <p className="text-xs text-muted-foreground">
            Seat occupancy and configuration readiness per class.
          </p>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          No classes added to the active academic year yet.
        </p>
      ) : (
        <div className="mt-4 divide-y divide-border">
          {rows.map((row) => {
            const pct =
              row.seats > 0
                ? Math.min(100, Math.round((row.enrolled / row.seats) * 100))
                : 0
            const isReady =
              row.sectionCount > 0 &&
              row.subjectCount > 0 &&
              row.hasBoardRules &&
              row.hasFeeStructure

            return (
              <div
                key={row.id}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">
                      Class {row.className}
                    </span>
                    {isReady ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                        <CheckCircle2 className="size-3" />
                        Ready
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-medium text-destructive">
                        <AlertCircle className="size-3" />
                        Setup incomplete
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {row.sectionCount} sections • {row.subjectCount} subjects
                    {!row.hasBoardRules && " • Missing board rules"}
                    {!row.hasFeeStructure && " • Missing fees"}
                  </p>
                </div>

                <div className="w-full sm:w-44">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Seats</span>
                    <span className="font-medium text-foreground">
                      {row.enrolled} / {row.seats}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}