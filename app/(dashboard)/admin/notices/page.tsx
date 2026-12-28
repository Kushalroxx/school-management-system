import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { NoticeForm } from "@/components/admin/notices/noticeForm"
import { NoticeList } from "@/components/admin/notices/noticeList"
import { NoticeStats } from "@/components/admin/notices/noticeStats"
import { getAuth } from "@/lib/auth/config"
import {
  getActiveAcademicYear,
  getAdminNotices,
  getNoticeTargetingOptions,
  getStudentNotices,
} from "@/lib/notices/queries"

export default async function NoticesPage() {
  const requestHeaders = await headers()
  const auth = getAuth()
  const session = await auth.api.getSession({ headers: requestHeaders })
  if (!session) redirect("/login")

  const activeYear = await getActiveAcademicYear()
  if (!activeYear) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center shadow-xs">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground">
            !
          </div>
          <h1 className="mt-3 text-base font-semibold text-foreground">
            No Active Academic Year
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Set up and activate an academic year before publishing or viewing
            notices.
          </p>
        </div>
      </main>
    )
  }

  const isAdmin = session.user.role === "admin"

  if (isAdmin) {
    const [options, notices] = await Promise.all([
      getNoticeTargetingOptions(activeYear.id),
      getAdminNotices(activeYear.id),
    ])

    return (
      <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Notices &amp; Broadcasts
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Send targeted announcements to the whole school, a class, section,
              stream, or subject group.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center rounded-md border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-foreground">
              AY {activeYear.label}
            </span>
            <a
              href="#compose-notice"
              className="inline-flex items-center justify-center rounded-lg bg-primary px-3.5 py-2 text-xs font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              + New Notice
            </a>
          </div>
        </header>

        <NoticeStats notices={notices} academicYearLabel={activeYear.label} />

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="order-2 lg:order-1 lg:col-span-8">
            <NoticeList notices={notices} canDelete />
          </div>
          <div className="order-1 lg:order-2 lg:col-span-4">
            <NoticeForm academicYearId={activeYear.id} options={options} />
          </div>
        </div>
      </main>
    )
  }

  // Student / Teacher view
  const notices = await getStudentNotices(session.user.id, activeYear.id)

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Notices &amp; Broadcasts
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Announcements for your class, stream, and subjects.
          </p>
        </div>
        <span className="inline-flex w-fit items-center rounded-md border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-foreground">
          AY {activeYear.label}
        </span>
      </header>

      <NoticeList notices={notices} />
    </main>
  )
}