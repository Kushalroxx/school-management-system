import { and, asc, eq, like, lte } from "drizzle-orm"
import { getDb } from "@/lib/db"
import {
  attendanceRecords,
  enrollments,
  students,
  users,
} from "@/lib/db/schema"
import {
  getActiveAttendanceAcademicYear,
  getAttendanceSections,
  isAttendancePeriodEligible,
  isAttendanceRosterEligible,
  getTodayIsoDate,
  type AttendanceActor,
} from "./shared"

export type DailyStudentRow = {
  applicationId: number
  rollNumber: string
  studentNumber: string
  studentName: string
  studentStatus: "active" | "graduated" | "left"
  statusChangedAt: string | null
  status: "present" | "absent"
}

export type MonthlyStudentRow = {
  applicationId: number
  rollNumber: string
  studentNumber: string
  studentName: string
  studentStatus: "active" | "graduated" | "left"
  statusChangedAt: string | null
  presentDays: number
  absentDays: number
  totalDays: number
  percentage: number
  dailyStatuses: Record<string, "present" | "absent">
}

export type YearlyMonthCell = {
  present: number
  absent: number
  total: number
  percentage: number
}

export type YearlyStudentRow = {
  applicationId: number
  rollNumber: string
  studentNumber: string
  studentName: string
  studentStatus: "active" | "graduated" | "left"
  statusChangedAt: string | null
  presentDays: number
  absentDays: number
  totalDays: number
  percentage: number
  monthlyBreakdown: Record<string, YearlyMonthCell>
}


export async function getDailyAttendanceWorkspace(
  actor: AttendanceActor,
  sectionId: number,
  attendanceDate: string
) {
  const db = getDb()
  const allowed = await getAttendanceSections(actor)
  const section = allowed.find((s) => s.sectionId === sectionId)
  if (!section) return null

  const [enrolled, existing] = await Promise.all([
    db
      .select({
        applicationId: enrollments.applicationId,
        rollNumber: enrollments.rollNumber,
        studentNumber: students.studentNumber,
        studentName: users.name,
        studentStatus: students.status,
        statusChangedAt: students.statusChangedAt,
      })
      .from(enrollments)
      .innerJoin(students, eq(enrollments.userId, students.userId))
      .innerJoin(users, eq(students.userId, users.id))
      .where(eq(enrollments.sectionId, sectionId))
      .orderBy(asc(enrollments.rollNumber), asc(users.name)),
    db
      .select({
        applicationId: attendanceRecords.applicationId,
        status: attendanceRecords.status,
        updatedAt: attendanceRecords.updatedAt,
      })
      .from(attendanceRecords)
      .where(
        and(
          eq(attendanceRecords.sectionId, sectionId),
          eq(attendanceRecords.attendanceDate, attendanceDate)
        )
      ),
  ])

  const existingApplicationIds = new Set(existing.map((e) => e.applicationId))
  const eligibleStudents = enrolled.filter((student) =>
    isAttendanceRosterEligible(
      { status: student.studentStatus, statusChangedAt: student.statusChangedAt },
      attendanceDate,
      getTodayIsoDate(),
      existingApplicationIds.has(student.applicationId)
    )
  )
  const eligibleApplicationIds = new Set(
    eligibleStudents.map((student) => student.applicationId)
  )
  const eligibleExisting = existing.filter((row) =>
    eligibleApplicationIds.has(row.applicationId)
  )
  const statusByAppId = new Map(
    eligibleExisting.map((e) => [e.applicationId, e.status])
  )
  let lastUpdatedAt: string | null = null
  for (const rec of eligibleExisting) {
    if (!lastUpdatedAt || rec.updatedAt > lastUpdatedAt) {
      lastUpdatedAt = rec.updatedAt
    }
  }

  const rows: DailyStudentRow[] = eligibleStudents.map((student) => ({
    ...student,
    status: statusByAppId.get(student.applicationId) ?? "present",
  }))

  return {
    section,
    attendanceDate,
    alreadyMarked: eligibleExisting.length > 0,
    lastUpdatedAt,
    rows,
  }
}

export async function getMonthlyAttendanceSummary(
  actor: AttendanceActor,
  sectionId: number,
  month: string // YYYY-MM
) {
  const db = getDb()
  const allowed = await getAttendanceSections(actor)
  const section = allowed.find((s) => s.sectionId === sectionId)
  if (!section) return null

  const today = getTodayIsoDate()

  const [enrolled, records] = await Promise.all([
    db
      .select({
        applicationId: enrollments.applicationId,
        rollNumber: enrollments.rollNumber,
        studentNumber: students.studentNumber,
        studentName: users.name,
        studentStatus: students.status,
        statusChangedAt: students.statusChangedAt,
      })
      .from(enrollments)
      .innerJoin(students, eq(enrollments.userId, students.userId))
      .innerJoin(users, eq(students.userId, users.id))
      .where(eq(enrollments.sectionId, sectionId))
      .orderBy(asc(enrollments.rollNumber), asc(users.name)),
    db
      .select({
        applicationId: attendanceRecords.applicationId,
        attendanceDate: attendanceRecords.attendanceDate,
        status: attendanceRecords.status,
      })
      .from(attendanceRecords)
      .where(
        and(
          eq(attendanceRecords.sectionId, sectionId),
          like(attendanceRecords.attendanceDate, `${month}-%`),
          lte(attendanceRecords.attendanceDate, today)
        )
      ),
  ])

  const recordedApplications = new Set(
    records.map((record) => record.applicationId)
  )
  const eligibleStudents = enrolled.filter((student) =>
    isAttendancePeriodEligible(
      { status: student.studentStatus, statusChangedAt: student.statusChangedAt },
      `${month}-01`,
      recordedApplications.has(student.applicationId)
    )
  )

  const dateSet = new Set<string>()
  const byApp = new Map<
    number,
    {
      present: number
      absent: number
      dailyStatuses: Record<string, "present" | "absent">
    }
  >()

  for (const rec of records) {
    dateSet.add(rec.attendanceDate)
    const entry = byApp.get(rec.applicationId) ?? {
      present: 0,
      absent: 0,
      dailyStatuses: {},
    }
    if (rec.status === "present") entry.present += 1
    else entry.absent += 1
    entry.dailyStatuses[rec.attendanceDate] = rec.status
    byApp.set(rec.applicationId, entry)
  }

  const recordedDates = Array.from(dateSet).sort()

  const rows: MonthlyStudentRow[] = eligibleStudents.map((student) => {
    const stat = byApp.get(student.applicationId) ?? {
      present: 0,
      absent: 0,
      dailyStatuses: {},
    }
    const totalDays = stat.present + stat.absent
    const percentage =
      totalDays > 0 ? Math.round((stat.present / totalDays) * 100) : 0

    return {
      ...student,
      presentDays: stat.present,
      absentDays: stat.absent,
      totalDays,
      percentage,
      dailyStatuses: stat.dailyStatuses,
    }
  })

  return {
    section,
    month,
    workingDaysRecorded: recordedDates.length,
    recordedDates,
    rows,
  }
}

