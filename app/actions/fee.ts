"use server"

import { revalidatePath } from "next/cache"
import { eq } from "drizzle-orm"

import { assertAdmin } from "@/lib/auth/session"
import { getDb } from "@/lib/db"
import {
  academicYearClasses,
  boardRules,
  feeStructures,
  streams,
  subjects,
} from "@/lib/db/schema"
import { isDatabaseConstraintError } from "@/lib/services/academic"
import {
  feeStructureSchema,
  type AcademicActionState,
} from "@/lib/validations/academic"

export async function createFeeStructureAction(
  _previousState: AcademicActionState,
  formData: FormData
): Promise<AcademicActionState> {
  await assertAdmin()

  const parsed = feeStructureSchema.safeParse({
    academicYearClassId: formData.get("academicYearClassId"),
    semester: formData.get("semester"),
    streamId: formData.get("streamId"),
    subjectId: formData.get("subjectId"),
    amount: formData.get("amount"),
  })
  if (!parsed.success) {
    return {
      message: parsed.error.issues[0]?.message ?? "Check the fee fields.",
      success: false,
    }
  }

  const db = getDb()
  const [classOffering] = await db
    .select({ id: academicYearClasses.id })
    .from(academicYearClasses)
    .where(eq(academicYearClasses.id, parsed.data.academicYearClassId))
    .limit(1)
  if (!classOffering) {
    return {
      message: "Choose a class offered in an academic year.",
      success: false,
    }
  }

  if (parsed.data.streamId) {
    const [stream] = await db
      .select({
        id: streams.id,
        academicYearClassId: streams.academicYearClassId,
      })
      .from(streams)
      .where(eq(streams.id, parsed.data.streamId))
      .limit(1)
    if (
      !stream ||
      stream.academicYearClassId !== parsed.data.academicYearClassId
    ) {
      return {
        message: "The selected stream does not belong to this class and year.",
        success: false,
      }
    }
  }

  if (parsed.data.subjectId) {
    const [subject] = await db
      .select({
        id: subjects.id,
        academicYearClassId: subjects.academicYearClassId,
      })
      .from(subjects)
      .where(eq(subjects.id, parsed.data.subjectId))
      .limit(1)
    if (
      !subject ||
      subject.academicYearClassId !== parsed.data.academicYearClassId
    ) {
      return {
        message: "The selected subject does not belong to this class and year.",
        success: false,
      }
    }
  }

  const [rule] = await db
    .select({ semesterCount: boardRules.semesterCount })
    .from(boardRules)
    .where(eq(boardRules.academicYearClassId, parsed.data.academicYearClassId))
    .limit(1)
  if (rule && parsed.data.semester > rule.semesterCount) {
    return {
      message: `This class has ${rule.semesterCount} configured semesters.`,
      success: false,
    }
  }

  const { amount, ...fee } = parsed.data
  try {
    await db.insert(feeStructures).values({
      ...fee,
      amountPaise: amount,
      createdAt: new Date().toISOString(),
    })
  } catch (error) {
    if (isDatabaseConstraintError(error)) {
      return {
        message: "A fee already exists for this class, semester and scope.",
        success: false,
      }
    }
    throw error
  }

  revalidatePath("/admin/academic-setup")
  revalidatePath("/admin/academic-setup/fees")
  return { message: "Semester fee added.", success: true }
}
