import Link from "next/link"
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CircleDollarSign,
  GraduationCap,
  Receipt,
} from "lucide-react"
import { PrintButton } from "@/components/print-button"
import { RecordPaymentForm } from "@/components/admin/fees/record-payment-form"
import { StudentStatusControl } from "@/components/studentLifecycle/studentStatusControl"
import { requireRole } from "@/lib/auth/session"
import {
  formatDateTimeIst,
  formatClassLabel,
  formatInr,
  formatStatusDate,
  getStatusLabel,
} from "@/lib/studentLifecycle/format"
import { getStudentArchiveDetail } from "@/lib/studentLifecycle/queries"

const CATEGORY_LABEL: Record<
  "language" | "compulsory" | "elective" | "additional",
  string
> = {
  language: "Language",
  compulsory: "Compulsory",
  elective: "Elective",
  additional: "Additional",
}

function getTodayDisplayIst(): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date())
}

function getDocumentHeading(status: "active" | "graduated" | "left"): string {
  switch (status) {
    case "graduated":
      return "Student Graduation & Cumulative Record"
    case "left":
      return "Student Exit & Cumulative Record"
    default:
      return "Official Student Cumulative Record"
  }
}

export default async function AdminStudentLifecycleDetailPage({
  params,
}: {
  params: Promise<{ userId: string }>
}) {
  await requireRole("admin")
  const { userId: rawUserId } = await params
  const userId = decodeURIComponent(rawUserId)
  const data = await getStudentArchiveDetail(userId)

  if (!data) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-border bg-card p-6 text-center shadow-xs">
        <h1 className="text-base font-semibold text-foreground">
          Student record not found
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          No student profile exists for that identifier.
        </p>
        <Link
          href="/admin/student-lifecycle"
          className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-medium text-primary-foreground hover:opacity-90"
        >
          <ArrowLeft className="size-3.5" />
          Back to Students
        </Link>
      </div>
    )
  }

  const { profile, feeSummary, openPromotions, history, dues, receipts } = data

  const schoolName = process.env.NEXT_PUBLIC_SCHOOL_NAME ?? "Institution Name"
  const schoolAddress = process.env.NEXT_PUBLIC_SCHOOL_ADDRESS ?? ""
  const schoolAffiliation = process.env.NEXT_PUBLIC_SCHOOL_AFFILIATION ?? ""
  const schoolLogoUrl = process.env.NEXT_PUBLIC_SCHOOL_LOGO_URL ?? ""
  const printedOn = getTodayDisplayIst()

  return (
    <section className="space-y-6 print:space-y-0">
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 12mm;
          }
          html,
          body {
            background: #ffffff !important;
            color: #000000 !important;
          }
          .official-record-print table {
            border-collapse: collapse;
          }
          .official-record-print thead {
            display: table-header-group;
          }
          .official-record-print tr {
            break-inside: avoid;
            page-break-inside: avoid;
          }
        }
      `}</style>

      {/* =========================================================
          SCREEN VIEW (Interactive Admin Dashboard)
          ========================================================= */}
      <div className="space-y-6 print:hidden">
        {/* Top Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/admin/student-lifecycle"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground hover:text-primary"
          >
            <ArrowLeft className="size-3.5" />
            Back to Students &amp; Archive
          </Link>
          <PrintButton label="Print Official Record" />
        </div>

        {/* Identity & Status Card */}
        <div className="space-y-5 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted text-xs text-muted-foreground">
                {profile.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.photoUrl}
                    alt={profile.name}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  "No photo"
                )}
              </div>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight text-foreground">
                    {profile.name}
                  </h1>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      profile.status === "graduated"
                        ? "bg-primary/10 text-primary"
                        : profile.status === "left"
                          ? "bg-muted text-muted-foreground"
                          : "border border-border bg-background text-foreground"
                    }`}
                  >
                    {getStatusLabel(profile.status)}
                  </span>
                </div>
                <p className="font-mono text-sm font-semibold text-muted-foreground">
                  {profile.studentNumber}
                </p>
                <p className="text-xs text-muted-foreground">{profile.email}</p>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-muted/30 px-4 py-3 text-left sm:text-right">
              <p className="text-[11px] font-medium text-muted-foreground">
                Total Unpaid Balance
              </p>
              <p
                className={`mt-0.5 text-xl font-bold ${
                  feeSummary.totalBalancePaise > 0
                    ? "text-destructive"
                    : "text-primary"
                }`}
              >
                {formatInr(feeSummary.totalBalancePaise)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {feeSummary.dueCount === 0
                  ? "No fee dues recorded"
                  : `${feeSummary.unpaidDues.length} unpaid of ${feeSummary.dueCount} dues`}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-4 border-t border-border pt-4 text-xs sm:grid-cols-4">
            <div>
              <dt className="text-muted-foreground">Guardian</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {profile.guardianName || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Guardian Phone</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {profile.guardianPhone || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Date of Birth</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {profile.dateOfBirth
                  ? formatStatusDate(profile.dateOfBirth)
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Address</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {profile.address || "—"}
              </dd>
            </div>
          </dl>

          {/* Exit / Graduation Details */}
          {profile.status !== "active" && (
            <div className="rounded-lg border border-border bg-muted/40 p-3.5 text-xs">
              <p className="font-semibold text-foreground">
                {profile.status === "graduated"
                  ? "Graduation Record"
                  : "Exit Record"}
                {profile.statusChangedAt
                  ? ` — ${formatStatusDate(profile.statusChangedAt)}`
                  : ""}
              </p>
              <p className="mt-1 text-muted-foreground">
                {profile.exitReason || "No reason/note recorded."}
              </p>
            </div>
          )}

          {/* Open Year-End Promotion Warning */}
          {openPromotions.length > 0 && (
            <div className="flex flex-col gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold text-foreground">
                  Open Year-end record ({openPromotions.length})
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  {openPromotions
                    .map(
                      (p) =>
                        `${p.sourceYearLabel}: ${p.decision} (${p.status.replaceAll("_", " ")})`
                    )
                    .join(" • ")}
                </p>
              </div>
              <Link
                href="/admin/year-end"
                className="inline-flex h-8 w-fit shrink-0 items-center rounded-md border border-border bg-card px-3 font-medium text-foreground hover:bg-muted"
              >
                Open Year end
              </Link>
            </div>
          )}

          {/* Prominent Unpaid Balance Warning */}
          {feeSummary.totalBalancePaise > 0 && (
            <div className="flex flex-col gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
                <div>
                  <p className="font-semibold text-destructive">
                    Pending balance: {formatInr(feeSummary.totalBalancePaise)}
                  </p>
                  <p className="text-foreground">
                    {feeSummary.unpaidDues.length} semester{" "}
                    {feeSummary.unpaidDues.length === 1 ? "due" : "dues"} remain
                    unpaid. Collect payments before clearing graduation/exit if
                    required.
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href="#fees-section"
                  className="rounded-md border border-destructive/30 bg-card px-2.5 py-1.5 font-medium text-foreground hover:bg-muted"
                >
                  View dues
                </a>
                <Link
                  href="/admin/fees"
                  className="rounded-md bg-destructive px-2.5 py-1.5 font-medium text-destructive-foreground hover:opacity-90"
                >
                  Open Fees
                </Link>
              </div>
            </div>
          )}

          {/* Status Transition Controls */}
          <div className="space-y-2 border-t border-border pt-4">
            <StudentStatusControl
              userId={profile.userId}
              studentName={profile.name}
              currentStatus={profile.status}
              currentDate={profile.statusChangedAt}
              currentReason={profile.exitReason}
              totalBalancePaise={feeSummary.totalBalancePaise}
              unpaidDues={feeSummary.unpaidDues}
              openPromotionCount={openPromotions.length}
            />
            <p className="text-[11px] text-muted-foreground">
              For standard end-of-session graduation, use{" "}
              <Link
                href="/admin/year-end"
                className="font-medium text-primary hover:underline"
              >
                Year end
              </Link>
              . Use &ldquo;Mark Graduated&rdquo; here only for manual overrides.
            </p>
          </div>
        </div>

        {/* Yearly Enrollment History */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <GraduationCap className="size-5 text-primary" />
            <h2 className="text-lg font-semibold text-foreground">
              Yearly History ({history.length}{" "}
              {history.length === 1 ? "year" : "years"})
            </h2>
          </div>

          {history.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center text-xs text-muted-foreground">
              No academic year enrollments recorded for this student.
            </div>
          ) : (
            <div className="space-y-4">
              {history.map((enr) => (
                <div
                  key={enr.applicationId}
                  className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-foreground">
                          Academic Year {enr.academicYearLabel}
                        </h3>
                        {enr.isActiveYear && (
                          <span className="rounded bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                            Active session
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm text-foreground">
                        {formatClassLabel(enr.className)} • Section{" "}
                        {enr.sectionName} •{" "}
                        {enr.streamName ?? "General (No stream)"} • Roll{" "}
                        <span className="font-mono font-semibold">
                          {enr.rollNumber}
                        </span>
                      </p>
                    </div>

                    <div className="text-left text-xs text-muted-foreground sm:text-right">
                      <p className="capitalize">Source: {enr.source}</p>
                      <p>
                        Attendance:{" "}
                        <strong className="text-foreground">
                          {enr.attendance.total > 0
                            ? `${enr.attendance.percentage}% (${enr.attendance.present}/${enr.attendance.total})`
                            : "No data"}
                        </strong>
                      </p>
                    </div>
                  </div>

                  {/* Subjects */}
                  <div>
                    <p className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                      Selected Subjects ({enr.subjects.length})
                    </p>
                    {enr.subjects.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No subjects recorded for this enrollment.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {enr.subjects.map((sub) => (
                          <span
                            key={sub.subjectId}
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/40 px-2 py-1 text-xs"
                          >
                            <span className="font-mono font-semibold text-foreground">
                              {sub.code}
                            </span>
                            <span className="text-muted-foreground">
                              {sub.name}
                            </span>
                            <span className="text-[10px] capitalize text-muted-foreground">
                              ({sub.category})
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Published Results */}
                  {enr.results.length > 0 && (
                    <div className="space-y-2 border-t border-border/70 pt-3">
                      <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        Published Results
                      </p>
                      <div className="space-y-2">
                        {enr.results.map((res) => (
                          <details
                            key={res.examId}
                            className="rounded-lg border border-border bg-muted/20 p-3 text-xs"
                          >
                            <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 font-medium text-foreground">
                              <span>Semester {res.semester}</span>
                              <span className="flex items-center gap-2">
                                <span>
                                  {res.totalScore}/{res.totalMaxMarks} (
                                  {res.percentage}%) • Grade {res.grade}
                                </span>
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                    res.passed
                                      ? "bg-primary/10 text-primary"
                                      : "bg-destructive/10 text-destructive"
                                  }`}
                                >
                                  {res.passed ? "Passed" : "Failed"}
                                </span>
                              </span>
                            </summary>
                            {res.subjects.length > 0 && (
                              <div className="mt-2 overflow-x-auto border-t border-border pt-2">
                                <table className="w-full text-left text-xs">
                                  <thead>
                                    <tr className="text-muted-foreground">
                                      <th className="py-1 font-medium">
                                        Subject
                                      </th>
                                      <th className="py-1 text-right font-medium">
                                        Score
                                      </th>
                                      <th className="py-1 text-right font-medium">
                                        %
                                      </th>
                                      <th className="py-1 text-right font-medium">
                                        Grade
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-border/60">
                                    {res.subjects.map((subj) => (
                                      <tr key={subj.subjectId}>
                                        <td className="py-1">
                                          <span className="font-mono font-semibold">
                                            {subj.code}
                                          </span>{" "}
                                          {subj.name}
                                        </td>
                                        <td className="py-1 text-right">
                                          {subj.isAbsent
                                            ? "AB"
                                            : `${subj.score ?? 0}/${subj.maxMarks}`}
                                        </td>
                                        <td className="py-1 text-right">
                                          {subj.percentage}%
                                        </td>
                                        <td className="py-1 text-right font-semibold">
                                          {subj.grade}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </details>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Fee Dues & Receipts Ledger */}
        <div id="fees-section" className="grid gap-6 lg:grid-cols-2">
          {/* Fee Dues */}
          <div className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CircleDollarSign className="size-4 text-primary" />
                <h2 className="text-base font-semibold text-foreground">
                  Fee Ledger ({dues.length})
                </h2>
              </div>
              <span className="text-xs text-muted-foreground">
                Paid {formatInr(feeSummary.totalPaidPaise)} /{" "}
                {formatInr(feeSummary.totalBilledPaise)}
              </span>
            </div>

            {dues.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No fee dues generated for this student.
              </p>
            ) : (
              <div className="space-y-2.5">
                {dues.map((due) => (
                  <details
                    key={due.id}
                    className="rounded-lg border border-border p-3 text-xs"
                  >
                    <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-foreground">
                          AY {due.academicYearLabel} •{" "}
                          {formatClassLabel(due.className)}
                          {due.sectionName ? ` (${due.sectionName})` : ""} • Sem{" "}
                          {due.semester}
                        </p>
                        <p className="text-muted-foreground">
                          Billed {formatInr(due.totalPaise)} • Paid{" "}
                          {formatInr(due.paidPaise)}
                        </p>
                      </div>
                      {due.balancePaise > 0 ? (
                        <span className="rounded-md bg-destructive/10 px-2 py-0.5 font-semibold text-destructive">
                          {formatInr(due.balancePaise)} due
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 font-semibold text-primary">
                          <CheckCircle2 className="size-3" />
                          Paid
                        </span>
                      )}
                    </summary>
                    {due.items.length > 0 && (
                      <ul className="mt-2 space-y-1 border-t border-border pt-2 text-muted-foreground">
                        {due.items.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-2"
                          >
                            <span>{item.description}</span>
                            <span className="font-medium text-foreground">
                              {formatInr(item.amountPaise)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {due.balancePaise > 0 ? (
                      <div className="mt-3 border-t border-border pt-3">
                        <p className="mb-2 font-medium text-foreground">
                          Record payment for this historical due
                        </p>
                        <RecordPaymentForm
                          dues={[
                            {
                              id: due.id,
                              studentName: profile.name,
                              studentNumber: profile.studentNumber,
                              semester: due.semester,
                              balancePaise: due.balancePaise,
                            },
                          ]}
                        />
                      </div>
                    ) : null}
                  </details>
                ))}
              </div>
            )}
          </div>

          {/* Receipts Archive */}
          <div className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Receipt className="size-4 text-primary" />
                <h2 className="text-base font-semibold text-foreground">
                  Receipts Archive ({receipts.length})
                </h2>
              </div>
            </div>

            {receipts.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No payment receipts recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-2 font-medium">Receipt No.</th>
                      <th className="py-2 pr-2 font-medium">Session / Class</th>
                      <th className="py-2 pr-2 text-right font-medium">
                        Amount
                      </th>
                      <th className="py-2 text-right font-medium">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {receipts.map((rec) => (
                      <tr key={rec.id} className="align-top">
                        <td className="py-2.5 pr-2">
                          <p className="font-mono font-semibold text-foreground">
                            {rec.receiptNumber}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {formatDateTimeIst(rec.issuedAt)}
                          </p>
                        </td>
                        <td className="py-2.5 pr-2">
                          <p className="text-foreground">
                            {rec.academicYearLabel} • Sem {rec.semester}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {formatClassLabel(rec.className)}, Sec{" "}
                            {rec.sectionName}
                          </p>
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-2 text-right font-semibold text-primary">
                          {formatInr(rec.amountPaise)}
                        </td>
                        <td className="whitespace-nowrap py-2.5 text-right text-muted-foreground">
                          {formatInr(rec.balancePaise)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* =========================================================
          OFFICIAL PRINT DOCUMENT (Pure B&W A4 Transcript / Archive)
          ========================================================= */}
      <article className="official-record-print hidden bg-white text-black print:block">
        {/* Institutional Masthead */}
        <header className="flex items-center gap-3 pb-3">
          {schoolLogoUrl && (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={schoolLogoUrl}
                alt={`${schoolName} logo`}
                className="h-16 w-16 object-contain"
              />
            </div>
          )}

          <div className="min-w-0 flex-1 text-center">
            <h1 className="font-serif text-[20px] leading-tight font-bold tracking-wide text-black uppercase">
              {schoolName}
            </h1>
            {schoolAddress && (
              <p className="mt-0.5 text-[10.5px] text-[#222222]">
                {schoolAddress}
              </p>
            )}
            {schoolAffiliation && (
              <p className="mt-0.5 text-[9.5px] font-medium tracking-wide text-[#333333] uppercase">
                {schoolAffiliation}
              </p>
            )}
          </div>

          {schoolLogoUrl && <div className="w-16 shrink-0" />}
        </header>

        {/* Title Band */}
        <div className="border-y-2 border-black py-1.5 text-center">
          <p className="font-serif text-[13px] font-bold tracking-[0.14em] text-black uppercase">
            {getDocumentHeading(profile.status)}
          </p>
          <p className="mt-0.5 text-[10px] font-semibold text-[#222222]">
            Permanent Academic, Attendance &amp; Financial Archive Extract
          </p>
        </div>

        {/* Reference Strip */}
        <div className="flex items-center justify-between gap-4 border-b border-black py-1.5 text-[10.5px]">
          <div>
            <span className="font-semibold text-[#333333]">Student ID: </span>
            <span className="font-mono font-bold text-black tabular-nums">
              {profile.studentNumber}
            </span>
          </div>
          <div>
            <span className="font-semibold text-[#333333]">Status: </span>
            <span className="font-bold text-black uppercase">
              {getStatusLabel(profile.status)}
              {profile.status !== "active" && profile.statusChangedAt
                ? ` (${formatStatusDate(profile.statusChangedAt)})`
                : ""}
            </span>
          </div>
          <div>
            <span className="font-semibold text-[#333333]">Issued On: </span>
            <span className="font-medium text-black tabular-nums">
              {printedOn}
            </span>
          </div>
        </div>

        {/* Section 1: Candidate Particulars + Photo */}
        <section className="mt-4 break-inside-avoid">
          <h2 className="mb-1.5 font-serif text-[11px] font-bold tracking-wider text-black uppercase">
            1. Student Particulars
          </h2>
          <div className="flex items-start gap-4">
            <table className="min-w-0 flex-1 border border-black bg-white text-[10.5px]">
              <tbody>
                <tr>
                  <th className="w-32 border border-black px-2 py-1.5 text-left font-semibold">
                    Student Name
                  </th>
                  <td
                    colSpan={3}
                    className="border border-black px-2 py-1.5 text-[12px] font-bold tracking-wide uppercase"
                  >
                    {profile.name}
                  </td>
                </tr>
                <tr>
                  <th className="border border-black px-2 py-1.5 text-left font-semibold">
                    Guardian&apos;s Name
                  </th>
                  <td className="border border-black px-2 py-1.5 uppercase">
                    {profile.guardianName || "—"}
                  </td>
                  <th className="w-28 border border-black px-2 py-1.5 text-left font-semibold">
                    Guardian Phone
                  </th>
                  <td className="border border-black px-2 py-1.5 tabular-nums">
                    {profile.guardianPhone || "—"}
                  </td>
                </tr>
                <tr>
                  <th className="border border-black px-2 py-1.5 text-left font-semibold">
                    Date of Birth
                  </th>
                  <td className="border border-black px-2 py-1.5 tabular-nums">
                    {profile.dateOfBirth
                      ? formatStatusDate(profile.dateOfBirth)
                      : "—"}
                  </td>
                  <th className="border border-black px-2 py-1.5 text-left font-semibold">
                    Record Created
                  </th>
                  <td className="border border-black px-2 py-1.5 tabular-nums">
                    {formatStatusDate(profile.createdAt)}
                  </td>
                </tr>
                <tr>
                  <th className="border border-black px-2 py-1.5 text-left font-semibold">
                    Email Address
                  </th>
                  <td colSpan={3} className="border border-black px-2 py-1.5">
                    {profile.email}
                  </td>
                </tr>
                <tr>
                  <th className="border border-black px-2 py-1.5 text-left font-semibold">
                    Residential Address
                  </th>
                  <td colSpan={3} className="border border-black px-2 py-1.5">
                    {profile.address || "—"}
                  </td>
                </tr>
              </tbody>
            </table>

            {profile.photoUrl && (
              <div className="h-[34mm] w-[28mm] shrink-0 overflow-hidden border border-black bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={profile.photoUrl}
                  alt={`${profile.name} photograph`}
                  className="h-full w-full object-cover object-top"
                />
              </div>
            )}
          </div>
        </section>

        {/* Section 2: Exit / Graduation Details (Only when non-active) */}
        {profile.status !== "active" && (
          <section className="mt-4 break-inside-avoid">
            <h2 className="mb-1.5 font-serif text-[11px] font-bold tracking-wider text-black uppercase">
              2.{" "}
              {profile.status === "graduated"
                ? "Graduation Details"
                : "Exit / Leaving Details"}
            </h2>
            <table className="w-full border border-black bg-white text-[10.5px]">
              <tbody>
                <tr>
                  <th className="w-32 border border-black px-2 py-1.5 text-left font-semibold">
                    Recorded Status
                  </th>
                  <td className="w-40 border border-black px-2 py-1.5 font-bold uppercase">
                    {getStatusLabel(profile.status)}
                  </td>
                  <th className="w-32 border border-black px-2 py-1.5 text-left font-semibold">
                    {profile.status === "graduated"
                      ? "Graduation Date"
                      : "Date of Leaving"}
                  </th>
                  <td className="border border-black px-2 py-1.5 tabular-nums">
                    {profile.statusChangedAt
                      ? formatStatusDate(profile.statusChangedAt)
                      : "—"}
                  </td>
                </tr>
                <tr>
                  <th className="border border-black px-2 py-1.5 text-left font-semibold">
                    Reason / Remarks
                  </th>
                  <td colSpan={3} className="border border-black px-2 py-1.5">
                    {profile.exitReason || "Not recorded."}
                  </td>
                </tr>
              </tbody>
            </table>
          </section>
        )}

        {/* Academic History Section */}
        <section className="mt-5">
          <h2 className="mb-2 border-b border-black pb-0.5 font-serif text-[11px] font-bold tracking-wider text-black uppercase">
            {profile.status !== "active" ? "3" : "2"}. Yearly Academic &amp;
            Enrollment History ({history.length})
          </h2>

          {history.length === 0 ? (
            <p className="border border-black px-2.5 py-2 text-[10.5px]">
              No academic year enrollments recorded.
            </p>
          ) : (
            <div className="space-y-4">
              {history.map((enr) => (
                <div
                  key={enr.applicationId}
                  className="break-inside-avoid border border-black p-2.5"
                >
                  <table className="w-full border border-black bg-white text-[10.5px]">
                    <tbody>
                      <tr>
                        <th className="w-28 border border-black px-2 py-1 text-left font-semibold">
                          Academic Year
                        </th>
                        <td className="border border-black px-2 py-1 font-bold">
                          {enr.academicYearLabel}
                        </td>
                        <th className="w-24 border border-black px-2 py-1 text-left font-semibold">
                          Class / Sec
                        </th>
                        <td className="border border-black px-2 py-1">
                          {formatClassLabel(enr.className)}, Sec{" "}
                          {enr.sectionName}
                        </td>
                      </tr>
                      <tr>
                        <th className="border border-black px-2 py-1 text-left font-semibold">
                          Stream
                        </th>
                        <td className="border border-black px-2 py-1">
                          {enr.streamName ?? "General (No stream)"}
                        </td>
                        <th className="border border-black px-2 py-1 text-left font-semibold">
                          Roll Number
                        </th>
                        <td className="border border-black px-2 py-1 font-mono font-bold tabular-nums">
                          {enr.rollNumber}
                        </td>
                      </tr>
                      <tr>
                        <th className="border border-black px-2 py-1 text-left font-semibold">
                          Attendance
                        </th>
                        <td className="border border-black px-2 py-1 tabular-nums">
                          {enr.attendance.total > 0
                            ? `${enr.attendance.present} / ${enr.attendance.total} days (${enr.attendance.percentage}%)`
                            : "No attendance recorded"}
                        </td>
                        <th className="border border-black px-2 py-1 text-left font-semibold">
                          Entry Source
                        </th>
                        <td className="border border-black px-2 py-1 capitalize">
                          {enr.source}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Registered Subjects Table */}
                  <div className="mt-2.5">
                    <p className="mb-1 text-[10px] font-bold tracking-wide text-black uppercase">
                      Registered Subjects ({enr.subjects.length})
                    </p>
                    {enr.subjects.length === 0 ? (
                      <p className="text-[10px]">No subjects recorded.</p>
                    ) : (
                      <table className="w-full border border-black bg-white text-[10px]">
                        <thead>
                          <tr>
                            <th className="w-8 border border-black px-1.5 py-1 text-center font-bold">
                              Sl.
                            </th>
                            <th className="w-24 border border-black px-2 py-1 text-left font-bold">
                              Code
                            </th>
                            <th className="border border-black px-2 py-1 text-left font-bold">
                              Subject Name
                            </th>
                            <th className="w-28 border border-black px-2 py-1 text-left font-bold">
                              Category
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {enr.subjects.map((sub, idx) => (
                            <tr key={sub.subjectId}>
                              <td className="border border-black px-1.5 py-1 text-center tabular-nums">
                                {idx + 1}
                              </td>
                              <td className="border border-black px-2 py-1 font-mono font-semibold">
                                {sub.code}
                              </td>
                              <td className="border border-black px-2 py-1">
                                {sub.name}
                              </td>
                              <td className="border border-black px-2 py-1">
                                {CATEGORY_LABEL[sub.category]}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>

                  {/* Expanded Published Results */}
                  {enr.results.length > 0 && (
                    <div className="mt-3 space-y-2.5">
                      <p className="text-[10px] font-bold tracking-wide text-black uppercase">
                        Published Examination Results
                      </p>
                      {enr.results.map((res) => (
                        <div key={res.examId} className="break-inside-avoid">
                          <div className="mb-1 flex items-center justify-between text-[10px] font-semibold">
                            <span>Semester {res.semester}</span>
                            <span className="tabular-nums">
                              Result: {res.passed ? "PASSED" : "FAILED"} • Grade{" "}
                              {res.grade} ({res.percentage}%)
                            </span>
                          </div>
                          <table className="w-full border border-black bg-white text-[10px]">
                            <thead>
                              <tr>
                                <th className="w-20 border border-black px-2 py-1 text-left font-bold">
                                  Code
                                </th>
                                <th className="border border-black px-2 py-1 text-left font-bold">
                                  Subject
                                </th>
                                <th className="w-20 border border-black px-2 py-1 text-center font-bold">
                                  Marks
                                </th>
                                <th className="w-16 border border-black px-2 py-1 text-center font-bold">
                                  Max
                                </th>
                                <th className="w-14 border border-black px-2 py-1 text-center font-bold">
                                  %
                                </th>
                                <th className="w-14 border border-black px-2 py-1 text-center font-bold">
                                  Grade
                                </th>
                                <th className="w-16 border border-black px-2 py-1 text-center font-bold">
                                  Status
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {res.subjects.map((subj) => (
                                <tr key={subj.subjectId}>
                                  <td className="border border-black px-2 py-1 font-mono font-semibold">
                                    {subj.code}
                                  </td>
                                  <td className="border border-black px-2 py-1">
                                    {subj.name}
                                  </td>
                                  <td className="border border-black px-2 py-1 text-center tabular-nums">
                                    {subj.isAbsent ? "AB" : (subj.score ?? 0)}
                                  </td>
                                  <td className="border border-black px-2 py-1 text-center tabular-nums">
                                    {subj.maxMarks}
                                  </td>
                                  <td className="border border-black px-2 py-1 text-center tabular-nums">
                                    {subj.percentage}%
                                  </td>
                                  <td className="border border-black px-2 py-1 text-center font-semibold">
                                    {subj.grade}
                                  </td>
                                  <td className="border border-black px-2 py-1 text-center uppercase">
                                    {subj.passed ? "Pass" : "Fail"}
                                  </td>
                                </tr>
                              ))}
                              <tr>
                                <td
                                  colSpan={2}
                                  className="border border-black px-2 py-1 text-right font-bold uppercase"
                                >
                                  Grand Total
                                </td>
                                <td className="border border-black px-2 py-1 text-center font-bold tabular-nums">
                                  {res.totalScore}
                                </td>
                                <td className="border border-black px-2 py-1 text-center font-bold tabular-nums">
                                  {res.totalMaxMarks}
                                </td>
                                <td className="border border-black px-2 py-1 text-center font-bold tabular-nums">
                                  {res.percentage}%
                                </td>
                                <td className="border border-black px-2 py-1 text-center font-bold">
                                  {res.grade}
                                </td>
                                <td className="border border-black px-2 py-1 text-center font-bold uppercase">
                                  {res.passed ? "Pass" : "Fail"}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Financial Summary & Fee Ledger */}
        <section className="mt-5 break-inside-avoid">
          <h2 className="mb-1.5 border-b border-black pb-0.5 font-serif text-[11px] font-bold tracking-wider text-black uppercase">
            {profile.status !== "active" ? "4" : "3"}. Fee Account Summary &amp;
            Dues Ledger
          </h2>

          <table className="mb-2.5 w-full border border-black bg-white text-[10.5px]">
            <tbody>
              <tr>
                <th className="w-1/3 border border-black px-2 py-1.5 text-center font-semibold">
                  Total Billed
                </th>
                <th className="w-1/3 border border-black px-2 py-1.5 text-center font-semibold">
                  Total Paid
                </th>
                <th className="w-1/3 border border-black px-2 py-1.5 text-center font-semibold">
                  Outstanding Balance
                </th>
              </tr>
              <tr>
                <td className="border border-black px-2 py-1.5 text-center font-bold tabular-nums">
                  {formatInr(feeSummary.totalBilledPaise)}
                </td>
                <td className="border border-black px-2 py-1.5 text-center font-bold tabular-nums">
                  {formatInr(feeSummary.totalPaidPaise)}
                </td>
                <td className="border border-black px-2 py-1.5 text-center font-bold tabular-nums">
                  {feeSummary.totalBalancePaise > 0
                    ? `${formatInr(feeSummary.totalBalancePaise)} (UNPAID)`
                    : `${formatInr(0)} (CLEARED)`}
                </td>
              </tr>
            </tbody>
          </table>

          {dues.length === 0 ? (
            <p className="border border-black px-2.5 py-2 text-[10px]">
              No fee dues recorded for this student.
            </p>
          ) : (
            <table className="w-full border border-black bg-white text-[10px]">
              <thead>
                <tr>
                  <th className="border border-black px-2 py-1 text-left font-bold">
                    Session / Class / Sem
                  </th>
                  <th className="border border-black px-2 py-1 text-left font-bold">
                    Fee Breakdown
                  </th>
                  <th className="w-20 border border-black px-2 py-1 text-right font-bold">
                    Billed
                  </th>
                  <th className="w-20 border border-black px-2 py-1 text-right font-bold">
                    Paid
                  </th>
                  <th className="w-20 border border-black px-2 py-1 text-right font-bold">
                    Balance
                  </th>
                  <th className="w-16 border border-black px-2 py-1 text-center font-bold">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {dues.map((due) => (
                  <tr key={due.id} className="align-top">
                    <td className="border border-black px-2 py-1.5 font-medium">
                      {due.academicYearLabel}
                      <br />
                      <span className="text-[9.5px] font-normal">
                        {formatClassLabel(due.className)}
                        {due.sectionName ? `, Sec ${due.sectionName}` : ""} •
                        Sem {due.semester}
                      </span>
                    </td>
                    <td className="border border-black px-2 py-1.5">
                      {due.items.length === 0 ? (
                        "—"
                      ) : (
                        <ul className="space-y-0.5">
                          {due.items.map((item) => (
                            <li key={item.id}>
                              {item.description}:{" "}
                              <span className="tabular-nums">
                                {formatInr(item.amountPaise)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="whitespace-nowrap border border-black px-2 py-1.5 text-right tabular-nums">
                      {formatInr(due.totalPaise)}
                    </td>
                    <td className="whitespace-nowrap border border-black px-2 py-1.5 text-right tabular-nums">
                      {formatInr(due.paidPaise)}
                    </td>
                    <td className="whitespace-nowrap border border-black px-2 py-1.5 text-right font-semibold tabular-nums">
                      {formatInr(due.balancePaise)}
                    </td>
                    <td className="border border-black px-2 py-1.5 text-center font-semibold uppercase">
                      {due.balancePaise > 0 ? "Due" : "Paid"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* Payment Receipts Table */}
        <section className="mt-5">
          <h2 className="mb-1.5 border-b border-black pb-0.5 font-serif text-[11px] font-bold tracking-wider text-black uppercase">
            {profile.status !== "active" ? "5" : "4"}. Payment Receipts Ledger (
            {receipts.length})
          </h2>

          {receipts.length === 0 ? (
            <p className="border border-black px-2.5 py-2 text-[10px]">
              No payment receipts issued yet.
            </p>
          ) : (
            <table className="w-full border border-black bg-white text-[10px]">
              <thead>
                <tr>
                  <th className="w-32 border border-black px-2 py-1 text-left font-bold">
                    Receipt No.
                  </th>
                  <th className="w-32 border border-black px-2 py-1 text-left font-bold">
                    Issued Date &amp; Time
                  </th>
                  <th className="border border-black px-2 py-1 text-left font-bold">
                    Session / Class / Semester
                  </th>
                  <th className="w-24 border border-black px-2 py-1 text-right font-bold">
                    Amount Paid
                  </th>
                  <th className="w-24 border border-black px-2 py-1 text-right font-bold">
                    Balance After
                  </th>
                </tr>
              </thead>
              <tbody>
                {receipts.map((rec) => (
                  <tr key={rec.id}>
                    <td className="border border-black px-2 py-1.5 font-mono font-semibold">
                      {rec.receiptNumber}
                    </td>
                    <td className="border border-black px-2 py-1.5 tabular-nums">
                      {formatDateTimeIst(rec.issuedAt)}
                    </td>
                    <td className="border border-black px-2 py-1.5">
                      {rec.academicYearLabel} • {formatClassLabel(rec.className)}
                      , Sec {rec.sectionName} • Sem {rec.semester}
                    </td>
                    <td className="whitespace-nowrap border border-black px-2 py-1.5 text-right font-semibold tabular-nums">
                      {formatInr(rec.amountPaise)}
                    </td>
                    <td className="whitespace-nowrap border border-black px-2 py-1.5 text-right tabular-nums">
                      {formatInr(rec.balancePaise)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* Authorization & Signatures */}
        <footer className="mt-8 break-inside-avoid pt-2">
          <p className="text-[9.5px] leading-snug text-[#222222]">
            Certified that the particulars, enrollment history, published
            examination results, and fee records shown above are extracted from
            official institutional archives.
          </p>

          <div className="mt-8 flex items-end justify-between gap-12">
            <div className="max-w-52 flex-1 text-center">
              <div className="h-10" />
              <div className="border-t border-black pt-1 text-[10px] font-semibold text-black">
                Prepared / Verified By
              </div>
              <p className="text-[9px] text-[#444444]">Office / Accounts</p>
            </div>

            <div className="max-w-56 flex-1 text-center">
              <div className="h-10" />
              <div className="border-t border-black pt-1 text-[10px] font-bold text-black">
                Principal / Head of Institution
              </div>
              <p className="text-[9px] text-[#444444]">{schoolName}</p>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[#cccccc] pt-1.5 font-mono text-[8.5px] text-[#555555]">
            <span>
              {profile.studentNumber} | Printed: {printedOn}
            </span>
            <span>Computer-generated archive record</span>
          </div>
        </footer>
      </article>
    </section>
  )
}