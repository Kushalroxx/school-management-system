import "server-only"

import { and, eq } from "drizzle-orm"
import { UTApi } from "uploadthing/server"

import { getDb } from "@/lib/db"
import { admissionPhotoUploads } from "@/lib/db/schema"
import { requireUploadThingToken } from "@/lib/uploadthing/runtime"

const allowedContentTypes = new Set(["image/jpeg", "image/png", "image/webp"])
const maximumPhotoBytes = 2 * 1024 * 1024

export type AdmissionPhotoUpload = {
  fileKey: string
  userId: string
  url: string
  name: string
  size: number
  contentType: string
}

export function isAllowedAdmissionPhoto(
  upload: Pick<AdmissionPhotoUpload, "contentType" | "size">
) {
  return (
    allowedContentTypes.has(upload.contentType) &&
    upload.size > 0 &&
    upload.size <= maximumPhotoBytes
  )
}

function createUtapi() {
  return new UTApi({ token: requireUploadThingToken() })
}

export async function recordAdmissionPhotoUpload(upload: AdmissionPhotoUpload) {
  const db = getDb()
  await db
    .insert(admissionPhotoUploads)
    .values({
      fileKey: upload.fileKey,
      userId: upload.userId,
      url: upload.url,
      name: upload.name,
      size: upload.size,
      contentType: upload.contentType,
      createdAt: new Date().toISOString(),
    })
    .onConflictDoNothing()
}

export async function findAdmissionPhotoUpload(
  fileKey: string,
  userId?: string
) {
  if (
    typeof fileKey !== "string" ||
    fileKey.length === 0 ||
    fileKey.length > 512
  ) {
    return null
  }

  const db = getDb()
  const where = userId
    ? and(
        eq(admissionPhotoUploads.fileKey, fileKey),
        eq(admissionPhotoUploads.userId, userId)
      )
    : eq(admissionPhotoUploads.fileKey, fileKey)

  const [upload] = await db
    .select({
      fileKey: admissionPhotoUploads.fileKey,
      userId: admissionPhotoUploads.userId,
      url: admissionPhotoUploads.url,
      name: admissionPhotoUploads.name,
      size: admissionPhotoUploads.size,
      contentType: admissionPhotoUploads.contentType,
    })
    .from(admissionPhotoUploads)
    .where(where)
    .limit(1)

  return upload ?? null
}

export async function deleteAdmissionPhoto(fileKey: string) {
  if (
    typeof fileKey !== "string" ||
    fileKey.length === 0 ||
    fileKey.length > 512
  ) {
    return
  }

  const db = getDb()
  const [upload] = await db
    .select({ fileKey: admissionPhotoUploads.fileKey })
    .from(admissionPhotoUploads)
    .where(eq(admissionPhotoUploads.fileKey, fileKey))
    .limit(1)

  if (!upload) {
    return
  }

  await createUtapi().deleteFiles(fileKey)
  await db
    .delete(admissionPhotoUploads)
    .where(eq(admissionPhotoUploads.fileKey, fileKey))
}
