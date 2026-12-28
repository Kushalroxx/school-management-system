import { AdminStudentsDirectory } from "@/components/studentLifecycle/adminStudentsDirectory"
import { requireRole } from "@/lib/auth/session"
import { formatInr, type StudentStatus } from "@/lib/studentLifecycle/format"
import {
  getAdminStudentsDirectory,
  getStudentDirectoryFilterOptions,
  getStudentDirectorySummary,
  type StudentDirectoryFilters,
} from "@/lib/studentLifecycle/queries"

function parsePositiveInt(value: string | string[] | undefined): number | null {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null
  const num = Number(value)
  return num > 0 ? num : null
}

export default async function AdminStudentLifecyclePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  await requireRole("admin")
  const params = await searchParams

  const statusRaw = typeof params.status === "string" ? params.status : "all"
  const status: "all" | StudentStatus =
    statusRaw === "active" ||
    statusRaw === "graduated" ||
    statusRaw === "left"
      ? statusRaw
      : "all"

  const duesRaw = typeof params.dues === "string" ? params.dues : "all"
  const dues: "all" | "unpaid" | "cleared" =
    duesRaw === "unpaid" || duesRaw === "cleared" ? duesRaw : "all"

  const sortRaw = typeof params.sort === "string" ? params.sort : "name"
  const sort: StudentDirectoryFilters["sort"] =
    sortRaw === "balance_desc" ||
    sortRaw === "status_date" ||
    sortRaw === "student_number"
      ? sortRaw
      : "name"

  const filters: StudentDirectoryFilters = {
    q: typeof params.q === "string" ? params.q.slice(0, 120) : "",
    status,
    yearId: parsePositiveInt(params.yearId),
    classId: parsePositiveInt(params.classId),
    section: typeof params.section === "string" ? params.section.trim() : "",
    stream: typeof params.stream === "string" ? params.stream.trim() : "",
    subject: typeof params.subject === "string" ? params.subject.trim() : "",
    dues,
    sort,
    page: parsePositiveInt(params.page) ?? 1,
  }

  const [summary, options, directory] = await Promise.all([
    getStudentDirectorySummary(),
    getStudentDirectoryFilterOptions(),
    getAdminStudentsDirectory(filters),
  ])

  const filterKey = [
    filters.q,
    filters.status,
    filters.yearId ?? "",
    filters.classId ?? "",
    filters.section,
    filters.stream,
    filters.subject,
    filters.dues,
    filters.sort,
    directory.page,
  ].join("|")

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Students &amp; Archive
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Manage graduation and exits, spot unpaid balances, and search complete
          yearly history, receipts, sections, streams, and subjects.
        </p>
      </header>

      {/* School-Wide Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Total</p>
          <p className="mt-1 text-2xl font-bold text-foreground">
            {summary.total}
          </p>
          <p className="text-xs text-muted-foreground">All student records</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Active</p>
          <p className="mt-1 text-2xl font-bold text-foreground">
            {summary.active}
          </p>
          <p className="text-xs text-muted-foreground">Currently enrolled</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Graduated</p>
          <p className="mt-1 text-2xl font-bold text-primary">
            {summary.graduated}
          </p>
          <p className="text-xs text-muted-foreground">Archived alumni</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Left</p>
          <p className="mt-1 text-2xl font-bold text-muted-foreground">
            {summary.left}
          </p>
          <p className="text-xs text-muted-foreground">Exited records</p>
        </div>
        <div className="col-span-2 rounded-xl border border-border bg-card p-4 lg:col-span-1">
          <p className="text-xs font-medium text-muted-foreground">
            Unpaid balances
          </p>
          <p className="mt-1 text-xl font-bold text-destructive">
            {formatInr(summary.totalBalancePaise)}
          </p>
          <p className="text-xs text-muted-foreground">
            {summary.studentsWithDues}{" "}
            {summary.studentsWithDues === 1 ? "student" : "students"}
          </p>
        </div>
      </div>

      <AdminStudentsDirectory
        key={filterKey}
        filters={filters}
        options={options}
        rows={directory.rows}
        total={directory.total}
        page={directory.page}
        pageSize={directory.pageSize}
        totalPages={directory.totalPages}
      />
    </section>
  )
}