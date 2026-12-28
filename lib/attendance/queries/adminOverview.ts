import { and, asc, eq, inArray, lte } from "drizzle-orm"
import { getDb } from "@/lib/db"
import {
  admissionApplications,
  attendanceRecords,
  enrollments,
  students,
  teacherAssignments,
  teachers,
  users,
} from "@/lib/db/schema"
import {
  getActiveAttendanceAcademicYear,
  getAttendanceSections,
  getTodayIsoDate,
  isAttendanceRosterEligible,
  type AttendanceActor,
} from "./shared"

export type AdminSectionOverviewRow = {
  sectionId: number
  academicYearClassId: number
  className: string
  sectionName: string
  label: string
  enrolledCount: number
  markedCount: number
  presentCount: number
  absentCount: number
  percentage: number
  isSaved: boolean
  assignedTeachers: string[]
  lastMarkedByName: string | null
  lastUpdatedAt: string | null
}

export type AdminAbsenteeRow = {
  applicationId: number
  sectionId: number
  sectionLabel: string
  rollNumber: string
  studentNumber: string
  studentName: string
  studentStatus: "active" | "graduated" | "left"
  statusChangedAt: string | null
  guardianName: string
  guardianPhone: string
}

export type AdminWatchlistRow = {
  applicationId: number
  sectionId: number
  sectionLabel: string
  rollNumber: string
  studentNumber: string
  studentName: string
  guardianPhone: string
  presentDays: number
  absentDays: number
  totalDays: number
  percentage: number
}


