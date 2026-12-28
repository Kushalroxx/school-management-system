"use server"

import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { and, eq } from "drizzle-orm"
import { getAuth } from "@/lib/auth/config"
import { getDb } from "@/lib/db"
import {
  admitCardExceptions,
  enrollments,
  exams,
  feeDues,
  students,
} from "@/lib/db/schema"

export type AdmitCardActionResult = { ok: true } | { ok: false; error: string }

export async function requestAdmitCardExceptionAction(input: {
  examId: number
  reason: string
}): Promise<AdmitCardActionResult> {
  const requestHeaders = await headers()
  const auth = getAuth()
  const session = await auth.api.getSession({ headers: requestHeaders })
  if (!session || session.user.role !== "student") {
    return { ok: false, error: "Forbidden" }
  }

  const db = getDb()
  const [student] = await db
    .select({ status: students.status })
    .from(students)
    .where(eq(students.userId, session.user.id))
    .limit(1)
  if (!student || student.status !== "active") {
    return {
      ok: false,
      error: "Only active students can request an admit-card exception.",
    }
  }

  const reason = input.reason.trim()
  if (reason.length < 10 || reason.length > 500) {
    return {
      ok: false,
      error: "Please explain your request in 10 to 500 characters.",
    }
  }

  const [exam] = await db
    .select({
      id: exams.id,
      semester: exams.semester,
      academicYearClassId: exams.academicYearClassId,
    })
    .from(exams)
    .where(eq(exams.id, input.examId))
    .limit(1)

  if (!exam) return { ok: false, error: "Exam not found." }

  const [enrollment] = await db
    .select({ applicationId: enrollments.applicationId })
    .from(enrollments)
    .where(
      and(
        eq(enrollments.userId, session.user.id),
        eq(enrollments.academicYearClassId, exam.academicYearClassId)
      )
    )
    .limit(1)

  if (!enrollment) {
    return { ok: false, error: "You are not enrolled for this exam." }
  }

  const [due] = await db
    .select({
      totalPaise: feeDues.totalPaise,
      paidPaise: feeDues.paidPaise,
    })
    .from(feeDues)
    .where(
      and(
        eq(feeDues.applicationId, enrollment.applicationId),
        eq(feeDues.semester, exam.semester)
      )
    )
    .limit(1)

  if (due && due.totalPaise - due.paidPaise <= 0) {
    return {
      ok: false,
      error: "Your fees are already cleared. You can download your card now.",
    }
  }

  const [existing] = await db
    .select({ status: admitCardExceptions.status })
    .from(admitCardExceptions)
    .where(
      and(
        eq(admitCardExceptions.examId, exam.id),
        eq(admitCardExceptions.applicationId, enrollment.applicationId)
      )
    )
    .limit(1)

  if (existing?.status === "approved") {
    return { ok: false, error: "An exception is already approved." }
  }
  if (existing?.status === "pending") {
    return { ok: false, error: "Your request is already pending review." }
  }

  const now = new Date().toISOString()

  if (existing?.status === "rejected") {
    await db
      .update(admitCardExceptions)
      .set({
        status: "pending",
        reason,
        decisionNote: "",
        reviewedBy: null,
        reviewedAt: null,
        updatedAt: now,
      })
      .where(
        and(
          eq(admitCardExceptions.examId, exam.id),
          eq(admitCardExceptions.applicationId, enrollment.applicationId)
        )
      )
  } else {
    await db.insert(admitCardExceptions).values({
      examId: exam.id,
      applicationId: enrollment.applicationId,
      academicYearClassId: exam.academicYearClassId,
      status: "pending",
      reason,
      decisionNote: "",
      requestedBy: session.user.id,
      reviewedBy: null,
      reviewedAt: null,
      createdAt: now,
      updatedAt: now,
    })
  }

  revalidatePath("/student/admit-cards")
  revalidatePath("/admin/admit-cards")
  return { ok: true }
}

