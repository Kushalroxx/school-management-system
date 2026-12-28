"use server"

import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { and, eq } from "drizzle-orm"
import { getDb } from "@/lib/db"
import {
  academicYearClasses,
  academicYears,
  notices,
  sections,
  streams,
  subjects,
} from "@/lib/db/schema"
import { getAuth } from "@/lib/auth/config"
import { isDatabaseConstraintError } from "@/lib/services/academic"
import {
  noticeAudienceSchema,
  type NoticeAudienceInput,
} from "@/lib/validations/notice"

type ActionResult = { ok: true } | { ok: false; error: string }

async function requireAdmin() {
  const requestHeaders = await headers()
  const auth = getAuth()
  const session = await auth.api.getSession({ headers: requestHeaders })
  if (!session || session.user.role !== "admin") {
    throw new Error("Forbidden")
  }
  return session
}

function revalidateNoticeViews() {
  revalidatePath("/admin/notices")
  revalidatePath("/notices")
  revalidatePath("/student/notices")
  revalidatePath("/student/dashboard")
  revalidatePath("/admin/dashboard")
}

export async function createNoticeAction(
  input: NoticeAudienceInput
): Promise<ActionResult> {
  const session = await requireAdmin()

  const parsed = noticeAudienceSchema.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the notice fields.",
    }
  }

  const data = parsed.data
  const db = getDb()

  const [year] = await db
    .select({ id: academicYears.id })
    .from(academicYears)
    .where(eq(academicYears.id, data.academicYearId))
    .limit(1)
  if (!year) {
    return { ok: false, error: "The selected academic year does not exist." }
  }

  if (data.targetType !== "school") {
    if (!data.academicYearClassId) {
      return { ok: false, error: "Please select a class." }
    }
    const [offering] = await db
      .select({
        id: academicYearClasses.id,
        academicYearId: academicYearClasses.academicYearId,
      })
      .from(academicYearClasses)
      .where(eq(academicYearClasses.id, data.academicYearClassId))
      .limit(1)
    if (!offering || offering.academicYearId !== data.academicYearId) {
      return {
        ok: false,
        error: "The selected class does not belong to this academic year.",
      }
    }

    if (data.targetType === "section") {
      if (!data.sectionId) {
        return { ok: false, error: "Please select a section." }
      }
      const [section] = await db
        .select({ id: sections.id })
        .from(sections)
        .where(
          and(
            eq(sections.id, data.sectionId),
            eq(sections.academicYearClassId, offering.id)
          )
        )
        .limit(1)
      if (!section) {
        return {
          ok: false,
          error: "The selected section does not belong to this class and year.",
        }
      }
    }

    if (data.targetType === "stream") {
      if (!data.streamId) {
        return { ok: false, error: "Please select a stream." }
      }
      const [stream] = await db
        .select({ id: streams.id })
        .from(streams)
        .where(
          and(
            eq(streams.id, data.streamId),
            eq(streams.academicYearClassId, offering.id)
          )
        )
        .limit(1)
      if (!stream) {
        return {
          ok: false,
          error: "The selected stream does not belong to this class and year.",
        }
      }
    }

    if (data.targetType === "subject") {
      if (!data.subjectId) {
        return { ok: false, error: "Please select a subject." }
      }
      const [subject] = await db
        .select({ id: subjects.id })
        .from(subjects)
        .where(
          and(
            eq(subjects.id, data.subjectId),
            eq(subjects.academicYearClassId, offering.id)
          )
        )
        .limit(1)
      if (!subject) {
        return {
          ok: false,
          error: "The selected subject does not belong to this class and year.",
        }
      }
    }
  }

  const payload = {
    academicYearId: data.academicYearId,
    targetType: data.targetType,
    academicYearClassId:
      data.targetType === "school" ? null : (data.academicYearClassId ?? null),
    sectionId: data.targetType === "section" ? (data.sectionId ?? null) : null,
    streamId: data.targetType === "stream" ? (data.streamId ?? null) : null,
    subjectId: data.targetType === "subject" ? (data.subjectId ?? null) : null,
    title: data.title,
    body: data.body,
    createdBy: session.user.id,
    createdAt: new Date().toISOString(),
  }

  try {
    await db.insert(notices).values(payload)
  } catch (error) {
    if (isDatabaseConstraintError(error)) {
      return {
        ok: false,
        error:
          "The notice target does not match the selected class and academic year.",
      }
    }
    throw error
  }

  revalidateNoticeViews()
  return { ok: true }
}

export async function deleteNoticeAction(noticeId: number): Promise<ActionResult> {
  await requireAdmin()
  const db = getDb()
  await db.delete(notices).where(eq(notices.id, noticeId))
  revalidateNoticeViews()
  return { ok: true }
}
