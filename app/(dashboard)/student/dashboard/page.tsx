import Link from "next/link"
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  FileCheck2,
  GraduationCap,
  Hash,
  IdCard,
  IndianRupee,
  Megaphone,
} from "lucide-react"
import { requireRole } from "@/lib/auth/session"
import { getStudentDashboardData } from "@/lib/student/queries"
import { formatClassLabel, formatInr } from "@/lib/studentLifecycle/format"

const APPLICATION_STATUS_STYLE: Record<string, string> = {
  submitted: "bg-primary/10 text-primary",
  changes_needed: "bg-muted text-foreground",
  approved: "bg-primary/15 text-primary",
  rejected: "bg-destructive/10 text-destructive",
}

export default async function StudentDashboardPage() {
  const user = await requireRole("student")
  const data = await getStudentDashboardData(user.id)

  const pendingTasks: Array<{ label: string; href: string }> = []
  const latestApplication = data.latestApplication
  const canSubmit = !data.studentStatus || data.studentStatus === "active"
  if (canSubmit) {
    if (latestApplication && latestApplication.status === "changes_needed") {
      pendingTasks.push({
        label: "Update your admission application with the requested changes",
        href: `/student/admissions/apply?applicationId=${latestApplication.id}`,
      })
    } else if (!data.enrollment) {
      if (!latestApplication) {
        pendingTasks.push({
          label: "Submit your admission application",
          href: "/student/admissions/apply",
        })
      } else if (latestApplication.status === "submitted") {
        pendingTasks.push({
          label: "Your application is waiting for school review",
          href: "/student/admissions",
        })
      } else if (latestApplication.status === "approved") {
        pendingTasks.push({
          label: "Approved — waiting for section placement",
          href: "/student/admissions",
        })
      }
    }
    if (data.pendingProgression) {
      pendingTasks.push({
        label:
          data.pendingProgression.status === "choice_submitted"
            ? `Check your ${data.pendingProgression.targetYearLabel} ${data.pendingProgression.targetClassName} choices while awaiting approval`
            : `Choose your ${data.pendingProgression.targetYearLabel} ${data.pendingProgression.targetClassName} stream and subjects`,
        href: "/student/progression",
      })
    }
  }
  if (
    canSubmit &&
    data.enrollment &&
    data.attendance.overall.totalDays === 0
  ) {
    pendingTasks.push({
      label: "No attendance recorded yet for this session",
      href: "/student/attendance",
    })
  }
  if (
    canSubmit &&
    data.enrollment &&
    data.publishedResultsCount === 0
  ) {
    pendingTasks.push({
      label: "Results have not been published yet",
      href: "/student/results",
    })
  }
  if (
    canSubmit &&
    data.enrollment &&
    data.attendance.hasEnrollment &&
    data.attendance.overall.totalDays > 0 &&
    data.attendance.monthly.totalDays === 0
  ) {
    pendingTasks.push({
      label: "No attendance recorded this month yet",
      href: "/student/attendance",
    })
  }

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">
            Welcome, {user.name ?? "Student"}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Student Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track your placement, approved subjects, admissions, and school
            announcements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {data.activeYear && (
            <span className="inline-flex items-center rounded-md border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-foreground">
              AY {data.activeYear.label}
            </span>
          )}
          <Link
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            href="/student/admissions"
          >
            Open admissions
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              Student ID
            </p>
            <Hash className="size-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-xl font-bold tracking-tight text-foreground">
            {data.studentNumber ?? "Pending"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {data.enrollment
              ? `Roll No. ${data.enrollment.rollNumber}`
              : "Assigned after admission"}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              {canSubmit
                ? "Current Placement"
                : "Last Placement"}
            </p>
            <GraduationCap className="size-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-xl font-bold tracking-tight text-foreground">
            {data.enrollment
              ? `${formatClassLabel(data.enrollment.className)} • ${data.enrollment.sectionName}`
              : "Not Placed"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {data.enrollment?.streamName
              ? `${data.enrollment.streamName} Stream`
              : "General"}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              Approved Subjects
            </p>
            <BookOpen className="size-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-xl font-bold tracking-tight text-foreground">
            {data.subjects.length}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Active for this year
          </p>
        </div>

        <Link
          href="/student/notices"
          className="rounded-xl border border-border bg-card p-5 shadow-xs transition-colors hover:bg-muted/40"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">Notices</p>
            <Megaphone className="size-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-xl font-bold tracking-tight text-foreground">
            {data.totalNotices}
          </p>
          <p className="mt-1 text-xs text-primary">View all announcements →</p>
        </Link>

        <Link
          href="/student/attendance"
          className="rounded-xl border border-border bg-card p-5 shadow-xs transition-colors hover:bg-muted/40"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              Attendance
            </p>
            <CalendarCheck className="size-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-xl font-bold tracking-tight text-foreground">
            {data.attendance.overall.totalDays > 0
              ? `${data.attendance.overall.percentage}%`
              : "No data"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {data.attendance.overall.totalDays > 0
              ? `This month: ${data.attendance.monthly.percentage}% (${data.attendance.monthly.totalDays} day${data.attendance.monthly.totalDays === 1 ? "" : "s"})`
              : "Session attendance so far"}
          </p>
        </Link>

        <Link
          href="/student/results"
          className="rounded-xl border border-border bg-card p-5 shadow-xs transition-colors hover:bg-muted/40"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">Results</p>
            <ClipboardList className="size-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-xl font-bold tracking-tight text-foreground">
            {data.latestPublishedResult
              ? `${data.latestPublishedResult.percentage}% · ${data.latestPublishedResult.grade}`
              : "Pending"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {data.latestPublishedResult
              ? `Semester ${data.latestPublishedResult.semester} · ${
                  data.latestPublishedResult.passed ? "Pass" : "Fail"
                } · ${data.publishedResultsCount} published`
              : "No published results yet"}
          </p>
        </Link>

        <Link
          href="/student/fees"
          className="rounded-xl border border-border bg-card p-5 shadow-xs transition-colors hover:bg-muted/40"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              Fee Balance
            </p>
            <IndianRupee className="size-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-xl font-bold tracking-tight text-foreground">
            {formatInr(data.feeBalancePaise)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {data.feeBalancePaise > 0
              ? "Outstanding balance · View fees →"
              : "All dues cleared · View fees →"}
          </p>
        </Link>

        <Link
          href="/student/admit-cards"
          className="rounded-xl border border-border bg-card p-5 shadow-xs transition-colors hover:bg-muted/40"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              Admit Card
            </p>
            <IdCard className="size-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-xl font-bold tracking-tight text-foreground">
            {data.admitCardSummary.ready > 0
              ? `${data.admitCardSummary.ready} Ready`
              : data.admitCardSummary.pending > 0
                ? "Pending"
                : data.admitCardSummary.total > 0
                  ? "Locked"
                  : "Not available"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {data.admitCardSummary.ready > 0
              ? `Semester ${data.admitCardSummary.nextSemester} ready to download`
              : data.admitCardSummary.pending > 0
                ? "Exception request awaiting review"
                : data.admitCardSummary.total > 0
                  ? "Clear dues or request an exception"
                  : "No exams scheduled yet"}
          </p>
        </Link>
      </div>

      {/* Pending Tasks */}
      {data.activeYear ? (
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
          <h2 className="text-base font-semibold text-foreground">
            Pending tasks
          </h2>
          {pendingTasks.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              All caught up — nothing pending right now.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {pendingTasks.map((task) => (
                <li key={task.label}>
                  <Link
                    className="flex items-center justify-between gap-3 py-2.5 text-sm hover:text-primary"
                    href={task.href}
                  >
                    <span>{task.label}</span>
                    <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Recent Notices */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Recent Notices
              </h2>
              <p className="text-xs text-muted-foreground">
                Announcements targeted to you.
              </p>
            </div>
            <Link
              href="/student/notices"
              className="text-xs font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </div>

          {data.recentNotices.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-border bg-muted/20 p-6 text-center">
              <p className="text-sm font-medium text-foreground">
                No notices yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                School and class announcements will show up here.
              </p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-border">
              {data.recentNotices.map((notice) => (
                <li key={notice.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="rounded-md bg-primary/10 px-2 py-0.5 font-medium text-primary">
                      {notice.targetLabel}
                    </span>
                    <time className="text-muted-foreground">
                      {new Date(notice.createdAt).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </time>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-foreground">
                    {notice.title}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {notice.body}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Right: Subjects or Admission Status */}
        <div className="space-y-6 lg:col-span-5">
          {data.latestApplication && (
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <FileCheck2 className="size-4 text-primary" />
                  Admission Status
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${APPLICATION_STATUS_STYLE[data.latestApplication.status] ??
                    "bg-muted text-foreground"
                    }`}
                >
                  {data.latestApplication.status.replace("_", " ")}
                </span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Applied for{" "}
                {formatClassLabel(data.latestApplication.className)}
              </p>
              {data.latestApplication.adminMessage && (
                <p className="mt-2 rounded-lg bg-muted/50 p-3 text-xs text-foreground">
                  {data.latestApplication.adminMessage}
                </p>
              )}
              <Link
                href="/student/admissions"
                className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                Go to applicant portal
                <ArrowRight className="size-3" />
              </Link>
            </div>
          )}

          <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
            <h2 className="text-base font-semibold text-foreground">
              Your Subjects
            </h2>
            {data.subjects.length === 0 ? (
              <p className="mt-3 text-xs text-muted-foreground">
                Your approved subjects will appear here once your enrollment is
                confirmed.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {data.subjects.map((sub) => (
                  <li
                    key={sub.id}
                    className="flex items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {sub.name}
                      </p>
                      <p className="text-xs text-muted-foreground">{sub.code}</p>
                    </div>
                    <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium capitalize text-muted-foreground">
                      {sub.category}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
