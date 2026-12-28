"use server"

import { revalidatePath } from "next/cache"
import { and, eq, sql } from "drizzle-orm"

import { assertAdmin } from "@/lib/auth/session"
import { getDb } from "@/lib/db"
import {
  academicYearClasses,
  classes,
  enrollments,
  feeDueItems,
  feeDues,
  feePayments,
  feeReceipts,
  sections,
  students,
  users,
} from "@/lib/db/schema"
import {
  type CalculatedFeeItem,
  calculateDueItemsForStudents,
  getFeeManagementData,
} from "@/lib/services/fees"
import { isDatabaseConstraintError } from "@/lib/services/academic"
import {
  createDuesSchema,
  recordPaymentSchema,
  type FeeActionState,
} from "@/lib/validations/fees"

function failure(message: string): FeeActionState {
  return { message, success: false }
}

export async function createSemesterDuesAction(
  _previousState: FeeActionState,
  formData: FormData
): Promise<FeeActionState> {
  const admin = await assertAdmin()
  const parsed = createDuesSchema.safeParse({
    applicationId: formData.get("applicationId"),
    semester: formData.get("semester"),
    amountPerStudent: formData.get("amountPerStudent"),
  })
  if (!parsed.success) {
    return failure(
      parsed.error.issues[0]?.message ?? "Check the due creation fields."
    )
  }

  const db = getDb()
  const now = new Date().toISOString()
  const management = await getFeeManagementData()
  if (!management.activeYear) {
    return failure("Activate an academic year before creating semester dues.")
  }

  const targets = parsed.data.applicationId
    ? management.students.filter(
        (student) => student.applicationId === parsed.data.applicationId
      )
    : management.students
  if (targets.length === 0) {
    return failure("No placed students are available for these semester dues.")
  }

  const unsupportedTargets = targets.filter(
    (target) => parsed.data.semester > (target.semesterCount ?? 12)
  )
  if (unsupportedTargets.length > 0) {
    const firstTarget = unsupportedTargets[0]
    return failure(
      `Semester ${parsed.data.semester} is not configured for ${firstTarget.className}; no dues were created.`
    )
  }

  const existingRows = await db
    .select({ applicationId: feeDues.applicationId })
    .from(feeDues)
    .innerJoin(
      academicYearClasses,
      eq(feeDues.academicYearClassId, academicYearClasses.id)
    )
    .where(
      and(
        eq(feeDues.semester, parsed.data.semester),
        eq(academicYearClasses.academicYearId, management.activeYear.id)
      )
    )
  const existingApplicationIds = new Set(
    existingRows.map((row) => row.applicationId)
  )
  const studentsToCreate = targets.filter(
    (target) => !existingApplicationIds.has(target.applicationId)
  )
  let duplicateCount = targets.length - studentsToCreate.length

  if (studentsToCreate.length === 0) {
    return failure("Semester dues already exist for every selected student.")
  }

  const itemsByApplication =
    parsed.data.amountPerStudent === undefined
      ? await calculateDueItemsForStudents(
          studentsToCreate,
          parsed.data.semester
        )
      : new Map<number, CalculatedFeeItem[]>()
  const preparedDues = studentsToCreate.map((student) => ({
    student,
    items:
      parsed.data.amountPerStudent === undefined
        ? (itemsByApplication.get(student.applicationId) ?? [])
        : [
            {
              feeStructureId: null,
              description: "Admin-set semester due",
              amountPaise: parsed.data.amountPerStudent,
            },
          ],
  }))
  const studentsMissingFees = preparedDues.filter(
    ({ items }) => items.length === 0
  )
  if (studentsMissingFees.length > 0) {
    const firstStudent = studentsMissingFees[0].student
    const additionalCount = studentsMissingFees.length - 1
    const additionalMessage =
      additionalCount > 0 ? ` and ${additionalCount} more` : ""
    return failure(
      `No applicable fees are configured for ${firstStudent.studentName} in ${firstStudent.className}${additionalMessage}. Configure the class, stream, or selected-subject fee before creating dues.`
    )
  }

  let createdCount = 0
  for (const { student: target, items } of preparedDues) {
    const totalPaise = items.reduce(
      (total, item) => total + item.amountPaise,
      0
    )

    const insertDue = db.insert(feeDues).values({
      applicationId: target.applicationId,
      userId: target.userId,
      academicYearClassId: target.academicYearClassId,
      semester: parsed.data.semester,
      totalPaise,
      paidPaise: 0,
      status: totalPaise === 0 ? "paid" : "unpaid",
      createdBy: admin.id,
      createdAt: now,
      updatedAt: now,
    })

    try {
      await db.batch([
        insertDue,
        db.insert(feeDueItems).values(
          items.map((item) => ({
            feeDueId: sql<number>`
              (
                SELECT ${feeDues.id}
                FROM ${feeDues}
                WHERE ${feeDues.applicationId} = ${target.applicationId}
                  AND ${feeDues.semester} = ${parsed.data.semester}
              )
            `,
            feeStructureId: item.feeStructureId,
            description: item.description,
            amountPaise: item.amountPaise,
          }))
        ),
      ])
      createdCount += 1
    } catch (error) {
      const [concurrentDue] = await db
        .select({ id: feeDues.id })
        .from(feeDues)
        .where(
          and(
            eq(feeDues.applicationId, target.applicationId),
            eq(feeDues.semester, parsed.data.semester)
          )
        )
        .limit(1)
      if (concurrentDue) {
        duplicateCount += 1
      } else {
        throw error
      }
    }
  }

  revalidatePath("/admin/fees")
  revalidatePath("/student/fees")
  revalidatePath("/student/dashboard")

  if (createdCount === 0) {
    return duplicateCount > 0
      ? failure("Semester dues already exist for every selected student.")
      : failure("No dues could be created.")
  }

  const duplicateMessage =
    duplicateCount > 0
      ? ` ${duplicateCount} student${duplicateCount === 1 ? " already had" : "s already had"} dues for this semester.`
      : ""
  return {
    message: `Created semester dues for ${createdCount} student${createdCount === 1 ? "" : "s"}.${duplicateMessage}`,
    success: true,
  }
}

