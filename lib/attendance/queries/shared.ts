import { and, asc, eq, inArray } from "drizzle-orm"
import { getDb } from "@/lib/db"
import {
  academicYearClasses,
  academicYears,
  attendanceRecords,
  classes,
  enrollments,
  sections,
  students,
  teacherAssignments,
  teachers,
} from "@/lib/db/schema"
import {
  formatClassLabel,
  normalizeStatusDateToIst,
  type StudentStatus,
} from "@/lib/studentLifecycle/format"

export type AttendanceActor = {
  id: string
  role: "admin" | "teacher"
}

export type ActiveAcademicYearInfo = {
  id: number
  label: string
  startDate: string
  endDate: string
}

export type AttendanceSectionOption = {
  sectionId: number
  academicYearClassId: number
  className: string
  sectionName: string
  label: string
}

export type SectionDateStatus = {
  enrolledCount: number
  markedCount: number
  presentCount: number
  absentCount: number
}


export function getTodayIsoDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date())
}

export function isAttendanceRosterEligible(
  student: {
    status: StudentStatus
    statusChangedAt: string | null
  },
  attendanceDate: string,
  today: string,
  hasExistingRecord: boolean
) {
  if (student.status === "active") return true
  if (attendanceDate >= today) return false
  if (hasExistingRecord) return true
  const statusDate = normalizeStatusDateToIst(student.statusChangedAt)
  return statusDate !== null && attendanceDate <= statusDate
}

export function isAttendancePeriodEligible(
  student: {
    status: StudentStatus
    statusChangedAt: string | null
  },
  periodStart: string,
  hasExistingRecord: boolean
) {
  if (student.status === "active" || hasExistingRecord) return true
  const statusDate = normalizeStatusDateToIst(student.statusChangedAt)
  return statusDate !== null && statusDate >= periodStart
}

export async function getActiveAttendanceAcademicYear(): Promise<ActiveAcademicYearInfo | null> {
  const db = getDb()
  const [activeYear] = await db
    .select({
      id: academicYears.id,
      label: academicYears.label,
      startDate: academicYears.startDate,
      endDate: academicYears.endDate,
    })
    .from(academicYears)
    .where(eq(academicYears.isActive, true))
    .limit(1)

  return activeYear ?? null
}

export async function getAttendanceSections(
  actor: AttendanceActor
): Promise<AttendanceSectionOption[]> {
  const db = getDb()
  const activeYear = await getActiveAttendanceAcademicYear()
  if (!activeYear) return []

  if (actor.role === "admin") {
    const rows = await db
      .select({
        sectionId: sections.id,
        academicYearClassId: sections.academicYearClassId,
        className: classes.name,
        sectionName: sections.name,
      })
      .from(sections)
      .innerJoin(
        academicYearClasses,
        eq(sections.academicYearClassId, academicYearClasses.id)
      )
      .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
      .where(eq(academicYearClasses.academicYearId, activeYear.id))
      .orderBy(asc(classes.sortOrder), asc(sections.name))

    return rows.map((r) => ({
      ...r,
      label: `${formatClassLabel(r.className)} — Section ${r.sectionName}`,
    }))
  }

  // Teacher: only distinct sections assigned to them in the active year
  const rows = await db
    .selectDistinct({
      sectionId: sections.id,
      academicYearClassId: sections.academicYearClassId,
      className: classes.name,
      sectionName: sections.name,
      sortOrder: classes.sortOrder,
    })
    .from(teacherAssignments)
    .innerJoin(teachers, eq(teacherAssignments.teacherId, teachers.id))
    .innerJoin(sections, eq(teacherAssignments.sectionId, sections.id))
    .innerJoin(
      academicYearClasses,
      eq(sections.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .where(
      and(
        eq(teachers.userId, actor.id),
        eq(academicYearClasses.academicYearId, activeYear.id)
      )
    )
    .orderBy(asc(classes.sortOrder), asc(sections.name))

  return rows.map((r) => ({
    sectionId: r.sectionId,
    academicYearClassId: r.academicYearClassId,
    className: r.className,
    sectionName: r.sectionName,
    label: `${formatClassLabel(r.className)} — Section ${r.sectionName}`,
  }))
}

export async function getSectionStatusesForDate(
  sectionIds: number[],
  attendanceDate: string
): Promise<Record<string, SectionDateStatus>> {
  const db = getDb()
  if (sectionIds.length === 0) return {}
  const today = getTodayIsoDate()

  const [enrolledRows, markedRows] = await Promise.all([
    db
      .select({
        sectionId: enrollments.sectionId,
        applicationId: enrollments.applicationId,
        status: students.status,
        statusChangedAt: students.statusChangedAt,
      })
      .from(enrollments)
      .innerJoin(students, eq(enrollments.userId, students.userId))
      .where(inArray(enrollments.sectionId, sectionIds)),
    db
      .select({
        applicationId: attendanceRecords.applicationId,
        sectionId: attendanceRecords.sectionId,
        status: attendanceRecords.status,
      })
      .from(attendanceRecords)
      .where(
        and(
          inArray(attendanceRecords.sectionId, sectionIds),
          eq(attendanceRecords.attendanceDate, attendanceDate)
        )
      ),
  ])

  const existingApplicationIds = new Set(
    markedRows.map((row) => row.applicationId)
  )
  const eligibleRows = enrolledRows.filter((row) =>
    isAttendanceRosterEligible(
      row,
      attendanceDate,
      today,
      existingApplicationIds.has(row.applicationId)
    )
  )
  const eligibleApplicationIds = new Set(
    eligibleRows.map((row) => row.applicationId)
  )

  const result: Record<string, SectionDateStatus> = {}
  for (const id of sectionIds) {
    result[String(id)] = {
      enrolledCount: 0,
      markedCount: 0,
      presentCount: 0,
      absentCount: 0,
    }
  }

  for (const row of eligibleRows) {
    const entry = result[String(row.sectionId)]
    if (entry) entry.enrolledCount += 1
  }

  for (const row of markedRows) {
    if (!eligibleApplicationIds.has(row.applicationId)) continue
    const entry = result[String(row.sectionId)]
    if (!entry) continue
    entry.markedCount += 1
    if (row.status === "present") entry.presentCount += 1
    else entry.absentCount += 1
  }

  return result
}
