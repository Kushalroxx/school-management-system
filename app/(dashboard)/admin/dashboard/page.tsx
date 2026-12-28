import Link from "next/link"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import {
  ArrowRight,
  CalendarDays,
  ClipboardList,
  Megaphone,
} from "lucide-react"
import { ClassCapacityCard } from "@/components/admin/dashboard/classCapacityCard"
import { DashboardStats } from "@/components/admin/dashboard/dashboardStats"
import { getAuth } from "@/lib/auth/config"
import { getAdminDashboardData } from "@/lib/admin/dashboard/queries"
import { formatClassLabel } from "@/lib/studentLifecycle/format"

const STATUS_BADGE: Record<string, string> = {
  submitted: "bg-primary/10 text-primary",
  changes_needed: "bg-muted text-foreground",
  approved: "bg-primary/15 text-primary",
  rejected: "bg-destructive/10 text-destructive",
}

export default async function AdminDashboardPage() {
  const requestHeaders = await headers()
  const auth = getAuth()
  const session = await auth.api.getSession({ headers: requestHeaders })
  if (!session) redirect("/login")
  if (session.user.role !== "admin") redirect("/")

  const { activeYear, stats, classBreakdown, recentApplications, recentNotices } =
    await getAdminDashboardData()

  const pendingTasks = activeYear
    ? [
        {
          label: "Applications awaiting review",
          count: stats.pendingApplications,
          href: "/admin/admissions",
        },
        {
          label: "Changes requested from applicants",
          count: stats.changesNeededApplications,
          href: "/admin/admissions",
        },
        {
          label: "Approved applicants waiting for a section",
          count: stats.unplacedApprovedApplications,
          href: "/admin/admissions",
        },
        {
          label: "Exams with missing marks",
          count: stats.examsMissingMarks,
          href: "/admin/results",
        },
        {
          label: "Exams awaiting result publication",
          count: stats.resultsAwaitingPublication,
          href: "/admin/results",
        },
        {
          label: "Published results needing republish",
          count: stats.resultsNeedingRepublish,
          href: "/admin/results",
        },
      ].filter((task) => task.count > 0)
    : []

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Administration</p>
          <h1 className="mt-1 text-3xl font-semibold">Dashboard</h1>
          <p className="mt-2 text-muted-foreground">
            {activeYear
              ? `Live overview for Academic Year ${activeYear.label}.`
              : "Start by setting up the academic year and its offerings."}
          </p>
        </div>

        {activeYear && (
          <span className="inline-flex w-fit items-center rounded-md border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-foreground">
            AY {activeYear.label} ({activeYear.startDate} – {activeYear.endDate})
          </span>
        )}
      </div>

      {/* Quick Actions — preserves your existing Academic year setup card */}
      <div className="grid gap-4 md:grid-cols-3">
        <Link
          className="flex items-center justify-between gap-4 rounded-xl border bg-card p-5 transition-colors hover:bg-muted/40"
          href="/admin/academic-setup"
        >
          <span className="flex items-center gap-3">
            <CalendarDays
              aria-hidden="true"
              className="size-5 shrink-0 text-primary"
            />
            <span>
              <span className="block font-medium">Academic year setup</span>
              <span className="mt-1 block text-xs text-muted-foreground">
                Configure years, classes, subjects, fees and teachers.
              </span>
            </span>
          </span>
          <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>

        <Link
          className="flex items-center justify-between gap-4 rounded-xl border bg-card p-5 transition-colors hover:bg-muted/40"
          href="/admin/admissions"
        >
          <span className="flex items-center gap-3">
            <ClipboardList
              aria-hidden="true"
              className="size-5 shrink-0 text-primary"
            />
            <span>
              <span className="block font-medium">Admissions</span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {stats.pendingApplications} pending review
              </span>
            </span>
          </span>
          <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>

        <Link
          className="flex items-center justify-between gap-4 rounded-xl border bg-card p-5 transition-colors hover:bg-muted/40"
          href="/notices"
        >
          <span className="flex items-center gap-3">
            <Megaphone
              aria-hidden="true"
              className="size-5 shrink-0 text-primary"
            />
            <span>
              <span className="block font-medium">Notices &amp; Broadcasts</span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {stats.publishedNotices} published this year
              </span>
            </span>
          </span>
          <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      </div>

      {/* KPI Strip */}
      <DashboardStats stats={stats} />

      {/* Pending Tasks */}
      {activeYear ? (
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
          <h2 className="text-base font-semibold">Pending tasks</h2>
          {pendingTasks.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              All caught up — no pending tasks right now.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {pendingTasks.map((task) => (
                <li key={task.label}>
                  <Link
                    className="flex items-center justify-between gap-3 py-3 text-sm hover:text-primary"
                    href={task.href}
                  >
                    <span>{task.label}</span>
                    <span className="inline-flex items-center gap-2 font-semibold">
                      {task.count}
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {/* Class Capacity & Setup Readiness */}
      {activeYear && <ClassCapacityCard rows={classBreakdown} />}

      {/* Recent Activity */}
      {activeYear && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Recent Applications</h2>
              <Link
                href="/admin/admissions"
                className="text-xs font-medium text-primary hover:underline"
              >
                View all
              </Link>
            </div>

            {recentApplications.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                No applications submitted yet.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {recentApplications.map((app) => (
                  <li
                    key={app.id}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {app.applicantName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatClassLabel(app.className)} •{" "}
                        {new Date(app.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                        STATUS_BADGE[app.status] ?? "bg-muted text-foreground"
                      }`}
                    >
                      {app.status.replace("_", " ")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Recent Notices</h2>
              <Link
                href="/notices"
                className="text-xs font-medium text-primary hover:underline"
              >
                Manage
              </Link>
            </div>

            {recentNotices.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                No notices published yet.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {recentNotices.map((notice) => (
                  <li
                    key={notice.id}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {notice.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(notice.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium capitalize text-foreground">
                      {notice.targetType}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  )
}