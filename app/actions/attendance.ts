"use server"

import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { eq, sql } from "drizzle-orm"
import { getDb } from "@/lib/db"
import { attendanceRecords, enrollments } from "@/lib/db/schema"
import { getAuth } from "@/lib/auth/config"
import {
  getAttendanceSections,
  getTodayIsoDate,
} from "@/lib/attendance/queries/shared"

export type AttendanceActionResult =
  | { ok: true; savedCount: number }
  | { ok: false; error: string }

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const auth = getAuth()

export async function saveDailyAttendanceAction(input: {
  sectionId: number
  attendanceDate: string
  absentApplicationIds: number[]
}): Promise<AttendanceActionResult> {
  const db = getDb()
  const session = await auth.api.getSession({ headers: await headers() })
  if (
    !session ||
    (session.user.role !== "teacher" && session.user.role !== "admin")
  ) {
    return { ok: false, error: "Forbidden" }
  }

  if (!DATE_RE.test(input.attendanceDate)) {
    return { ok: false, error: "Invalid date format." }
  }

  if (input.attendanceDate > getTodayIsoDate()) {
  return { ok: false, error: "Cannot mark attendance for a future date." }
  }

  const allowedSections = await getAttendanceSections({
    id: session.user.id,
    role: session.user.role,
  })
  const section = allowedSections.find((s) => s.sectionId === input.sectionId)
  if (!section) {
    return { ok: false, error: "You are not assigned to this section." }
  }

  const enrolled = await db
    .select({
      applicationId: enrollments.applicationId,
      academicYearClassId: enrollments.academicYearClassId,
    })
    .from(enrollments)
    .where(eq(enrollments.sectionId, input.sectionId))

  if (enrolled.length === 0) {
    return { ok: false, error: "No students enrolled in this section." }
  }

  const absentSet = new Set(input.absentApplicationIds)
  const now = new Date().toISOString()

  const values = enrolled.map((student) => ({
    applicationId: student.applicationId,
    academicYearClassId: student.academicYearClassId,
    sectionId: input.sectionId,
    attendanceDate: input.attendanceDate,
    status: (absentSet.has(student.applicationId) ? "absent" : "present") as
      | "present"
      | "absent",
    markedBy: session.user.id,
    createdAt: now,
    updatedAt: now,
  }))

  await db
    .insert(attendanceRecords)
    .values(values)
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

  revalidatePath("/teacher/attendance")
  revalidatePath("/admin/attendance")

  return { ok: true, savedCount: values.length }
}