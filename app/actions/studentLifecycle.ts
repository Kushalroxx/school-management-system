"use server"

import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { and, count, eq, notInArray, or } from "drizzle-orm"
import { z } from "zod"
import { getAuth } from "@/lib/auth/config"
import { getDb } from "@/lib/db"
import { feeDues, studentPromotions, students } from "@/lib/db/schema"
import { formatInr, getTodayIsoDateIst, type StudentStatus } from "@/lib/studentLifecycle/format"

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const updateStudentStatusSchema = z
  .object({
    userId: z.string().trim().min(1).max(128),
    targetStatus: z.enum(["active", "graduated", "left"]),
    effectiveDate: z.string().optional(),
    reason: z.string().trim().max(500).optional(),
    acknowledgeUnpaidBalance: z.boolean().optional(),
    confirmOpenPromotions: z.boolean().optional(),
    confirmGraduatedPromotionConflict: z.boolean().optional(),
  })
  .strict()

function isValidIsoDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().startsWith(`${value}T`)
  )
}

export type UpdateStudentStatusResult =
  | {
      ok: true
      status: StudentStatus
      unpaidBalancePaise: number
    }
  | {
      ok: false
      error: string
      requiresAcknowledgement?: boolean
      unpaidBalancePaise?: number
      requiresPromotionConfirmation?: boolean
      requiresGraduatedPromotionConfirmation?: boolean
    }

export async function updateStudentStatusAction(input: {
  userId: string
  targetStatus: StudentStatus
  effectiveDate?: string
  reason?: string
  acknowledgeUnpaidBalance?: boolean
  confirmOpenPromotions?: boolean
  confirmGraduatedPromotionConflict?: boolean
}): Promise<UpdateStudentStatusResult> {
  const parsed = updateStudentStatusSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Invalid student status update." }
  }
  input = parsed.data

  const today = getTodayIsoDateIst()
  const effectiveDate = input.effectiveDate
  if (
    (input.targetStatus !== "active" && !effectiveDate) ||
    (effectiveDate !== undefined &&
      (!isValidIsoDate(effectiveDate) || effectiveDate > today))
  ) {
    return { ok: false, error: "Please select a valid date no later than today." }
  }
  if (
    input.targetStatus === "left" &&
    (!input.reason || input.reason.length < 5)
  ) {
    return {
      ok: false,
      error: "Please enter a reason for leaving (5 to 500 characters).",
    }
  }

  const requestHeaders = await headers()
  const auth = getAuth()
  const session = await auth.api.getSession({ headers: requestHeaders })

  if (!session || session.user.role !== "admin") {
    return { ok: false, error: "Forbidden" }
  }

  const userId = input.userId

  const db = getDb()

  const [student] = await db
    .select({
      userId: students.userId,
      status: students.status,
    })
    .from(students)
    .where(eq(students.userId, userId))
    .limit(1)

  if (!student) {
    return { ok: false, error: "Student record not found." }
  }

  const [[openPromotionCountRow], [graduatedPromotion]] = await Promise.all([
    db
      .select({ total: count() })
      .from(studentPromotions)
      .where(
        and(
          eq(studentPromotions.userId, userId),
          notInArray(studentPromotions.status, ["placed", "graduated"])
        )
      ),
    db
      .select({ id: studentPromotions.id })
      .from(studentPromotions)
      .where(
        and(
          eq(studentPromotions.userId, userId),
          or(
            eq(studentPromotions.decision, "graduate"),
            eq(studentPromotions.status, "graduated")
          )
        )
      )
      .limit(1),
  ])
  const openPromotionCount = Number(openPromotionCountRow?.total ?? 0)
  const requiresPromotionConfirmation =
    openPromotionCount > 0 && input.confirmOpenPromotions !== true
  const requiresGraduatedPromotionConfirmation =
    input.targetStatus === "active" &&
    Boolean(graduatedPromotion) &&
    input.confirmGraduatedPromotionConflict !== true
  if (
    requiresPromotionConfirmation ||
    requiresGraduatedPromotionConfirmation
  ) {
    const confirmations = [
      requiresPromotionConfirmation
        ? `This student has ${openPromotionCount} open Year-End promotion ${openPromotionCount === 1 ? "record" : "records"}.`
        : "",
      requiresGraduatedPromotionConfirmation
        ? "Year-End history contains a completed graduation record. Restoring Active will preserve that historical record."
        : "",
    ].filter(Boolean)
    return {
      ok: false,
      requiresPromotionConfirmation,
      requiresGraduatedPromotionConfirmation,
      error: `${confirmations.join(" ")} Confirm to continue.`,
    }
  }

  if (input.targetStatus === "active") {
    await db
      .update(students)
      .set({
        status: "active",
        statusChangedAt: null,
        exitReason: null,
      })
      .where(eq(students.userId, userId))

    revalidateStudentLifecycleViews(userId)
    return { ok: true, status: "active", unpaidBalancePaise: 0 }
  }

  const reason = input.reason ?? ""

  // Always check unpaid balance live on the server
  const dueRows = await db
    .select({
      totalPaise: feeDues.totalPaise,
      paidPaise: feeDues.paidPaise,
    })
    .from(feeDues)
    .where(eq(feeDues.userId, userId))

  let unpaidBalancePaise = 0
  for (const row of dueRows) {
    if (row.totalPaise > row.paidPaise) {
      unpaidBalancePaise += row.totalPaise - row.paidPaise
    }
  }

  if (unpaidBalancePaise > 0 && input.acknowledgeUnpaidBalance !== true) {
    return {
      ok: false,
      requiresAcknowledgement: true,
      unpaidBalancePaise,
      error: `This student has an unpaid balance of ${formatInr(unpaidBalancePaise)}. Confirm acknowledgement to proceed.`,
    }
  }

  await db
    .update(students)
    .set({
      status: input.targetStatus,
      statusChangedAt: effectiveDate ?? null,
      exitReason: reason || null,
    })
    .where(eq(students.userId, userId))

  revalidateStudentLifecycleViews(userId)

  return {
    ok: true,
    status: input.targetStatus,
    unpaidBalancePaise,
  }
}

function revalidateStudentLifecycleViews(userId: string) {
  revalidatePath("/admin/student-lifecycle")
  revalidatePath(`/admin/student-lifecycle/${userId}`)
  revalidatePath("/admin/dashboard")
  revalidatePath("/admin/admissions")
  revalidatePath("/admin/admit-cards")
  revalidatePath("/admin/attendance")
  revalidatePath("/admin/fees")
  revalidatePath("/admin/marks")
  revalidatePath("/admin/results")
  revalidatePath("/admin/year-end")
  revalidatePath("/student/dashboard")
  revalidatePath("/student/admissions")
  revalidatePath("/student/attendance")
  revalidatePath("/student/fees")
  revalidatePath("/student/exams")
  revalidatePath("/student/admit-cards")
  revalidatePath("/student/results")
  revalidatePath("/student/progression")
  revalidatePath("/student/notices")
}