"use server"

import { revalidatePath } from "next/cache"
import { eq } from "drizzle-orm"

import { assertAdmin } from "@/lib/auth/session"
import { getDb } from "@/lib/db"
import {
  academicYearClasses,
  academicYears,
  classes,
  sections,
  streams,
} from "@/lib/db/schema"
import { isDatabaseConstraintError } from "@/lib/services/academic"
import {
  academicYearClassSchema,
  classSchema,
  sectionSchema,
  streamSchema,
  type AcademicActionState,
} from "@/lib/validations/academic"

export async function createClassAction(
  _previousState: AcademicActionState,
  formData: FormData
): Promise<AcademicActionState> {
  await assertAdmin()

  const parsed = classSchema.safeParse({
    name: formData.get("name"),
    sortOrder: formData.get("sortOrder"),
  })
  if (!parsed.success) {
    return {
      message: parsed.error.issues[0]?.message ?? "Check the class fields.",
      success: false,
    }
  }

  const db = getDb()
  try {
    await db
      .insert(classes)
      .values({ ...parsed.data, createdAt: new Date().toISOString() })
  } catch (error) {
    if (isDatabaseConstraintError(error)) {
      return {
        message: "That class name or display order is already registered.",
        success: false,
      }
    }
    throw error
  }

  revalidatePath("/admin/academic-setup")
  revalidatePath("/admin/academic-setup/classes")
  return {
    message: "Class added to the shared class catalogue.",
    success: true,
  }
}

export async function addClassToAcademicYearAction(
  _previousState: AcademicActionState,
  formData: FormData
): Promise<AcademicActionState> {
  await assertAdmin()

  const parsed = academicYearClassSchema.safeParse({
    academicYearId: formData.get("academicYearId"),
    classId: formData.get("classId"),
    streamsEnabled: formData.get("streamsEnabled") === "on",
  })
  if (!parsed.success) {
    return {
      message:
        parsed.error.issues[0]?.message ?? "Choose an academic year and class.",
      success: false,
    }
  }

  const db = getDb()
  const [year] = await db
    .select({ id: academicYears.id })
    .from(academicYears)
    .where(eq(academicYears.id, parsed.data.academicYearId))
    .limit(1)
  const [schoolClass] = await db
    .select({ id: classes.id })
    .from(classes)
    .where(eq(classes.id, parsed.data.classId))
    .limit(1)

  if (!year || !schoolClass) {
    return {
      message: "Select an existing academic year and class.",
      success: false,
    }
  }

  try {
    await db
      .insert(academicYearClasses)
      .values({ ...parsed.data, createdAt: new Date().toISOString() })
  } catch (error) {
    if (isDatabaseConstraintError(error)) {
      return {
        message: "That class is already included in this academic year.",
        success: false,
      }
    }
    throw error
  }

  revalidatePath("/admin/academic-setup")
  revalidatePath("/admin/academic-setup/classes")
  revalidatePath("/admin/academic-setup/sections")
  revalidatePath("/admin/academic-setup/streams")
  revalidatePath("/admin/academic-setup/subjects")
  revalidatePath("/admin/academic-setup/fees")
  revalidatePath("/admin/academic-setup/board-rules")
  return { message: "Class included in the academic year.", success: true }
}

export async function createSectionAction(
  _previousState: AcademicActionState,
  formData: FormData
): Promise<AcademicActionState> {
  await assertAdmin()

  const parsed = sectionSchema.safeParse({
    academicYearClassId: formData.get("academicYearClassId"),
    name: formData.get("name"),
    seatLimit: formData.get("seatLimit"),
  })
  if (!parsed.success) {
    return {
      message: parsed.error.issues[0]?.message ?? "Check the section fields.",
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
      message: "Select a class included in an academic year.",
      success: false,
    }
  }

  try {
    await db
      .insert(sections)
      .values({ ...parsed.data, createdAt: new Date().toISOString() })
  } catch (error) {
    if (isDatabaseConstraintError(error)) {
      return {
        message:
          "A section with that name already exists in this class and year.",
        success: false,
      }
    }
    throw error
  }

  revalidatePath("/admin/academic-setup")
  revalidatePath("/admin/academic-setup/sections")
  revalidatePath("/admin/academic-setup/assignments")
  return { message: "Section created.", success: true }
}

export async function createStreamAction(
  _previousState: AcademicActionState,
  formData: FormData
): Promise<AcademicActionState> {
  await assertAdmin()

  const parsed = streamSchema.safeParse({
    academicYearClassId: formData.get("academicYearClassId"),
    name: formData.get("name"),
  })
  if (!parsed.success) {
    return {
      message: parsed.error.issues[0]?.message ?? "Check the stream fields.",
      success: false,
    }
  }

  const db = getDb()
  const [classOffering] = await db
    .select({
      id: academicYearClasses.id,
      streamsEnabled: academicYearClasses.streamsEnabled,
    })
    .from(academicYearClasses)
    .where(eq(academicYearClasses.id, parsed.data.academicYearClassId))
    .limit(1)
  if (!classOffering) {
    return {
      message: "Select a class included in an academic year.",
      success: false,
    }
  }
  if (!classOffering.streamsEnabled) {
    return {
      message: "Enable streams for this class before creating a stream.",
      success: false,
    }
  }

  try {
    await db
      .insert(streams)
      .values({ ...parsed.data, createdAt: new Date().toISOString() })
  } catch (error) {
    if (isDatabaseConstraintError(error)) {
      return {
        message:
          "A stream with that name already exists in this class and year.",
        success: false,
      }
    }
    throw error
  }

  revalidatePath("/admin/academic-setup")
  revalidatePath("/admin/academic-setup/streams")
  revalidatePath("/admin/academic-setup/subjects")
  revalidatePath("/admin/academic-setup/fees")
  return { message: "Stream created.", success: true }
}
