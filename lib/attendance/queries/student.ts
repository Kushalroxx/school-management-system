import { and, desc, eq, lte } from "drizzle-orm"
import { getDb } from "@/lib/db"
import {
  academicYearClasses,
  attendanceRecords,
  classes,
  enrollments,
  sections,
  streams,
} from "@/lib/db/schema"
import { getActiveAttendanceAcademicYear, getTodayIsoDate } from "./shared"

export type StudentAttendanceEntry = {
  attendanceDate: string
  status: "present" | "absent"
  updatedAt: string
}

export type AttendanceTotals = {
  presentDays: number
  absentDays: number
  totalDays: number
  percentage: number
}


function summarizeRecords(records: StudentAttendanceEntry[]): AttendanceTotals {
  let presentDays = 0
  let absentDays = 0

  for (const rec of records) {
    if (rec.status === "present") presentDays += 1
    else absentDays += 1
  }

  const totalDays = presentDays + absentDays
  const percentage =
    totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0

  return { presentDays, absentDays, totalDays, percentage }
}

export async function getStudentAttendanceData(userId: string, month: string) {
  const db = getDb()
  const today = getTodayIsoDate()
  const activeYear = await getActiveAttendanceAcademicYear()

  if (!activeYear) {
    return {
      activeYear: null,
      today,
      enrollment: null,
      overall: summarizeRecords([]),
      monthly: summarizeRecords([]),
      monthRecords: [] as StudentAttendanceEntry[],
    }
  }

  const [enrollment] = await db
    .select({
      applicationId: enrollments.applicationId,
      rollNumber: enrollments.rollNumber,
      className: classes.name,
      sectionName: sections.name,
      streamName: streams.name,
    })
    .from(enrollments)
    .innerJoin(
      academicYearClasses,
      eq(enrollments.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(sections, eq(enrollments.sectionId, sections.id))
    .leftJoin(streams, eq(enrollments.streamId, streams.id))
    .where(
      and(
        eq(enrollments.userId, userId),
        eq(academicYearClasses.academicYearId, activeYear.id)
      )
    )
    .limit(1)

  if (!enrollment) {
    return {
      activeYear,
      today,
      enrollment: null,
      overall: summarizeRecords([]),
      monthly: summarizeRecords([]),
      monthRecords: [] as StudentAttendanceEntry[],
    }
  }

  const allRecords = await db
    .select({
      attendanceDate: attendanceRecords.attendanceDate,
      status: attendanceRecords.status,
      updatedAt: attendanceRecords.updatedAt,
    })
    .from(attendanceRecords)
    .where(
      and(
        eq(attendanceRecords.applicationId, enrollment.applicationId),
        lte(attendanceRecords.attendanceDate, today)
      )
    )
    .orderBy(desc(attendanceRecords.attendanceDate))

  const monthRecords = allRecords.filter((r) =>
    r.attendanceDate.startsWith(`${month}-`)
  )

  return {
    activeYear,
    today,
    enrollment,
    overall: summarizeRecords(allRecords),
    monthly: summarizeRecords(monthRecords),
    monthRecords,
  }
}
