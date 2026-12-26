import { and, eq } from "drizzle-orm"

import { getCurrentSession } from "@/lib/auth/session"
import { getDb } from "@/lib/db"
import { admissionApplications } from "@/lib/db/schema"
import { findAdmissionPhotoUpload } from "@/lib/services/admission-photos"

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

  const photo = await findAdmissionPhotoUpload(application.photoKey)
  if (!photo) {
    return new Response("Not found", { status: 404 })
  }

  let location: URL
  try {
    location = new URL(photo.url)
  } catch {
    return new Response("Not found", { status: 404 })
  }
  if (location.protocol !== "https:") {
    return new Response("Not found", { status: 404 })
  }

  return new Response(null, {
    status: 302,
    headers: {
      "Cache-Control": "private, no-store",
      Location: location.toString(),
      "X-Content-Type-Options": "nosniff",
    },
  })
}
