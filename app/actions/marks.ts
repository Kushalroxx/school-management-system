"use server"

import type { BatchItem } from "drizzle-orm/batch"
import { and, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"

import { assertStaff } from "@/lib/auth/session"
import { getDb } from "@/lib/db"
import { marks } from "@/lib/db/schema"
import { isDatabaseConstraintError } from "@/lib/services/academic"
import { getMarkingWorkspace } from "@/lib/services/marks"
import {
  markingScopeSchema,
  parseMarkInput,
  type MarksActionState,
} from "@/lib/validations/marks"

const scoreFieldPrefix = "score_"

export async function saveMarksAction(
  _previousState: MarksActionState,
  formData: FormData
): Promise<MarksActionState> {
  const user = await assertStaff()
  const db = getDb()

  const parsedScope = markingScopeSchema.safeParse({
    paperId: formData.get("paperId"),
    sectionId: formData.get("sectionId"),
  })
  if (!parsedScope.success) {
    return {
      message: "Choose a valid paper and section before saving marks.",
      success: false,
    }
  }

  const workspace = await getMarkingWorkspace(
    { id: user.id, role: user.role },
    parsedScope.data.paperId,
    parsedScope.data.sectionId
  )
  if (!workspace) {
    return {
      message:
        "You do not have permission to enter marks for this paper and section.",
      success: false,
    }
  }

  const rosterById = new Map(
    workspace.roster.map((entry) => [entry.applicationId, entry])
  )
  const seenApplicationIds = new Set<number>()
  const operations: BatchItem<"sqlite">[] = []
  const now = new Date().toISOString()

  for (const [key, rawValue] of formData.entries()) {
    if (!key.startsWith(scoreFieldPrefix)) {
      continue
    }

    const applicationIdText = key.slice(scoreFieldPrefix.length)
    if (!/^\d+$/.test(applicationIdText)) {
      return {
        message:
          "One or more mark entries could not be read. Refresh and try again.",
        success: false,
      }
    }

    const applicationId = Number(applicationIdText)
    const entry = rosterById.get(applicationId)
    if (!entry) {
      return {
        message:
          "One or more mark entries do not belong to this paper and section roster.",
        success: false,
      }
    }
    if (seenApplicationIds.has(applicationId)) {
      return {
        message: "A mark was submitted more than once. Refresh and try again.",
        success: false,
      }
    }
    seenApplicationIds.add(applicationId)

    if (typeof rawValue !== "string") {
      return {
        message: `Enter a valid mark for ${entry.studentName}.`,
        success: false,
      }
    }

    const parsedMark = parseMarkInput(rawValue, workspace.paper.maxMarks)
    if (parsedMark.kind === "invalid") {
      return {
        message: `${entry.studentName}: ${parsedMark.message}`,
        success: false,
      }
    }

    if (parsedMark.kind === "clear") {
      if (entry.mark) {
        operations.push(
          db
            .delete(marks)
            .where(
              and(
                eq(marks.paperId, workspace.paper.id),
                eq(marks.applicationId, applicationId)
              )
            )
        )
      }
      continue
    }

    const isAbsent = parsedMark.kind === "absent"
    const score = parsedMark.kind === "score" ? parsedMark.score : null
    if (
      entry.mark &&
      entry.mark.isAbsent === isAbsent &&
      entry.mark.score === score
    ) {
      continue
    }

    operations.push(
      db
        .insert(marks)
        .values({
          paperId: workspace.paper.id,
          applicationId,
          academicYearClassId: workspace.paper.academicYearClassId,
          subjectId: workspace.paper.subjectId,
          score,
          isAbsent,
          enteredBy: user.id,
          updatedBy: user.id,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [marks.paperId, marks.applicationId],
          set: {
            score,
            isAbsent,
            updatedBy: user.id,
            updatedAt: now,
          },
        })
    )
  }

  const firstOperation = operations[0]
  if (!firstOperation) {
    return { message: "No mark changes to save.", success: true }
  }

  try {
    await db.batch([firstOperation, ...operations.slice(1)])
  } catch (error) {
    if (isDatabaseConstraintError(error)) {
      return {
        message:
          "Marks could not be saved because the enrollment or paper changed. Refresh and try again.",
        success: false,
      }
    }
    throw error
  }

  revalidatePath("/admin/marks")
  revalidatePath("/teacher/marks")
  return {
    message: `Saved ${operations.length} mark ${operations.length === 1 ? "change" : "changes"}.`,
    success: true,
  }
}
