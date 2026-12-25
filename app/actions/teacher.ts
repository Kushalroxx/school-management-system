"use server"

import { APIError } from "better-auth/api"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { and, eq } from "drizzle-orm"

import { assertAdmin } from "@/lib/auth/session"
import { getAuth } from "@/lib/auth/config"
import { getDb } from "@/lib/db"
import {
  sections,
  subjects,
  teacherAssignments,
  teachers,
  users,
} from "@/lib/db/schema"
import { isDatabaseConstraintError } from "@/lib/services/academic"
import {
  teacherAssignmentSchema,
  teacherSchema,
  type AcademicActionState,
} from "@/lib/validations/academic"

function isDuplicateTeacherAccountError(error: unknown): boolean {
  if (!(error instanceof APIError)) {
    return false
  }

  const body = error.body
  const code =
    typeof body === "object" &&
    body !== null &&
    "code" in body &&
    typeof body.code === "string"
      ? body.code
      : undefined

  return [
    "USER_ALREADY_EXISTS",
    "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
    "USERNAME_IS_ALREADY_TAKEN",
  ].includes(code ?? "")
}

export async function createTeacherAction(
  _previousState: AcademicActionState,
  formData: FormData
): Promise<AcademicActionState> {
  await assertAdmin()

  const parsed = teacherSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    username: formData.get("username"),
    employeeCode: formData.get("employeeCode"),
    password: formData.get("password"),
  })
  if (!parsed.success) {
    return {
      message: parsed.error.issues[0]?.message ?? "Check the teacher fields.",
      success: false,
    }
  }

  const auth = getAuth()
  const db = getDb()
  const requestHeaders = await headers()
  let userId: string | undefined
  try {
    const result = await auth.api.createUser({
      body: {
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
        role: "teacher",
        data: {
          username: parsed.data.username,
          displayUsername: parsed.data.username,
        },
      },
      headers: requestHeaders,
    })
    userId = result.user.id

    await db.insert(teachers).values({
      userId,
      employeeCode: parsed.data.employeeCode,
      createdAt: new Date().toISOString(),
    })
  } catch (error) {
    if (userId) {
      try {
        const removal = await auth.api.removeUser({
          body: { userId },
          headers: requestHeaders,
        })
        if (!removal.success) {
          throw new Error(
            "Better Auth did not remove the incomplete teacher account."
          )
        }
      } catch (cleanupError) {
        console.error("Teacher account rollback failed.", cleanupError)
        throw new AggregateError(
          [error, cleanupError],
          "Teacher creation failed and the incomplete account could not be removed."
        )
      }
    }

    if (
      isDuplicateTeacherAccountError(error) ||
      isDatabaseConstraintError(error)
    ) {
      return {
        message: "That email, username or employee code is already registered.",
        success: false,
      }
    }
    throw error
  }

  revalidatePath("/admin/academic-setup")
  revalidatePath("/admin/academic-setup/teachers")
  revalidatePath("/admin/academic-setup/assignments")
  return { message: "Teacher account created.", success: true }
}

export async function createTeacherAssignmentAction(
  _previousState: AcademicActionState,
  formData: FormData
): Promise<AcademicActionState> {
  await assertAdmin()

  const parsed = teacherAssignmentSchema.safeParse({
    teacherId: formData.get("teacherId"),
    sectionId: formData.get("sectionId"),
    subjectId: formData.get("subjectId"),
  })
  if (!parsed.success) {
    return {
      message:
        parsed.error.issues[0]?.message ?? "Check the assignment fields.",
      success: false,
    }
  }

  const db = getDb()
  const [teacher] = await db
    .select({ id: teachers.id })
    .from(teachers)
    .innerJoin(users, eq(teachers.userId, users.id))
    .where(
      and(
        eq(teachers.id, parsed.data.teacherId),
        eq(users.banned, false),
        eq(users.role, "teacher")
      )
    )
    .limit(1)
  if (!teacher) {
    return {
      message: "Select an active teacher account.",
      success: false,
    }
  }

  const [sectionSubject] = await db
    .select({
      sectionId: sections.id,
      sectionOfferingId: sections.academicYearClassId,
      subjectId: subjects.id,
      subjectOfferingId: subjects.academicYearClassId,
    })
    .from(sections)
    .innerJoin(subjects, eq(subjects.id, parsed.data.subjectId))
    .where(eq(sections.id, parsed.data.sectionId))
    .limit(1)
  if (
    !sectionSubject ||
    sectionSubject.sectionOfferingId !== sectionSubject.subjectOfferingId
  ) {
    return {
      message:
        "The subject must be offered to the selected section's class and year.",
      success: false,
    }
  }

  try {
    await db.insert(teacherAssignments).values({
      ...parsed.data,
      academicYearClassId: sectionSubject.sectionOfferingId,
      createdAt: new Date().toISOString(),
    })
  } catch (error) {
    if (isDatabaseConstraintError(error)) {
      return {
        message: "This teacher, section and subject assignment already exists.",
        success: false,
      }
    }
    throw error
  }

  revalidatePath("/admin/academic-setup")
  revalidatePath("/admin/academic-setup/assignments")
  return { message: "Teacher assigned.", success: true }
}
