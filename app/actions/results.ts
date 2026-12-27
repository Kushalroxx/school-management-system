"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { assertAdmin } from "@/lib/auth/session"
import { publishExamResults } from "@/lib/services/results"

export type PublishResultsActionState = {
  message: string
  success: boolean
}

const publishSchema = z.object({
  examId: z.coerce.number().int().positive(),
})

export async function publishResultsAction(
  _previousState: PublishResultsActionState,
  formData: FormData
): Promise<PublishResultsActionState> {
  const admin = await assertAdmin()

  const parsed = publishSchema.safeParse({
    examId: formData.get("examId"),
  })
  if (!parsed.success) {
    return {
      message: "Choose a valid exam before publishing results.",
      success: false,
    }
  }

  const outcome = await publishExamResults(parsed.data.examId, admin.id)
  if (!outcome.ok) {
    return { message: outcome.error, success: false }
  }

  revalidatePath("/admin/results")
  revalidatePath("/admin/dashboard")
  revalidatePath("/student/results")
  revalidatePath("/student/dashboard")

  return { message: outcome.message, success: true }
}