export async function getAdminAttendanceOverview(
  actor: AttendanceActor,
  attendanceDate: string
) {
  const db = getDb()
  if (actor.role !== "admin") {
    throw new Error("Forbidden")
  }

  const today = getTodayIsoDate()
  const activeYear = await getActiveAttendanceAcademicYear()
  const sectionsList = await getAttendanceSections(actor)

  if (!activeYear || sectionsList.length === 0) {
    return {
      activeYear,
      attendanceDate,
      totals: {
        totalSections: 0,
        savedSections: 0,
        pendingSections: 0,
        totalStudents: 0,
        totalMarked: 0,
        totalPresent: 0,
        totalAbsent: 0,
        turnoutPercentage: 0,
      },
      sections: [] as AdminSectionOverviewRow[],
      absentees: [] as AdminAbsenteeRow[],
      watchlist: [] as AdminWatchlistRow[],
    }
  }

  const sectionIds = sectionsList.map((s) => s.sectionId)
  const sectionLabelMap = new Map(
    sectionsList.map((s) => [s.sectionId, s.label])
  )

  const [enrolledRows, teacherRows, dayRecords, sessionRecords] =
    await Promise.all([
      db
        .select({
          applicationId: enrollments.applicationId,
          sectionId: enrollments.sectionId,
          rollNumber: enrollments.rollNumber,
          studentNumber: students.studentNumber,
          studentName: users.name,
          studentStatus: students.status,
          statusChangedAt: students.statusChangedAt,
          guardianName: admissionApplications.guardianName,
          guardianPhone: admissionApplications.guardianPhone,
        })
        .from(enrollments)
        .innerJoin(students, eq(enrollments.userId, students.userId))
        .innerJoin(users, eq(students.userId, users.id))
        .innerJoin(
          admissionApplications,
          eq(enrollments.applicationId, admissionApplications.id)
        )
        .where(inArray(enrollments.sectionId, sectionIds))
        .orderBy(asc(enrollments.rollNumber), asc(users.name)),
      db
        .select({
          sectionId: teacherAssignments.sectionId,
          teacherName: users.name,
        })
        .from(teacherAssignments)
        .innerJoin(teachers, eq(teacherAssignments.teacherId, teachers.id))
        .innerJoin(users, eq(teachers.userId, users.id))
        .where(inArray(teacherAssignments.sectionId, sectionIds)),
      db
        .select({
          applicationId: attendanceRecords.applicationId,
          sectionId: attendanceRecords.sectionId,
          status: attendanceRecords.status,
          updatedAt: attendanceRecords.updatedAt,
          markedByName: users.name,
        })
        .from(attendanceRecords)
        .innerJoin(users, eq(attendanceRecords.markedBy, users.id))
        .where(
          and(
            inArray(attendanceRecords.sectionId, sectionIds),
            eq(attendanceRecords.attendanceDate, attendanceDate)
          )
        ),
      db
        .select({
          applicationId: attendanceRecords.applicationId,
          status: attendanceRecords.status,
        })
        .from(attendanceRecords)
        .where(
          and(
            inArray(attendanceRecords.sectionId, sectionIds),
            lte(attendanceRecords.attendanceDate, today)
          )
        ),
    ])

  const dayRecordApplicationIds = new Set(
    dayRecords.map((record) => record.applicationId)
  )
  const eligibleEnrolledRows = enrolledRows.filter((student) =>
    isAttendanceRosterEligible(
      { status: student.studentStatus, statusChangedAt: student.statusChangedAt },
      attendanceDate,
      today,
      dayRecordApplicationIds.has(student.applicationId)
    )
  )
  const eligibleApplicationIds = new Set(
    eligibleEnrolledRows.map((student) => student.applicationId)
  )
  const activeEnrolledRows = enrolledRows.filter(
    (student) => student.studentStatus === "active"
  )
  const activeApplicationIds = new Set(
    activeEnrolledRows.map((student) => student.applicationId)
  )
  const eligibleDayRecords = dayRecords.filter((record) =>
    eligibleApplicationIds.has(record.applicationId)
  )
  const activeSessionRecords = sessionRecords.filter((record) =>
    activeApplicationIds.has(record.applicationId)
  )

  // Group assigned teacher names per section (deduplicated)
  const teachersBySection = new Map<number, Set<string>>()
  for (const row of teacherRows) {
    const bucket = teachersBySection.get(row.sectionId) ?? new Set<string>()
    bucket.add(row.teacherName)
    teachersBySection.set(row.sectionId, bucket)
  }

  // Group enrolled count and lookup map
  const enrolledByApp = new Map(
    eligibleEnrolledRows.map((row) => [row.applicationId, row])
  )
  const enrolledCountBySection = new Map<number, number>()
  for (const row of eligibleEnrolledRows) {
    enrolledCountBySection.set(
      row.sectionId,
      (enrolledCountBySection.get(row.sectionId) ?? 0) + 1
    )
  }

  // Group daily records + latest audit info per section
  const dayStatsBySection = new Map<
    number,
    {
      marked: number
      present: number
      absent: number
      lastUpdatedAt: string | null
      lastMarkedByName: string | null
    }
  >()
  const absentees: AdminAbsenteeRow[] = []

  for (const rec of eligibleDayRecords) {
    const entry = dayStatsBySection.get(rec.sectionId) ?? {
      marked: 0,
      present: 0,
      absent: 0,
      lastUpdatedAt: null,
      lastMarkedByName: null,
    }
    entry.marked += 1
    if (rec.status === "present") {
      entry.present += 1
    } else {
      entry.absent += 1
      const student = enrolledByApp.get(rec.applicationId)
      if (student) {
        absentees.push({
          applicationId: student.applicationId,
          sectionId: student.sectionId,
          sectionLabel: sectionLabelMap.get(student.sectionId) ?? "",
          rollNumber: student.rollNumber,
          studentNumber: student.studentNumber,
          studentName: student.studentName,
          studentStatus: student.studentStatus,
          statusChangedAt: student.statusChangedAt,
          guardianName: student.guardianName,
          guardianPhone: student.guardianPhone,
        })
      }
    }

    if (!entry.lastUpdatedAt || rec.updatedAt > entry.lastUpdatedAt) {
      entry.lastUpdatedAt = rec.updatedAt
      entry.lastMarkedByName = rec.markedByName
    }
    dayStatsBySection.set(rec.sectionId, entry)
  }

  absentees.sort(
    (a, b) =>
      a.sectionLabel.localeCompare(b.sectionLabel, undefined, {
        numeric: true,
      }) ||
      a.rollNumber.localeCompare(b.rollNumber, undefined, { numeric: true })
  )

  const sectionOverview: AdminSectionOverviewRow[] = sectionsList.map((sec) => {
    const enrolledCount = enrolledCountBySection.get(sec.sectionId) ?? 0
    const stat = dayStatsBySection.get(sec.sectionId)
    const markedCount = stat?.marked ?? 0
    const presentCount = stat?.present ?? 0
    const absentCount = stat?.absent ?? 0
    const percentage =
      markedCount > 0 ? Math.round((presentCount / markedCount) * 100) : 0

    return {
      sectionId: sec.sectionId,
      academicYearClassId: sec.academicYearClassId,
      className: sec.className,
      sectionName: sec.sectionName,
      label: sec.label,
      enrolledCount,
      markedCount,
      presentCount,
      absentCount,
      percentage,
      isSaved: markedCount > 0,
      assignedTeachers: Array.from(
        teachersBySection.get(sec.sectionId) ?? []
      ).sort(),
      lastMarkedByName: stat?.lastMarkedByName ?? null,
      lastUpdatedAt: stat?.lastUpdatedAt ?? null,
    }
  })

  // Full-session attendance watchlist (<75% overall)
  const sessionByApp = new Map<number, { present: number; absent: number }>()
  for (const rec of activeSessionRecords) {
    const entry = sessionByApp.get(rec.applicationId) ?? {
      present: 0,
      absent: 0,
    }
    if (rec.status === "present") entry.present += 1
    else entry.absent += 1
    sessionByApp.set(rec.applicationId, entry)
  }

  const watchlist: AdminWatchlistRow[] = []
  for (const student of activeEnrolledRows) {
    const stat = sessionByApp.get(student.applicationId)
    if (!stat) continue
    const totalDays = stat.present + stat.absent
    if (totalDays === 0) continue
    const percentage = Math.round((stat.present / totalDays) * 100)
    if (percentage >= 75) continue

    watchlist.push({
      applicationId: student.applicationId,
      sectionId: student.sectionId,
      sectionLabel: sectionLabelMap.get(student.sectionId) ?? "",
      rollNumber: student.rollNumber,
      studentNumber: student.studentNumber,
      studentName: student.studentName,
      guardianPhone: student.guardianPhone,
      presentDays: stat.present,
      absentDays: stat.absent,
      totalDays,
      percentage,
    })
  }

  watchlist.sort(
    (a, b) =>
      a.percentage - b.percentage ||
      b.absentDays - a.absentDays ||
      a.studentName.localeCompare(b.studentName)
  )

  const savedSections = sectionOverview.filter((s) => s.isSaved).length
  const totalPresent = sectionOverview.reduce(
    (sum, s) => sum + s.presentCount,
    0
  )
  const totalAbsent = sectionOverview.reduce((sum, s) => sum + s.absentCount, 0)
  const totalMarked = totalPresent + totalAbsent

  return {
    activeYear,
    attendanceDate,
    totals: {
      totalSections: sectionOverview.length,
      savedSections,
      pendingSections: sectionOverview.length - savedSections,
      totalStudents: eligibleEnrolledRows.length,
      totalMarked,
      totalPresent,
      totalAbsent,
      turnoutPercentage:
        totalMarked > 0 ? Math.round((totalPresent / totalMarked) * 100) : 0,
    },
    sections: sectionOverview,
    absentees,
    watchlist,
  }
}
