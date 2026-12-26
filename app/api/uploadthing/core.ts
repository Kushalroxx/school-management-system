import { createUploadthing, type FileRouter } from "uploadthing/next"
import { UploadThingError } from "uploadthing/server"

import { getSessionFromHeaders } from "@/lib/auth/session"
import { recordAdmissionPhotoUpload } from "@/lib/services/admission-photos"

const f = createUploadthing()

export const uploadRouter = {
  admissionPhoto: f({
    "image/jpeg": { maxFileSize: "2MB", maxFileCount: 1 },
    "image/png": { maxFileSize: "2MB", maxFileCount: 1 },
    "image/webp": { maxFileSize: "2MB", maxFileCount: 1 },
  })
    .middleware(async ({ req }) => {
      const session = await getSessionFromHeaders(req.headers)
      const user = session?.user
      if (!user?.id || user.banned || user.role !== "student") {
        throw new UploadThingError({
          code: "FORBIDDEN",
          message: "Sign in as a student to upload an admission photo.",
        })
      }

      return { userId: user.id }
    })
    .onUploadComplete(async ({ metadata, file }) => {
      await recordAdmissionPhotoUpload({
        fileKey: file.key,
        userId: metadata.userId,
        url: file.ufsUrl,
        name: file.name,
        size: file.size,
        contentType: file.type,
      })

      return { fileKey: file.key }
    }),
} satisfies FileRouter

export type UploadRouter = typeof uploadRouter
