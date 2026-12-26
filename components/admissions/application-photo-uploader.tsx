"use client"

import { useEffect, useRef, useState } from "react"

import { useUploadThing } from "@/lib/uploadthing/client"

const maximumPhotoBytes = 2 * 1024 * 1024
const allowedPhotoTypes = new Set(["image/jpeg", "image/png", "image/webp"])

type PhotoState = {
  uploading: boolean
  hasPhoto: boolean
}

export function ApplicationPhotoUploader({
  applicationId,
  hasExistingPhoto,
  onPhotoStateChange,
}: {
  applicationId?: number
  hasExistingPhoto: boolean
  onPhotoStateChange?: (state: PhotoState) => void
}) {
  const [committedKey, setCommittedKey] = useState<string | null>(null)
  const [committedPreviewUrl, setCommittedPreviewUrl] = useState<string | null>(
    applicationId ? `/api/admissions/${applicationId}/photo` : null
  )
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState<string | null>(
    null
  )
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const committedObjectUrlRef = useRef<string | null>(null)
  const pendingObjectUrlRef = useRef<string | null>(null)

  const { startUpload, isUploading } = useUploadThing("admissionPhoto", {
    onUploadProgress: (value) => setProgress(value),
    onUploadError: (uploadError) =>
      setError(
        uploadError.message || "The photo upload failed. Please try again."
      ),
  })

  const uploading = pendingPreviewUrl !== null || isUploading
  const hasPhoto = committedKey !== null || hasExistingPhoto
  const previewUrl = pendingPreviewUrl ?? committedPreviewUrl

  useEffect(() => {
    onPhotoStateChange?.({ uploading, hasPhoto })
  }, [hasPhoto, onPhotoStateChange, uploading])

  useEffect(() => {
    return () => {
      if (committedObjectUrlRef.current) {
        URL.revokeObjectURL(committedObjectUrlRef.current)
      }
      if (pendingObjectUrlRef.current) {
        URL.revokeObjectURL(pendingObjectUrlRef.current)
      }
    }
  }, [])

  function rollbackPendingUpload() {
    if (pendingObjectUrlRef.current) {
      URL.revokeObjectURL(pendingObjectUrlRef.current)
      pendingObjectUrlRef.current = null
    }
    setPendingPreviewUrl(null)
    setProgress(0)
  }

  async function uploadFile(file: File) {
    setError(null)

    if (!allowedPhotoTypes.has(file.type)) {
      setError("Choose a JPEG, PNG or WebP image.")
      return
    }
    if (file.size === 0 || file.size > maximumPhotoBytes) {
      setError("Choose an image no larger than 2 MB.")
      return
    }
    if (uploading) {
      return
    }

    setProgress(0)
    const objectUrl = URL.createObjectURL(file)
    if (pendingObjectUrlRef.current) {
      URL.revokeObjectURL(pendingObjectUrlRef.current)
    }
    pendingObjectUrlRef.current = objectUrl
    setPendingPreviewUrl(objectUrl)

    const result = await startUpload([file])
    const uploaded = result?.[0]
    const newKey = uploaded?.serverData.fileKey
    if (!uploaded || !newKey) {
      rollbackPendingUpload()
      return
    }

    if (committedObjectUrlRef.current) {
      URL.revokeObjectURL(committedObjectUrlRef.current)
    }
    committedObjectUrlRef.current = pendingObjectUrlRef.current
    pendingObjectUrlRef.current = null
    setCommittedPreviewUrl(objectUrl)
    setCommittedKey(newKey)
    setPendingPreviewUrl(null)
    setProgress(0)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-4">
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt="Student photo preview"
            className="size-28 shrink-0 rounded-xl border object-cover"
            src={previewUrl}
          />
        ) : (
          <div className="flex size-28 shrink-0 items-center justify-center rounded-xl border border-dashed text-center text-xs text-muted-foreground">
            No photo yet
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <label className="block space-y-1.5 text-sm font-medium">
            Student photo
            <input
              accept="image/jpeg,image/png,image/webp"
              className="block w-full text-sm font-normal file:mr-3 file:rounded-md file:border file:bg-background file:px-3 file:py-2"
              disabled={uploading}
              onChange={async (event) => {
                const file = event.target.files?.[0]
                event.target.value = ""
                if (file) {
                  await uploadFile(file)
                }
              }}
              type="file"
            />
          </label>
          <p className="text-sm text-muted-foreground">
            JPEG, PNG or WebP; maximum 2 MB. Only you and school administrators
            can view it.
          </p>
          {uploading ? (
            <p className="text-sm text-muted-foreground" role="status">
              Uploading photo{progress > 0 ? ` (${progress}%)` : "..."}
            </p>
          ) : null}
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </div>
      <input name="photoKey" type="hidden" value={committedKey ?? ""} />
    </div>
  )
}
