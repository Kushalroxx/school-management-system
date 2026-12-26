import { and, eq } from "drizzle-orm"

import { getCurrentSession } from "@/lib/auth/session"
import { getDb } from "@/lib/db"
import { admissionApplications } from "@/lib/db/schema"
import { readAdmissionPhoto } from "@/lib/services/admission-photos"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ applicationId: string }> }
) {
  const session = await getCurrentSession()
  const userId = session?.user?.id
  const role = session?.user?.role
  if (
    !userId ||
    session?.user?.banned ||
    (role !== "admin" && role !== "student")
  ) {
    return new Response("Not found", { status: 404 })
  }

  const { applicationId: rawId } = await params
  const applicationId = Number(rawId)
  if (!Number.isSafeInteger(applicationId) || applicationId < 1) {
    return new Response("Not found", { status: 404 })
  }

  const db = getDb()
  const where =
    role === "admin"
      ? eq(admissionApplications.id, applicationId)
      : and(
          eq(admissionApplications.id, applicationId),
          eq(admissionApplications.userId, userId)
        )
  const [application] = await db
    .select({ photoKey: admissionApplications.photoKey })
    .from(admissionApplications)
    .where(where)
    .limit(1)

  if (!application) {
    return new Response("Not found", { status: 404 })
  }

  const photo = await readAdmissionPhoto(application.photoKey)
  if (!photo) {
    return new Response("Not found", { status: 404 })
  }

  return new Response(new Uint8Array(photo.data), {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": photo.contentType,
      "X-Content-Type-Options": "nosniff",
    },
  })
}
