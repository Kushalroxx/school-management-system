"use server"

import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { eq } from "drizzle-orm"
import { getDb } from "@/lib/db"
import { notices } from "@/lib/db/schema"
import { getAuth } from "@/lib/auth/config"

type ActionResult = { ok: true } | { ok: false; error: string }

async function requireAdmin() {
  const session = await getAuth().api.getSession({ headers: await headers() })
  if (!session || session.user.role !== "admin") {
    throw new Error("Forbidden")
  }
  return session
}

export async function createNoticeAction(input: {
  academicYearId: number
  targetType: "school" | "class" | "section" | "stream" | "subject"
  academicYearClassId?: number | null
  sectionId?: number | null
  streamId?: number | null
  subjectId?: number | null
  title: string
  body: string
}): Promise<ActionResult> {
  const session = await requireAdmin()

  const title = input.title.trim()
  const body = input.body.trim()
  if (!title || !body) {
    return { ok: false, error: "Title and message are required." }
  }

  const payload = {
    academicYearId: input.academicYearId,
    targetType: input.targetType,
    academicYearClassId:
      input.targetType === "school" ? null : (input.academicYearClassId ?? null),
    sectionId: input.targetType === "section" ? (input.sectionId ?? null) : null,
    streamId: input.targetType === "stream" ? (input.streamId ?? null) : null,
    subjectId: input.targetType === "subject" ? (input.subjectId ?? null) : null,
    title,
    body,
    createdBy: session.user.id,
    createdAt: new Date().toISOString(),
  }

  if (payload.targetType !== "school" && !payload.academicYearClassId) {
    return { ok: false, error: "Please select a class." }
  }
  if (payload.targetType === "section" && !payload.sectionId) {
    return { ok: false, error: "Please select a section." }
  }
  if (payload.targetType === "stream" && !payload.streamId) {
    return { ok: false, error: "Please select a stream." }
  }
  if (payload.targetType === "subject" && !payload.subjectId) {
    return { ok: false, error: "Please select a subject." }
  }

  const db = getDb()
  await db.insert(notices).values(payload)
  revalidatePath("/admin/notices")
  return { ok: true }
}

export async function deleteNoticeAction(noticeId: number): Promise<ActionResult> {
  await requireAdmin()
  const db = getDb()
  await db.delete(notices).where(eq(notices.id, noticeId))
  revalidatePath("/admin/notices")
  return { ok: true }
}