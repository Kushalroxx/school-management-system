import "server-only"

import { randomUUID } from "node:crypto"
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises"
import path from "node:path"

const photoDirectory = path.resolve(
  process.env.ADMISSION_PHOTO_DIR ?? ".data/admission-photos"
)

const contentTypes = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
} as const

function getPhotoPath(photoKey: string) {
  if (!/^admissions\/[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(photoKey)) {
    throw new Error("Invalid admission photo key.")
  }

  return path.join(photoDirectory, photoKey)
}

export async function saveAdmissionPhoto(
  photoKey: string,
  data: ArrayBuffer
) {
  const destination = getPhotoPath(photoKey)
  const directory = path.dirname(destination)
  const temporaryFile = path.join(directory, `${randomUUID()}.tmp`)

  await mkdir(directory, { recursive: true })
  try {
    await writeFile(temporaryFile, new Uint8Array(data), { flag: "wx" })
    await rename(temporaryFile, destination)
  } catch (error) {
    try {
      await unlink(temporaryFile)
    } catch (cleanupError) {
      if (
        !(cleanupError instanceof Error) ||
        !("code" in cleanupError) ||
        cleanupError.code !== "ENOENT"
      ) {
        throw new AggregateError(
          [error, cleanupError],
          "Admission photo save failed and its temporary file could not be removed."
        )
      }
    }
    throw error
  }
}

export async function readAdmissionPhoto(photoKey: string) {
  const match = /^admissions\/[0-9a-f-]{36}\.(jpg|png|webp)$/i.exec(photoKey)
  if (!match) {
    throw new Error("Invalid admission photo key.")
  }
  const extension = match[1]
  if (extension !== "jpg" && extension !== "png" && extension !== "webp") {
    throw new Error("Invalid admission photo key.")
  }

  try {
    const data = await readFile(getPhotoPath(photoKey))
    return {
      data,
      contentType: contentTypes[extension],
    }
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return null
    }
    throw error
  }
}

export async function deleteAdmissionPhoto(photoKey: string) {
  try {
    await unlink(getPhotoPath(photoKey))
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return
    }
    throw error
  }
}
