import { z } from "zod"

const positiveId = z.coerce.number().int().positive()
const optionalId = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  positiveId.optional()
)

export const applicantRegistrationSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((email) => email.toLowerCase()),
  password: z.string().min(12).max(128),
})

export const admissionApplicationSchema = z.object({
  academicYearClassId: positiveId,
  streamId: optionalId,
  subjectIds: z.array(positiveId).max(20),
  dateOfBirth: z.iso
    .date()
    .refine((date) => date <= new Date().toISOString().slice(0, 10), {
      message: "Date of birth cannot be in the future.",
    }),
  gender: z.enum(["female", "male", "non_binary", "prefer_not_to_say"]),
  guardianName: z.string().trim().min(2).max(100),
  guardianPhone: z
    .string()
    .trim()
    .regex(
      /^\+?[0-9\s()-]{7,20}$/,
      "Enter a valid phone number with 7 to 20 digits or phone characters."
    ),
  address: z.string().trim().min(8).max(1000),
  previousSchool: z.string().trim().max(160),
})

export const admissionReviewSchema = z.object({
  applicationId: positiveId,
  message: z.string().trim().min(3).max(1000),
})

export const admissionDecisionSchema = z.object({
  applicationId: positiveId,
})

export const admissionPlacementSchema = z.object({
  applicationId: positiveId,
  sectionId: positiveId,
})

export type AdmissionActionState = {
  message: string
  success: boolean
}

export const emptyAdmissionActionState: AdmissionActionState = {
  message: "",
  success: false,
}
