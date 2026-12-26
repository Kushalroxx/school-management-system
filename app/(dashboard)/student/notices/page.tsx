import { NoticeList } from "@/components/admin/notices/noticeList"
import { requireRole } from "@/lib/auth/session"
import {
  getActiveAcademicYear,
  getStudentNotices,
} from "@/lib/notices/queries"

export default async function StudentNoticesPage() {
  const user = await requireRole("student")
  const activeYear = await getActiveAcademicYear()

  if (!activeYear) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center shadow-xs">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground">
            !
          </div>
          <h1 className="mt-3 text-base font-semibold text-foreground">
            No Active Academic Year
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Notices will appear once the school activates the current academic
            year.
          </p>
        </div>
      </div>
    )
  }

  const notices = await getStudentNotices(user.id, activeYear.id)

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Notices &amp; Broadcasts
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Announcements for the school, your class, section, stream, and
            subjects.
          </p>
        </div>
        <span className="inline-flex w-fit items-center rounded-md border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-foreground">
          AY {activeYear.label}
        </span>
      </header>

      <NoticeList notices={notices} />
    </section>
  )
}