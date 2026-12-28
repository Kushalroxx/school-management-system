"use server"

import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { and, eq, sql } from "drizzle-orm"
import { z } from "zod"
import { getDb } from "@/lib/db"
import {
  attendanceRecords,
  enrollments,
  students,
} from "@/lib/db/schema"
import { getAuth } from "@/lib/auth/config"
import { normalizeStatusDateToIst } from "@/lib/studentLifecycle/format"
import {
  getActiveAttendanceAcademicYear,
  getAttendanceSections,
  getTodayIsoDate,
  isAttendanceRosterEligible,
} from "@/lib/attendance/queries/shared"

export type AttendanceActionResult =
  | { ok: true; savedCount: number }
  | { ok: false; error: string }

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const attendanceInputSchema = z
  .object({
    sectionId: z.number().int().positive(),
    attendanceDate: z.string(),
    absentApplicationIds: z.array(z.number().int().positive()),
  })
  .strict()

export async function saveDailyAttendanceAction(input: {
  sectionId: number
  attendanceDate: string
  absentApplicationIds: number[]
}): Promise<AttendanceActionResult> {
  const requestHeaders = await headers()
  const auth = getAuth()
  const db = getDb()
  const session = await auth.api.getSession({ headers: requestHeaders })
  if (
    !session ||
    (session.user.role !== "teacher" && session.user.role !== "admin")
  ) {
    return { ok: false, error: "Forbidden" }
  }

  if (
    !input ||
    typeof input !== "object"
  ) {
    return { ok: false, error: "Invalid attendance submission." }
  }

  const parsedInput = attendanceInputSchema.safeParse(input)
  if (!parsedInput.success) {
    return { ok: false, error: "Invalid attendance submission." }
  }
  const validInput = parsedInput.data
  if (
    new Set(validInput.absentApplicationIds).size !==
    validInput.absentApplicationIds.length
  ) {
    return { ok: false, error: "Invalid attendance submission." }
  }

  if (
    !DATE_RE.test(validInput.attendanceDate) ||
    normalizeStatusDateToIst(validInput.attendanceDate) !==
      validInput.attendanceDate
  ) {
    return { ok: false, error: "Invalid date format." }
  }

  const today = getTodayIsoDate()
  if (validInput.attendanceDate > today) {
    return { ok: false, error: "Cannot mark attendance for a future date." }
  }

  const activeYear = await getActiveAttendanceAcademicYear()
  if (!activeYear) {
    return { ok: false, error: "No active academic year is configured." }
  }
  if (
    validInput.attendanceDate < activeYear.startDate ||
    validInput.attendanceDate > activeYear.endDate
  ) {
    return {
      ok: false,
      error: `Attendance date must fall within the active academic year (${activeYear.startDate} to ${activeYear.endDate}).`,
    }
  }

  const allowedSections = await getAttendanceSections({
    id: session.user.id,
    role: session.user.role,
  })
  const section = allowedSections.find(
    (s) => s.sectionId === validInput.sectionId
  )
  if (!section) {
    return { ok: false, error: "You are not assigned to this section." }
  }

  const [enrolledRows, existingRows] = await Promise.all([
    db
    .select({
      applicationId: enrollments.applicationId,
      academicYearClassId: enrollments.academicYearClassId,
      status: students.status,
      statusChangedAt: students.statusChangedAt,
    })
    .from(enrollments)
    .innerJoin(students, eq(enrollments.userId, students.userId))
    .where(eq(enrollments.sectionId, validInput.sectionId)),
    db
      .select({ applicationId: attendanceRecords.applicationId })
      .from(attendanceRecords)
      .where(
        and(
          eq(attendanceRecords.sectionId, validInput.sectionId),
          eq(attendanceRecords.attendanceDate, validInput.attendanceDate)
        )
      ),
  ])
  const existingApplicationIds = new Set(
    existingRows.map((row) => row.applicationId)
  )
  const enrolled = enrolledRows.filter((student) =>
    isAttendanceRosterEligible(
      { status: student.status, statusChangedAt: student.statusChangedAt },
      validInput.attendanceDate,
      today,
      existingApplicationIds.has(student.applicationId)
    )
  )

  if (enrolled.length === 0) {
    return {
      ok: false,
      error: "No students are eligible for attendance on this date.",
    }
  }

  const eligibleApplicationIds = new Set(
    enrolled.map((student) => student.applicationId)
  )
  if (
    validInput.absentApplicationIds.some(
      (id) => !eligibleApplicationIds.has(id)
    )
  ) {
    return {
      ok: false,
      error: "Attendance includes a student who is not eligible for this date.",
    }
  }

  const absentSet = new Set(validInput.absentApplicationIds)
  const now = new Date().toISOString()

  const values = enrolled.map((student) => ({
    applicationId: student.applicationId,
    academicYearClassId: student.academicYearClassId,
    sectionId: validInput.sectionId,
    attendanceDate: validInput.attendanceDate,
    status: (absentSet.has(student.applicationId) ? "absent" : "present") as
      | "present"
      | "absent",
    markedBy: session.user.id,
    createdAt: now,
    updatedAt: now,
  }))

  const operations = []
  for (let index = 0; index < values.length; index += 10) {
    operations.push(
      db
        .insert(attendanceRecords)
        .values(values.slice(index, index + 10))
        .onConflictDoUpdate({
          target: [
            attendanceRecords.applicationId,
            attendanceRecords.attendanceDate,
          ],
          set: {
            status: sql`excluded.status`,
            markedBy: sql`excluded.marked_by`,
            updatedAt: sql`excluded.updated_at`,
          },
        })
    )
  }
  const [firstOperation, ...remainingOperations] = operations
  if (!firstOperation) {
    return { ok: false, error: "No eligible attendance records to save." }
  }
  await db.batch([firstOperation, ...remainingOperations])

  revalidatePath("/teacher/attendance")
  revalidatePath("/admin/attendance")

  return { ok: true, savedCount: values.length }
}