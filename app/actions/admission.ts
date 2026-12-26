"use server"

import { APIError } from "better-auth/api"
import { and, eq, inArray, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { assertAdmin, requireRole } from "@/lib/auth/session"
import { getAuth } from "@/lib/auth/config"
import { getDb } from "@/lib/db"
import {
  admissionApplications,
  admissionApplicationSubjects,
  enrollmentSubjects,
  enrollments,
  sections,
  students,
} from "@/lib/db/schema"
import {
  deleteAdmissionPhoto,
  saveAdmissionPhoto,
} from "@/lib/services/admission-photos"
import {
  getActiveAdmissionOptions,
  getAdmissionCatalog,
  getAdminAdmissionReview,
  getApplicationForApplicant,
  validateAdmissionSelection,
} from "@/lib/services/admission"
import { isDatabaseConstraintError } from "@/lib/services/academic"
import {
  admissionApplicationSchema,
  admissionDecisionSchema,
  admissionPlacementSchema,
  admissionReviewSchema,
  applicantRegistrationSchema,
  type AdmissionActionState,
} from "@/lib/validations/admission"

const maximumPhotoBytes = 2 * 1024 * 1024

class AdmissionStateError extends Error {}

type PhotoFormat = {
  extension: "jpg" | "png" | "webp"
}

function getPhotoFormat(file: File): PhotoFormat | null {
  if (file.type === "image/jpeg") {
    return { extension: "jpg" }
  }
  if (file.type === "image/png") {
    return { extension: "png" }
  }
  if (file.type === "image/webp") {
    return { extension: "webp" }
  }
  return null
}

async function validatePhoto(file: File) {
  const format = getPhotoFormat(file)
  if (!format || file.size === 0 || file.size > maximumPhotoBytes) {
    return null
  }

  const data = await file.arrayBuffer()
  const bytes = new Uint8Array(data)
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  const isPng =
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  const isWebp =
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50

  if (
    (format.extension === "jpg" && !isJpeg) ||
    (format.extension === "png" && !isPng) ||
    (format.extension === "webp" && !isWebp)
  ) {
    return null
  }

  return { data, format }
}

function errorState(message: string): AdmissionActionState {
  return { message, success: false }
}

export async function registerApplicantAction(
  _previousState: AdmissionActionState,
  formData: FormData
): Promise<AdmissionActionState> {
  const parsed = applicantRegistrationSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  })
  if (!parsed.success) {
    return errorState(
      parsed.error.issues[0]?.message ?? "Check the account details."
    )
  }

  try {
    await getAuth().api.signUpEmail({
      body: parsed.data,
      headers: await headers(),
    })
  } catch (error) {
    if (error instanceof APIError) {
      return errorState(
        "We could not create this account. Check the details or sign in if you already registered."
      )
    }
    throw error
  }

  redirect("/student/admissions/apply")
}