export async function recordFeePaymentAction(
  _previousState: FeeActionState,
  formData: FormData
): Promise<FeeActionState> {
  const admin = await assertAdmin()
  const parsed = recordPaymentSchema.safeParse({
    feeDueId: formData.get("feeDueId"),
    amount: formData.get("amount"),
  })
  if (!parsed.success) {
    return failure(
      parsed.error.issues[0]?.message ?? "Check the payment fields."
    )
  }

  const db = getDb()
  const [due] = await db
    .select({
      id: feeDues.id,
      applicationId: feeDues.applicationId,
      userId: feeDues.userId,
      totalPaise: feeDues.totalPaise,
      paidPaise: feeDues.paidPaise,
      semester: feeDues.semester,
    })
    .from(feeDues)
    .where(eq(feeDues.id, parsed.data.feeDueId))
    .limit(1)
  if (!due) {
    return failure("The selected fee due could not be found.")
  }

  const balancePaise = due.totalPaise - due.paidPaise
  if (parsed.data.amount > balancePaise) {
    return failure(
      `This payment exceeds the outstanding balance of ₹${(balancePaise / 100).toFixed(2)}.`
    )
  }

  const [details] = await db
    .select({
      studentName: users.name,
      studentNumber: students.studentNumber,
      className: classes.name,
      sectionName: sections.name,
    })
    .from(enrollments)
    .innerJoin(students, eq(enrollments.userId, students.userId))
    .innerJoin(users, eq(students.userId, users.id))
    .innerJoin(
      academicYearClasses,
      eq(enrollments.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(sections, eq(enrollments.sectionId, sections.id))
    .where(eq(enrollments.applicationId, due.applicationId))
    .limit(1)

  if (!details) {
    return failure("Receipt details could not be prepared.")
  }

  const now = new Date()
  const receiptNumber = `RCT-${now.getUTCFullYear()}-${crypto
    .randomUUID()
    .toUpperCase()}`

  try {
    const [, insertedReceipts] = await db.batch([
      db.insert(feePayments).values({
        feeDueId: due.id,
        amountPaise: parsed.data.amount,
        recordedBy: admin.id,
        recordedAt: now.toISOString(),
      }),
      db
        .insert(feeReceipts)
        .values({
          paymentId: sql<number>`last_insert_rowid()`,
          receiptNumber,
          studentName: details.studentName,
          studentNumber: details.studentNumber,
          className: details.className,
          sectionName: details.sectionName,
          semester: due.semester,
          amountPaise: parsed.data.amount,
          balancePaise: sql<number>`(
            SELECT ${feeDues.totalPaise} - ${feeDues.paidPaise}
            FROM ${feeDues}
            WHERE ${feeDues.id} = ${due.id}
          )`,
          issuedAt: now.toISOString(),
        })
        .returning({ balancePaise: feeReceipts.balancePaise }),
    ])
    const receipt = insertedReceipts[0]
    if (!receipt) {
      throw new Error("Payment was recorded without issuing a receipt.")
    }

    revalidatePath("/admin/fees")
    revalidatePath(`/admin/student-lifecycle/${due.userId}`)
    revalidatePath("/student/fees")
    revalidatePath("/student/dashboard")
    return {
      message:
        receipt.balancePaise === 0
          ? `Payment recorded and receipt ${receiptNumber} issued. The due is fully paid.`
          : `Part payment recorded and receipt ${receiptNumber} issued. Balance: ₹${(receipt.balancePaise / 100).toFixed(2)}.`,
      success: true,
    }
  } catch (error) {
    if (isDatabaseConstraintError(error)) {
      return failure(
        "The payment was not recorded because the outstanding balance changed or a receipt could not be issued. Refresh and try again."
      )
    }
    throw error
  }
}
