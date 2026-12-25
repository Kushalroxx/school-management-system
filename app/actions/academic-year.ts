"use server"

import { revalidatePath } from "next/cache"
import { eq } from "drizzle-orm"

import { assertAdmin } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { academicYears } from "@/lib/db/schema"
import { isDatabaseConstraintError } from "@/lib/services/academic"
import {
  academicYearSchema,
  type AcademicActionState,
} from "@/lib/validations/academic"

export async function createAcademicYearAction(
  _previousState: AcademicActionState,
  formData: FormData
): Promise<AcademicActionState> {
  await assertAdmin()

  const parsed = academicYearSchema.safeParse({
    label: formData.get("label"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
    isActive: formData.get("isActive") === "on",
  })

  if (!parsed.success) {
    return {
      message:
        parsed.error.issues[0]?.message ?? "Check the academic year fields.",
      success: false,
    }
  }

  const now = new Date().toISOString()
  try {
    db.transaction((tx) => {
      if (parsed.data.isActive) {
        tx.update(academicYears)
          .set({ isActive: false, updatedAt: now })
          .where(eq(academicYears.isActive, true))
          .run()
      }

      tx.insert(academicYears)
        .values({
          ...parsed.data,
          createdAt: now,
          updatedAt: now,
        })
        .run()
    })
  } catch (error) {
    if (isDatabaseConstraintError(error)) {
      return {
        message: "That academic year label is already in use.",
        success: false,
      }
    }

    throw error
  }

  revalidatePath("/admin/academic-setup")
  revalidatePath("/admin/academic-setup/academic-years")
  revalidatePath("/admin/dashboard")

  return { message: "Academic year created.", success: true }
}

export async function activateAcademicYearAction(formData: FormData) {
  await assertAdmin()

  const yearId = Number(formData.get("yearId"))
  if (!Number.isSafeInteger(yearId) || yearId < 1) {
    throw new Error("A valid academic year is required.")
  }

  const now = new Date().toISOString()
  const activated = db.transaction((tx) => {
    const [year] = tx
      .select({ id: academicYears.id })
      .from(academicYears)
      .where(eq(academicYears.id, yearId))
      .limit(1)
      .all()

    if (!year) {
      return false
    }

    tx.update(academicYears)
      .set({ isActive: false, updatedAt: now })
      .where(eq(academicYears.isActive, true))
      .run()
    tx.update(academicYears)
      .set({ isActive: true, updatedAt: now })
      .where(eq(academicYears.id, yearId))
      .run()

    return true
  })

  if (!activated) {
    throw new Error("The selected academic year does not exist.")
  }

  revalidatePath("/admin/academic-setup")
  revalidatePath("/admin/academic-setup/academic-years")
  revalidatePath("/admin/academic-setup/classes")
  revalidatePath("/admin/dashboard")
}