export async function getYearlyAttendanceSummary(
  actor: AttendanceActor,
  sectionId: number
) {
  const db = getDb()
  const [activeYear, allowed] = await Promise.all([
    getActiveAttendanceAcademicYear(),
    getAttendanceSections(actor),
  ])
  if (!activeYear) return null

  const section = allowed.find((s) => s.sectionId === sectionId)
  if (!section) return null

  const today = getTodayIsoDate()

  const [enrolled, records] = await Promise.all([
    db
      .select({
        applicationId: enrollments.applicationId,
        rollNumber: enrollments.rollNumber,
        studentNumber: students.studentNumber,
        studentName: users.name,
        studentStatus: students.status,
        statusChangedAt: students.statusChangedAt,
      })
      .from(enrollments)
      .innerJoin(students, eq(enrollments.userId, students.userId))
      .innerJoin(users, eq(students.userId, users.id))
      .where(eq(enrollments.sectionId, sectionId))
      .orderBy(asc(enrollments.rollNumber), asc(users.name)),
    db
      .select({
        applicationId: attendanceRecords.applicationId,
        attendanceDate: attendanceRecords.attendanceDate,
        status: attendanceRecords.status,
      })
      .from(attendanceRecords)
      .where(
        and(
          eq(attendanceRecords.sectionId, sectionId),
          eq(
            attendanceRecords.academicYearClassId,
            section.academicYearClassId
          ),
          lte(attendanceRecords.attendanceDate, today)
        )
      ),
  ])

  const recordedApplications = new Set(
    records.map((record) => record.applicationId)
  )
  const eligibleStudents = enrolled.filter((student) =>
    isAttendancePeriodEligible(
      { status: student.studentStatus, statusChangedAt: student.statusChangedAt },
      activeYear.startDate,
      recordedApplications.has(student.applicationId)
    )
  )

  const allDates = new Set<string>()
  const datesByMonth = new Map<string, Set<string>>()
  const byApp = new Map<
    number,
    {
      present: number
      absent: number
      byMonth: Map<string, { present: number; absent: number }>
    }
  >()

  for (const rec of records) {
    const monthKey = rec.attendanceDate.slice(0, 7)
    allDates.add(rec.attendanceDate)

    const monthDates = datesByMonth.get(monthKey) ?? new Set<string>()
    monthDates.add(rec.attendanceDate)
    datesByMonth.set(monthKey, monthDates)

    const entry = byApp.get(rec.applicationId) ?? {
      present: 0,
      absent: 0,
      byMonth: new Map(),
    }
    const mEntry = entry.byMonth.get(monthKey) ?? { present: 0, absent: 0 }

    if (rec.status === "present") {
      entry.present += 1
      mEntry.present += 1
    } else {
      entry.absent += 1
      mEntry.absent += 1
    }

    entry.byMonth.set(monthKey, mEntry)
    byApp.set(rec.applicationId, entry)
  }

  const months = Array.from(datesByMonth.keys()).sort()
  const monthDaysRecorded: Record<string, number> = {}
  for (const m of months) {
    monthDaysRecorded[m] = datesByMonth.get(m)?.size ?? 0
  }

  const rows: YearlyStudentRow[] = eligibleStudents.map((student) => {
    const stat = byApp.get(student.applicationId)
    const presentDays = stat?.present ?? 0
    const absentDays = stat?.absent ?? 0
    const totalDays = presentDays + absentDays
    const percentage =
      totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0

    const monthlyBreakdown: Record<string, YearlyMonthCell> = {}
    if (stat) {
      for (const [mKey, counts] of stat.byMonth.entries()) {
        const total = counts.present + counts.absent
        monthlyBreakdown[mKey] = {
          present: counts.present,
          absent: counts.absent,
          total,
          percentage:
            total > 0 ? Math.round((counts.present / total) * 100) : 0,
        }
      }
    }

    return {
      ...student,
      presentDays,
      absentDays,
      totalDays,
      percentage,
      monthlyBreakdown,
    }
  })

  return {
    section,
    academicYear: activeYear,
    workingDaysRecorded: allDates.size,
    months,
    monthDaysRecorded,
    rows,
  }
}
