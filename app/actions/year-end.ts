"use server"

import { revalidatePath } from "next/cache"

import { assertAdmin, requireRole } from "@/lib/auth/session"
import {
  applyYearEndDecisions,
  approveStudentPromotionChoices,
  placePromotedStudent,
  saveStudentPromotionChoices,
} from "@/lib/services/year-end"
import {
  placePromotionSchema,
  progressionChoiceSchema,
  promotionIdSchema,
  yearEndDecisionSchema,
  type YearEndActionState,
} from "@/lib/validations/year-end"

function failure(message: string): YearEndActionState {
  return { message, success: false }
}

export async function applyPromotionDecisionsAction(
  _previousState: YearEndActionState,
  formData: FormData
): Promise<YearEndActionState> {
  const admin = await assertAdmin()
  const parsed = yearEndDecisionSchema.safeParse({
    sourceYearId: formData.get("sourceYearId"),
    targetYearId: formData.get("targetYearId"),
    applicationIds: formData.getAll("applicationIds"),
    decision: formData.get("decision"),
    acknowledgeUnpaidBalance:
      formData.get("acknowledgeUnpaidBalance") === "true",
  })
  if (!parsed.success) {
    return failure(
      parsed.error.issues[0]?.message ?? "Check the year-end selection."
    )
  }

  const outcome = await applyYearEndDecisions({
    sourceYearId: parsed.data.sourceYearId,
    targetYearId: parsed.data.targetYearId ?? null,
    applicationIds: parsed.data.applicationIds,
    decision: parsed.data.decision,
    acknowledgeUnpaidBalance:
      parsed.data.acknowledgeUnpaidBalance === true,
    adminId: admin.id,
  })

  revalidatePath("/admin/year-end")
  revalidatePath("/admin/dashboard")
  revalidatePath("/admin/fees")
  revalidatePath("/student/progression")
  revalidatePath("/student/dashboard")
  revalidatePath("/student/fees")

  if (outcome.applied === 0) {
    return failure(
      outcome.errors.slice(0, 3).join(" ") ||
        "No year-end decisions could be applied."
    )
  }

  const label =
    parsed.data.decision === "promote"
      ? "promoted"
      : parsed.data.decision === "repeat"
        ? "marked to repeat"
        : "marked graduated"
  const suffix =
    outcome.errors.length > 0
      ? ` ${outcome.errors.length} could not be updated: ${outcome.errors
          .slice(0, 3)
          .join(" ")}`
      : ""
  return {
    success: true,
    message: `${outcome.applied} student${outcome.applied === 1 ? "" : "s"} ${label}.${suffix}`,
  }
}

export async function approvePromotionChoicesAction(
  _previousState: YearEndActionState,
  formData: FormData
): Promise<YearEndActionState> {
  await assertAdmin()
  const parsed = promotionIdSchema.safeParse({
    promotionId: formData.get("promotionId"),
  })
  if (!parsed.success) {
    return failure("This year-end record could not be found.")
  }

  const outcome = await approveStudentPromotionChoices(parsed.data.promotionId)
  revalidatePath("/admin/year-end")
  revalidatePath("/student/progression")
  revalidatePath("/student/dashboard")

  if (!outcome.ok) {
    return failure(outcome.error)
  }
  return { success: true, message: outcome.message }
}

export async function placePromotedStudentAction(
  _previousState: YearEndActionState,
  formData: FormData
): Promise<YearEndActionState> {
  const admin = await assertAdmin()
  const parsed = placePromotionSchema.safeParse({
    promotionId: formData.get("promotionId"),
    sectionId: formData.get("sectionId"),
  })
  if (!parsed.success) {
    return failure(
      parsed.error.issues[0]?.message ?? "Choose a section with a free seat."
    )
  }

  const outcome = await placePromotedStudent({
    promotionId: parsed.data.promotionId,
    sectionId: parsed.data.sectionId,
    adminId: admin.id,
  })

  revalidatePath("/admin/year-end")
  revalidatePath("/admin/dashboard")
  revalidatePath("/admin/fees")
  revalidatePath("/admin/admissions")
  revalidatePath("/student/progression")
  revalidatePath("/student/dashboard")
  revalidatePath("/student/fees")

  if (!outcome.ok) {
    return failure(outcome.error)
  }
  return { success: true, message: outcome.message }
}

export async function saveProgressionChoicesAction(
  _previousState: YearEndActionState,
  formData: FormData
): Promise<YearEndActionState> {
  const user = await requireRole("student")
  const parsed = progressionChoiceSchema.safeParse({
    promotionId: formData.get("promotionId"),
    streamId: formData.get("streamId"),
    subjectIds: formData.getAll("subjectIds"),
  })
  if (!parsed.success) {
    return failure(
      parsed.error.issues[0]?.message ?? "Choose valid progression options."
    )
  }

  const outcome = await saveStudentPromotionChoices({
    promotionId: parsed.data.promotionId,
    userId: user.id,
    streamId: parsed.data.streamId,
    subjectIds: parsed.data.subjectIds,
  })

  revalidatePath("/student/progression")
  revalidatePath("/student/dashboard")
  revalidatePath("/admin/year-end")

  if (!outcome.ok) {
    return failure(outcome.error)
  }
  return { success: true, message: outcome.message }
}