export async function saveAdmissionApplicationAction(
  _previousState: AdmissionActionState,
  formData: FormData
): Promise<AdmissionActionState> {
  const db = getDb()
  const user = await requireRole("student")
  const applicationIdValue = formData.get("applicationId")
  const applicationIdParsed =
    applicationIdValue === null || applicationIdValue === ""
      ? null
      : admissionDecisionSchema.shape.applicationId.safeParse(
          applicationIdValue
        )
  if (applicationIdParsed && !applicationIdParsed.success) {
    return errorState("This application could not be found.")
  }

  const parsed = admissionApplicationSchema.safeParse({
    academicYearClassId: formData.get("academicYearClassId"),
    streamId: formData.get("streamId"),
    subjectIds: formData.getAll("subjectIds"),
    dateOfBirth: formData.get("dateOfBirth"),
    gender: formData.get("gender"),
    guardianName: formData.get("guardianName"),
    guardianPhone: formData.get("guardianPhone"),
    address: formData.get("address"),
    previousSchool: formData.get("previousSchool") ?? "",
  })
  if (!parsed.success) {
    return errorState(
      parsed.error.issues[0]?.message ?? "Check the application fields."
    )
  }

  const applicationId =
    applicationIdParsed?.success === true ? applicationIdParsed.data : undefined
  const existing = applicationId
    ? await getApplicationForApplicant(applicationId, user.id)
    : null
  if (applicationId && !existing) {
    return errorState("This application does not belong to your account.")
  }
  if (
    existing &&
    (existing.status !== "changes_needed" ||
      existing.academicYearClassId !== parsed.data.academicYearClassId)
  ) {
    return errorState(
      "Only applications returned for changes can be edited, and the class offering cannot be changed."
    )
  }

  const activeOptions = await getActiveAdmissionOptions()
  if (
    !existing &&
    !activeOptions.some(
      (option) => option.id === parsed.data.academicYearClassId
    )
  ) {
    return errorState("Choose a class offered in the active academic year.")
  }

  const catalog = await getAdmissionCatalog(parsed.data.academicYearClassId)
  if (!catalog || (!existing && !catalog.isActive)) {
    return errorState("This class is not offered in the active academic year.")
  }

  const validation = validateAdmissionSelection(
    catalog,
    parsed.data.streamId,
    parsed.data.subjectIds
  )
  if (validation.hasInvalidOffering) {
    return errorState(validation.issues.join(" "))
  }

  const photoEntry = formData.get("photo")
  const photoFile =
    photoEntry instanceof File && photoEntry.size > 0 ? photoEntry : null
  const photo = photoFile ? await validatePhoto(photoFile) : null
  if (photoFile && !photo) {
    return errorState(
      "Upload a valid JPEG, PNG or WebP photo no larger than 2 MB."
    )
  }
  if (!existing && !photo) {
    return errorState("Upload a student photo to submit the application.")
  }

  const now = new Date().toISOString()
  const previousPhotoKey = existing?.photoKey
  const photoKey = photo
    ? `admissions/${crypto.randomUUID()}.${photo.format.extension}`
    : existing?.photoKey
  if (!photoKey) {
    return errorState("A student photo is required.")
  }

  if (photo) {
    await saveAdmissionPhoto(photoKey, photo.data)
  }

  const selectedSubjectIds = [...new Set(parsed.data.subjectIds)]

  try {
    await db.transaction(
      async (tx) => {
        if (existing) {
          const updated = await tx
            .update(admissionApplications)
            .set({
              streamId: parsed.data.streamId ?? null,
              dateOfBirth: parsed.data.dateOfBirth,
              gender: parsed.data.gender,
              guardianName: parsed.data.guardianName,
              guardianPhone: parsed.data.guardianPhone,
              address: parsed.data.address,
              previousSchool: parsed.data.previousSchool,
              photoKey,
              status: "submitted",
              adminMessage: "",
              reviewedBy: null,
              updatedAt: now,
            })
            .where(
              and(
                eq(admissionApplications.id, existing.id),
                eq(admissionApplications.userId, user.id),
                eq(admissionApplications.status, "changes_needed")
              )
            )
            .run()
          if (updated.meta.changes !== 1) {
            throw new AdmissionStateError(
              "This application is no longer available for changes."
            )
          }

          await tx.delete(admissionApplicationSubjects)
            .where(
              eq(admissionApplicationSubjects.applicationId, existing.id)
            )
            .run()
          if (selectedSubjectIds.length > 0) {
            await tx.insert(admissionApplicationSubjects)
              .values(
                selectedSubjectIds.map((subjectId) => ({
                  applicationId: existing.id,
                  academicYearClassId: parsed.data.academicYearClassId,
                  subjectId,
                }))
              )
              .run()
          }
          return
        }

        const inserted = await tx
          .insert(admissionApplications)
          .values({
            userId: user.id,
            academicYearClassId: parsed.data.academicYearClassId,
            streamId: parsed.data.streamId ?? null,
            dateOfBirth: parsed.data.dateOfBirth,
            gender: parsed.data.gender,
            guardianName: parsed.data.guardianName,
            guardianPhone: parsed.data.guardianPhone,
            address: parsed.data.address,
            previousSchool: parsed.data.previousSchool,
            photoKey,
            status: "submitted",
            createdAt: now,
            updatedAt: now,
          })
          .returning({ id: admissionApplications.id })
          .get()
        if (!inserted) {
          throw new Error("The application could not be saved.")
        }
        if (selectedSubjectIds.length > 0) {
          await tx.insert(admissionApplicationSubjects)
            .values(
              selectedSubjectIds.map((subjectId) => ({
                applicationId: inserted.id,
                academicYearClassId: parsed.data.academicYearClassId,
                subjectId,
              }))
            )
            .run()
        }
      },
      { behavior: "immediate" }
    )
  } catch (error) {
    if (photo) {
      try {
        await deleteAdmissionPhoto(photoKey)
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          "Application save failed and the uploaded photo could not be removed."
        )
      }
    }
    if (error instanceof AdmissionStateError) {
      return errorState(error.message)
    }
    if (isDatabaseConstraintError(error)) {
      return errorState(
        "An application for this class and academic year already exists, or the selected subjects changed. Refresh and try again."
      )
    }
    throw error
  }

  if (photo && previousPhotoKey) {
    try {
      await deleteAdmissionPhoto(previousPhotoKey)
    } catch (error) {
      console.error("Unable to remove the replaced admission photo.", error)
    }
  }

  revalidatePath("/student/admissions")
  revalidatePath("/admin/admissions")
  return {
    message:
      validation.issues.length > 0
        ? `Application submitted. Review flags: ${validation.issues.join(" ")}`
        : "Application submitted for school review.",
    success: true,
  }
}

