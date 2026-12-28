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
  students,
} from "@/lib/db/schema"
import {
  deleteAdmissionPhoto,
  findAdmissionPhotoUpload,
  isAllowedAdmissionPhoto,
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

class AdmissionStateError extends Error {}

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

  const requestHeaders = await headers()
  const auth = getAuth()
  try {
    await auth.api.signUpEmail({
      body: parsed.data,
      headers: requestHeaders,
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
  const user = await requireRole("student")
  const db = getDb()
  const [student] = await db
    .select({ status: students.status })
    .from(students)
    .where(eq(students.userId, user.id))
    .limit(1)
  if (student && student.status !== "active") {
    return errorState(
      "This student account is inactive. Ask an administrator to restore the student before applying."
    )
  }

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

  const uploadedPhotoKeyValue = formData.get("photoKey")
  const uploadedPhotoKey =
    typeof uploadedPhotoKeyValue === "string" &&
    uploadedPhotoKeyValue.length > 0
      ? uploadedPhotoKeyValue
      : null

  let uploadedPhotoKeyToAttach: string | null = null
  if (uploadedPhotoKey) {
    const upload = await findAdmissionPhotoUpload(uploadedPhotoKey, user.id)
    if (!upload || !isAllowedAdmissionPhoto(upload)) {
      return errorState(
        "Upload a valid JPEG, PNG or WebP photo no larger than 2 MB."
      )
    }
    uploadedPhotoKeyToAttach = upload.fileKey
  }

  if (!uploadedPhotoKeyToAttach && !existing) {
    return errorState("Upload a student photo to submit the application.")
  }

  const now = new Date().toISOString()
  const previousPhotoKey = existing?.photoKey
  const photoKey = uploadedPhotoKeyToAttach ?? existing?.photoKey
  if (!photoKey) {
    return errorState("A student photo is required.")
  }

  const selectedSubjectIds = [...new Set(parsed.data.subjectIds)]

  try {
    if (existing) {
      const nextRevision = existing.revision + 1
      const activeApplicationGuard = sql`exists (
        select 1 from ${admissionApplications}
        where ${admissionApplications.id} = ${existing.id}
          and ${admissionApplications.userId} = ${user.id}
          and ${admissionApplications.status} = 'submitted'
          and ${admissionApplications.revision} = ${nextRevision}
      )`
      const updateApplication = db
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
          revision: nextRevision,
        })
        .where(
          and(
            eq(admissionApplications.id, existing.id),
            eq(admissionApplications.userId, user.id),
            eq(admissionApplications.status, "changes_needed"),
            eq(admissionApplications.revision, existing.revision)
          )
        )
        .returning({ id: admissionApplications.id })

      const deleteOldSubjects = db
        .delete(admissionApplicationSubjects)
        .where(
          and(
            eq(admissionApplicationSubjects.applicationId, existing.id),
            activeApplicationGuard
          )
        )

      const updatedResults =
        selectedSubjectIds.length > 0
          ? await db.batch([
              updateApplication,
              deleteOldSubjects,
              db.insert(admissionApplicationSubjects).select(
                sql.join(
                  selectedSubjectIds.map(
                    (subjectId) =>
                      sql`select ${existing.id}, ${parsed.data.academicYearClassId}, ${subjectId} where ${activeApplicationGuard}`
                  ),
                  sql` union all `
                )
              ),
            ])
          : await db.batch([updateApplication, deleteOldSubjects])

      if (updatedResults[0].length === 0) {
        throw new AdmissionStateError(
          "This application is no longer available for changes."
        )
      }
    } else {
      const insertApplication = db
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

      const insertedResults =
        selectedSubjectIds.length > 0
          ? await db.batch([
              insertApplication,
              db.insert(admissionApplicationSubjects).select(
                sql.join(
                  selectedSubjectIds.map(
                    (subjectId) =>
                      sql`select ${admissionApplications.id}, ${admissionApplications.academicYearClassId}, ${subjectId} from ${admissionApplications} where ${admissionApplications.userId} = ${user.id} and ${admissionApplications.academicYearClassId} = ${parsed.data.academicYearClassId} and ${admissionApplications.status} = 'submitted'`
                  ),
                  sql` union all `
                )
              ),
            ])
          : await db.batch([insertApplication])

      if (!insertedResults[0][0]) {
        throw new Error("The application could not be saved.")
      }
    }
  } catch (error) {
    if (uploadedPhotoKeyToAttach) {
      try {
        await deleteAdmissionPhoto(uploadedPhotoKeyToAttach)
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

  if (uploadedPhotoKeyToAttach && previousPhotoKey) {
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
  const admin = await assertAdmin()
  const db = getDb()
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
  const admin = await assertAdmin()
  const db = getDb()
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
  const admin = await assertAdmin()
  const db = getDb()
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
  await assertAdmin()
  const db = getDb()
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

  const [existingStudent] = await db
    .select({ status: students.status })
    .from(students)
    .where(eq(students.userId, review.userId))
    .limit(1)
  if (existingStudent && existingStudent.status !== "active") {
    return errorState(
      "This student is inactive. Restore the student before placing this application."
    )
  }

  let placement: { studentNumber: string; rollNumber: string }
  const yearCode = review.yearLabel.replace(/\D/g, "").slice(0, 6)
  const studentNumber =
    review.studentNumber ??
    `STU-${yearCode}-${String(review.id).padStart(6, "0")}`
  const placedAt = new Date().toISOString()

  try {
    const insertStudentIfNeeded = db.insert(students).select(sql`
      select a.user_id, ${studentNumber}, 'active', null, null, ${placedAt}
      from admission_applications a
      join sections s on s.id = ${parsed.data.sectionId}
        and s.academic_year_class_id = a.academic_year_class_id
      where a.id = ${review.id}
        and a.status = 'approved'
        and (
          select count(*)
          from enrollments e
          join students st on st.user_id = e.user_id
          where e.section_id = s.id
            and st.status = 'active'
        ) < s.seat_limit
        and not exists (select 1 from enrollments e where e.application_id = a.id)
        and not exists (select 1 from students st where st.user_id = a.user_id)
    `)

    const insertEnrollment = db
      .insert(enrollments)
      .select(
        sql`
        select a.id, a.user_id, a.academic_year_class_id, s.id, a.stream_id,
          printf('%03d', coalesce((
            select max(cast(e.roll_number as integer))
            from enrollments e
            where e.section_id = s.id
          ), 0) + 1),
          ${placedAt}
        from admission_applications a
        join sections s on s.id = ${parsed.data.sectionId}
          and s.academic_year_class_id = a.academic_year_class_id
        where a.id = ${review.id}
          and a.status = 'approved'
          and exists (
            select 1 from students st
            where st.user_id = a.user_id and st.status = 'active'
          )
          and (
            select count(*)
            from enrollments e
            join students st on st.user_id = e.user_id
            where e.section_id = s.id
              and st.status = 'active'
          ) < s.seat_limit
          and not exists (select 1 from enrollments e where e.application_id = a.id)
      `
      )
      .returning({ rollNumber: enrollments.rollNumber })

    const insertEnrollmentSubjects = db.insert(enrollmentSubjects).select(sql`
        select a.id, a.academic_year_class_id, app_subjects.subject_id
        from admission_applications a
        join admission_application_subjects app_subjects
          on app_subjects.application_id = a.id
        where a.id = ${review.id}
          and exists (
            select 1 from enrollments e where e.application_id = a.id
          )
      `)

    const [, insertedEnrollments] = await db.batch([
      insertStudentIfNeeded,
      insertEnrollment,
      insertEnrollmentSubjects,
    ])

    const placed = insertedEnrollments[0]
    if (!placed) {
      const current = await getAdminAdmissionReview(parsed.data.applicationId)
      if (current?.rollNumber) {
        return errorState("This applicant has already been placed.")
      }
      if (!current || current.status !== "approved") {
        return errorState(
          "Only approved applicants awaiting placement can be placed."
        )
      }
      const [latestStudent] = await db
        .select({ status: students.status })
        .from(students)
        .where(eq(students.userId, current.userId))
        .limit(1)
      if (latestStudent && latestStudent.status !== "active") {
        return errorState(
          "This student is inactive. Restore the student before placing this application."
        )
      }
      const currentSection = current.sections.find(
        (candidate) => candidate.id === parsed.data.sectionId
      )
      if (!currentSection) {
        return errorState("Choose a section in the applicant's class and year.")
      }
      if (currentSection.occupiedSeats >= currentSection.seatLimit) {
        return errorState(
          "That section is full. The applicant remains approved and unplaced."
        )
      }
      return errorState(
        "Placement could not be completed because the application or section changed. Refresh and try again."
      )
    }

    placement = {
      studentNumber,
      rollNumber: placed.rollNumber,
    }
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
  revalidatePath("/admin/dashboard")
  revalidatePath("/admin/student-lifecycle")
  revalidatePath("/student/admissions")
  return {
    message: `Student placed. Student ID ${placement.studentNumber}; roll number ${placement.rollNumber}.`,
    success: true,
  }
}