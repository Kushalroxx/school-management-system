"use server"

import { revalidatePath } from "next/cache"
import { eq } from "drizzle-orm"

import { assertAdmin } from "@/lib/auth/session"
import { getDb } from "@/lib/db"
import {
  academicYearClasses,
  boardRules,
  streams,
  subjects,
} from "@/lib/db/schema"
import { normalizeGradeScale } from "@/lib/grading"
import { isDatabaseConstraintError } from "@/lib/services/academic"
import {
  boardRuleSchema,
  subjectSchema,
  type AcademicActionState,
} from "@/lib/validations/academic"

export async function createSubjectAction(
  _previousState: AcademicActionState,
  formData: FormData
): Promise<AcademicActionState> {
  await assertAdmin()

  const parsed = subjectSchema.safeParse({
    academicYearClassId: formData.get("academicYearClassId"),
    streamId: formData.get("streamId"),
    code: formData.get("code"),
    name: formData.get("name"),
    category: formData.get("category"),
  })
  if (!parsed.success) {
    return {
      message: parsed.error.issues[0]?.message ?? "Check the subject fields.",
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

  try {
    await db.insert(subjects).values({
      ...parsed.data,
      createdAt: new Date().toISOString(),
    })
  } catch (error) {
    if (isDatabaseConstraintError(error)) {
      return {
        message: "That subject code already exists for this class and scope.",
        success: false,
      }
    }
    throw error
  }

  revalidatePath("/admin/academic-setup")
  revalidatePath("/admin/academic-setup/subjects")
  revalidatePath("/admin/academic-setup/fees")
  revalidatePath("/admin/academic-setup/assignments")
  return { message: "Subject added.", success: true }
}

export async function saveBoardRuleAction(
  _previousState: AcademicActionState,
  formData: FormData
): Promise<AcademicActionState> {
  await assertAdmin()

  const gradeLabels = formData.getAll("gradeLabel")
  const gradeMinPercentages = formData.getAll("gradeMinPercentage")
  const gradeScale = gradeLabels.map((label, index) => ({
    grade: typeof label === "string" ? label : "",
    minPercentage:
      typeof gradeMinPercentages[index] === "string"
        ? gradeMinPercentages[index]
        : "",
  }))

  const parsed = boardRuleSchema.safeParse({
    academicYearClassId: formData.get("academicYearClassId"),
    boardName: formData.get("boardName"),
    semesterCount: formData.get("semesterCount"),
    minimumLanguages: formData.get("minimumLanguages"),
    minimumCompulsory: formData.get("minimumCompulsory"),
    minimumElectives: formData.get("minimumElectives"),
    passPercentage: formData.get("passPercentage"),
    gradeScale,
    combinationNotes: formData.get("combinationNotes") ?? "",
  })
  if (!parsed.success) {
    return {
      message:
        parsed.error.issues[0]?.message ?? "Check the board rule fields.",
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

  const { academicYearClassId, gradeScale: parsedGradeScale, ...rule } =
    parsed.data
  const now = new Date().toISOString()
  const values = {
    academicYearClassId,
    ...rule,
    gradeScale: JSON.stringify(normalizeGradeScale(parsedGradeScale)),
    updatedAt: now,
  }
  await db
    .insert(boardRules)
    .values(values)
    .onConflictDoUpdate({
      target: [boardRules.academicYearClassId],
      set: {
        ...rule,
        gradeScale: values.gradeScale,
        updatedAt: now,
      },
    })

  revalidatePath("/admin/academic-setup")
  revalidatePath("/admin/academic-setup/board-rules")
  revalidatePath("/admin/academic-setup/fees")
  revalidatePath("/admin/results")
  revalidatePath("/student/results")
  return {
    message: "Board settings and grade scale saved.",
    success: true,
  }
}