export async function requestAdmissionChangesAction(
  _previousState: AdmissionActionState,
  formData: FormData
): Promise<AdmissionActionState> {
  const db = getDb()
  const admin = await assertAdmin()
  const parsed = admissionReviewSchema.safeParse({
    applicationId: formData.get("applicationId"),
    message: formData.get("message"),
  })
  if (!parsed.success) {
    return errorState(
      parsed.error.issues[0]?.message ?? "Provide the requested changes."
    )
  }

  const result = await db
    .update(admissionApplications)
    .set({
      status: "changes_needed",
      adminMessage: parsed.data.message,
      reviewedBy: admin.id,
      updatedAt: new Date().toISOString(),
    })
    .where(
      and(
        eq(admissionApplications.id, parsed.data.applicationId),
        eq(admissionApplications.status, "submitted")
      )
    )
    .returning({ id: admissionApplications.id })
  if (result.length === 0) {
    return errorState(
      "Only submitted applications can be returned for changes."
    )
  }

  revalidatePath("/admin/admissions")
  revalidatePath(`/admin/admissions/${parsed.data.applicationId}`)
  revalidatePath("/student/admissions")
  return { message: "Changes requested from the applicant.", success: true }
}

export async function rejectAdmissionAction(
  _previousState: AdmissionActionState,
  formData: FormData
): Promise<AdmissionActionState> {
  const db = getDb()
  const admin = await assertAdmin()
  const parsed = admissionReviewSchema.safeParse({
    applicationId: formData.get("applicationId"),
    message: formData.get("message"),
  })
  if (!parsed.success) {
    return errorState(
      parsed.error.issues[0]?.message ?? "Provide a rejection reason."
    )
  }

  const result = await db
    .update(admissionApplications)
    .set({
      status: "rejected",
      adminMessage: parsed.data.message,
      reviewedBy: admin.id,
      updatedAt: new Date().toISOString(),
    })
    .where(
      and(
        eq(admissionApplications.id, parsed.data.applicationId),
        inArray(admissionApplications.status, ["submitted", "changes_needed"])
      )
    )
    .returning({ id: admissionApplications.id })
  if (result.length === 0) {
    return errorState(
      "Only submitted applications or applications awaiting changes can be rejected."
    )
  }

  revalidatePath("/admin/admissions")
  revalidatePath(`/admin/admissions/${parsed.data.applicationId}`)
  revalidatePath("/student/admissions")
  return { message: "Application rejected.", success: true }
}

export async function approveAdmissionAction(
  _previousState: AdmissionActionState,
  formData: FormData
): Promise<AdmissionActionState> {
  const db = getDb()
  const admin = await assertAdmin()
  const parsed = admissionDecisionSchema.safeParse({
    applicationId: formData.get("applicationId"),
  })
  if (!parsed.success) {
    return errorState("This application could not be found.")
  }

  const review = await getAdminAdmissionReview(parsed.data.applicationId)
  if (!review || review.status !== "submitted") {
    return errorState("Only submitted applications can be approved.")
  }
  if (review.validationIssues.length > 0) {
    return errorState(
      `Resolve the flagged choices before approval: ${review.validationIssues.join(" ")}`
    )
  }

  const result = await db
    .update(admissionApplications)
    .set({
      status: "approved",
      adminMessage: "",
      reviewedBy: admin.id,
      updatedAt: new Date().toISOString(),
    })
    .where(
      and(
        eq(admissionApplications.id, parsed.data.applicationId),
        eq(admissionApplications.status, "submitted")
      )
    )
    .returning({ id: admissionApplications.id })
  if (result.length === 0) {
    return errorState("This application has already been reviewed.")
  }

  revalidatePath("/admin/admissions")
  revalidatePath(`/admin/admissions/${parsed.data.applicationId}`)
  revalidatePath("/student/admissions")
  return {
    message:
      "Application approved. Assign a section now, or leave it approved until a seat is available.",
    success: true,
  }
}