export async function decideAdmitCardExceptionAction(input: {
  examId: number
  applicationId: number
  decision: "approved" | "rejected"
  reason?: string
  decisionNote?: string
}): Promise<AdmitCardActionResult> {
  const requestHeaders = await headers()
  const auth = getAuth()
  const session = await auth.api.getSession({ headers: requestHeaders })
  if (!session || session.user.role !== "admin") {
    return { ok: false, error: "Forbidden" }
  }

  const db = getDb()

  const [exam] = await db
    .select({
      id: exams.id,
      academicYearClassId: exams.academicYearClassId,
    })
    .from(exams)
    .where(eq(exams.id, input.examId))
    .limit(1)

  if (!exam) return { ok: false, error: "Exam not found." }

  const [enrollment] = await db
    .select({
      applicationId: enrollments.applicationId,
      studentStatus: students.status,
    })
    .from(enrollments)
    .innerJoin(students, eq(enrollments.userId, students.userId))
    .where(
      and(
        eq(enrollments.applicationId, input.applicationId),
        eq(enrollments.academicYearClassId, exam.academicYearClassId)
      )
    )
    .limit(1)

  if (!enrollment) {
    return { ok: false, error: "Student is not enrolled in this class." }
  }
  if (input.decision === "approved" && enrollment.studentStatus !== "active") {
    return {
      ok: false,
      error: "Only active students can be granted an admit-card exception.",
    }
  }

  const [existing] = await db
    .select({
      reason: admitCardExceptions.reason,
      requestedBy: admitCardExceptions.requestedBy,
    })
    .from(admitCardExceptions)
    .where(
      and(
        eq(admitCardExceptions.examId, exam.id),
        eq(admitCardExceptions.applicationId, enrollment.applicationId)
      )
    )
    .limit(1)

  const trimmedReason = (input.reason ?? "").trim()
  const finalReason =
    existing?.reason || trimmedReason || "Approved by administrator"
  const note = (input.decisionNote ?? "").trim().slice(0, 500)
  const now = new Date().toISOString()

  if (existing) {
    await db
      .update(admitCardExceptions)
      .set({
        status: input.decision,
        decisionNote: note,
        reviewedBy: session.user.id,
        reviewedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(admitCardExceptions.examId, exam.id),
          eq(admitCardExceptions.applicationId, enrollment.applicationId)
        )
      )
  } else {
    await db.insert(admitCardExceptions).values({
      examId: exam.id,
      applicationId: enrollment.applicationId,
      academicYearClassId: exam.academicYearClassId,
      status: input.decision,
      reason: finalReason.slice(0, 500),
      decisionNote: note,
      requestedBy: session.user.id,
      reviewedBy: session.user.id,
      reviewedAt: now,
      createdAt: now,
      updatedAt: now,
    })
  }

  revalidatePath("/admin/admit-cards")
  revalidatePath("/admin/admit-cards/print")
  revalidatePath("/student/admit-cards")
  revalidatePath(`/student/admit-cards/${exam.id}`)
  return { ok: true }
}

export async function revokeAdmitCardExceptionAction(input: {
  examId: number
  applicationId: number
}): Promise<AdmitCardActionResult> {
  const requestHeaders = await headers()
  const auth = getAuth()
  const session = await auth.api.getSession({ headers: requestHeaders })
  if (!session || session.user.role !== "admin") {
    return { ok: false, error: "Forbidden" }
  }

  const db = getDb()

  await db
    .delete(admitCardExceptions)
    .where(
      and(
        eq(admitCardExceptions.examId, input.examId),
        eq(admitCardExceptions.applicationId, input.applicationId)
      )
    )

  revalidatePath("/admin/admit-cards")
  revalidatePath("/admin/admit-cards/print")
  revalidatePath("/student/admit-cards")
  revalidatePath(`/student/admit-cards/${input.examId}`)
  return { ok: true }
}