export async function placeApprovedApplicantAction(
  _previousState: AdmissionActionState,
  formData: FormData
): Promise<AdmissionActionState> {
  const db = getDb()
  await assertAdmin()
  const parsed = admissionPlacementSchema.safeParse({
    applicationId: formData.get("applicationId"),
    sectionId: formData.get("sectionId"),
  })
  if (!parsed.success) {
    return errorState(
      parsed.error.issues[0]?.message ?? "Choose a section with a free seat."
    )
  }

  const review = await getAdminAdmissionReview(parsed.data.applicationId)
  if (!review || review.status !== "approved" || review.rollNumber) {
    return errorState(
      "Only approved applicants awaiting placement can be placed."
    )
  }
  if (review.validationIssues.length > 0) {
    return errorState(
      `Resolve the flagged choices before placement: ${review.validationIssues.join(" ")}`
    )
  }

  let placement: { studentNumber: string; rollNumber: string }
  try {
    placement = await db.transaction(
      async (tx) => {
        const application = await tx
          .select({
            status: admissionApplications.status,
            userId: admissionApplications.userId,
            academicYearClassId: admissionApplications.academicYearClassId,
            streamId: admissionApplications.streamId,
          })
          .from(admissionApplications)
          .where(eq(admissionApplications.id, review.id))
          .get()
        if (!application || application.status !== "approved") {
          throw new AdmissionStateError(
            "Only approved applicants awaiting placement can be placed."
          )
        }

        const existingEnrollment = await tx
          .select({ applicationId: enrollments.applicationId })
          .from(enrollments)
          .where(eq(enrollments.applicationId, review.id))
          .get()
        if (existingEnrollment) {
          throw new AdmissionStateError("This applicant has already been placed.")
        }

        const section = await tx
          .select({
            id: sections.id,
            seatLimit: sections.seatLimit,
            occupiedSeats: sql<number>`(
              SELECT COUNT(*)
              FROM ${enrollments}
              WHERE ${enrollments.sectionId} = ${sections.id}
            )`,
          })
          .from(sections)
          .where(
            and(
              eq(sections.id, parsed.data.sectionId),
              eq(sections.academicYearClassId, application.academicYearClassId)
            )
          )
          .get()
        if (!section) {
          throw new AdmissionStateError(
            "Choose a section in the applicant's class and year."
          )
        }
        if (section.occupiedSeats >= section.seatLimit) {
          throw new AdmissionStateError(
            "That section is full. The applicant remains approved and unplaced."
          )
        }

        const existingStudent = await tx
          .select({ studentNumber: students.studentNumber })
          .from(students)
          .where(eq(students.userId, application.userId))
          .get()
        const yearCode = review.yearLabel.replace(/\D/g, "").slice(0, 6)
        const studentNumber =
          existingStudent?.studentNumber ??
          `STU-${yearCode}-${String(review.id).padStart(6, "0")}`

        const currentRoll = await tx
          .select({
            value: sql<number>`COALESCE(MAX(CAST(${enrollments.rollNumber} AS INTEGER)), 0)`,
          })
          .from(enrollments)
          .where(eq(enrollments.sectionId, section.id))
          .get()
        const rollNumber = String((currentRoll?.value ?? 0) + 1).padStart(
          3,
          "0"
        )
        const now = new Date().toISOString()

        if (!existingStudent) {
          await tx.insert(students)
            .values({
              userId: application.userId,
              studentNumber,
              createdAt: now,
            })
            .run()
        }
        await tx.insert(enrollments)
          .values({
            applicationId: review.id,
            userId: application.userId,
            academicYearClassId: application.academicYearClassId,
            sectionId: section.id,
            streamId: application.streamId,
            rollNumber,
            createdAt: now,
          })
          .run()
        if (review.subjects.length > 0) {
          await tx.insert(enrollmentSubjects)
            .values(
              review.subjects.map((subject) => ({
                applicationId: review.id,
                academicYearClassId: application.academicYearClassId,
                subjectId: subject.id,
              }))
            )
            .run()
        }

        return { studentNumber, rollNumber }
      },
      { behavior: "immediate" }
    )
  } catch (error) {
    if (error instanceof AdmissionStateError) {
      return errorState(error.message)
    }
    if (isDatabaseConstraintError(error)) {
      const current = await getAdminAdmissionReview(parsed.data.applicationId)
      if (current?.rollNumber) {
        return errorState("This applicant has already been placed.")
      }
      const currentSection = current?.sections.find(
        (candidate) => candidate.id === parsed.data.sectionId
      )
      if (
        currentSection &&
        currentSection.occupiedSeats >= currentSection.seatLimit
      ) {
        return errorState(
          "The section filled before placement completed. The applicant remains approved and unplaced."
        )
      }
      return errorState(
        "The database rejected placement because a student ID, roll number or linked record conflicted. No partial enrollment was committed; refresh and retry."
      )
    }
    throw error
  }

  revalidatePath("/admin/admissions")
  revalidatePath(`/admin/admissions/${parsed.data.applicationId}`)
  revalidatePath("/student/admissions")
  return {
    message: `Student placed. Student ID ${placement.studentNumber}; roll number ${placement.rollNumber}.`,
    success: true,
  }
}
