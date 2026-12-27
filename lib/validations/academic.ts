import { z } from "zod"

const positiveId = z.coerce.number().int().positive()
const optionalId = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  positiveId.optional()
)
const cleanName = z.string().trim().min(1).max(80)
const cleanCode = z
  .string()
  .trim()
  .min(1)
  .max(20)
  .transform((code) => code.toUpperCase())

export const academicYearSchema = z
  .object({
    label: z.string().trim().min(4).max(20),
    startDate: z.iso.date(),
    endDate: z.iso.date(),
    isActive: z.boolean(),
  })
  .refine((year) => year.endDate > year.startDate, {
    message: "End date must be after start date.",
    path: ["endDate"],
  })

export const classSchema = z.object({
  name: cleanName,
  sortOrder: z.coerce.number().int().min(1).max(999),
})

export const academicYearClassSchema = z.object({
  academicYearId: positiveId,
  classId: positiveId,
  streamsEnabled: z.boolean(),
})

export const sectionSchema = z.object({
  academicYearClassId: positiveId,
  name: cleanName,
  seatLimit: z.coerce.number().int().min(1).max(10000),
})

export const streamSchema = z.object({
  academicYearClassId: positiveId,
  name: cleanName,
})

export const subjectSchema = z.object({
  academicYearClassId: positiveId,
  streamId: optionalId,
  code: cleanCode,
  name: cleanName,
  category: z.enum(["language", "compulsory", "elective", "additional"]),
})

export const gradeBandSchema = z.object({
  grade: z
    .string()
    .trim()
    .min(1, "Every grade band needs a grade label.")
    .max(10, "Grade labels can be up to 10 characters."),
  minPercentage: z.coerce
    .number()
    .int("Minimum percentage must be a whole number.")
    .min(0, "Minimum percentage cannot be below 0.")
    .max(100, "Minimum percentage cannot be above 100."),
})

export const gradeScaleSchema = z
  .array(gradeBandSchema)
  .min(1, "Add at least one grade band.")
  .max(20, "Use at most 20 grade bands.")
  .superRefine((bands, ctx) => {
    const labels = new Set<string>()
    const thresholds = new Set<number>()

    for (const [index, band] of bands.entries()) {
      const labelKey = band.grade.toUpperCase()
      if (labels.has(labelKey)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "grade"],
          message: `Grade label "${band.grade}" is used more than once.`,
        })
      }
      labels.add(labelKey)

      if (thresholds.has(band.minPercentage)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "minPercentage"],
          message: `Minimum percentage ${band.minPercentage}% is used more than once.`,
        })
      }
      thresholds.add(band.minPercentage)
    }

    if (!thresholds.has(0)) {
      ctx.addIssue({
        code: "custom",
        path: [],
        message: "The lowest grade band must start at 0%.",
      })
    }
  })

export const boardRuleSchema = z.object({
  academicYearClassId: positiveId,
  boardName: cleanName,
  semesterCount: z.coerce.number().int().min(1).max(12),
  minimumLanguages: z.coerce.number().int().min(0).max(20),
  minimumCompulsory: z.coerce.number().int().min(0).max(20),
  minimumElectives: z.coerce.number().int().min(0).max(20),
  passPercentage: z.coerce.number().int().min(1).max(100),
  gradeScale: gradeScaleSchema,
  combinationNotes: z.string().trim().max(2000),
})

export const feeStructureSchema = z
  .object({
    academicYearClassId: positiveId,
    semester: z.coerce.number().int().min(1).max(12),
    streamId: optionalId,
    subjectId: optionalId,
    amount: z
      .string()
      .trim()
      .regex(
        /^\d{1,8}(?:\.\d{1,2})?$/,
        "Enter an amount with up to two decimals."
      )
      .transform((amount) => Math.round(Number(amount) * 100)),
  })
  .refine((fee) => !(fee.streamId && fee.subjectId), {
    message: "Choose either a stream fee or a subject fee, not both.",
    path: ["subjectId"],
  })

export const teacherSchema = z.object({
  name: cleanName,
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((email) => email.toLowerCase()),
  username: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(
      /^[a-zA-Z0-9_.-]+$/,
      "Use letters, numbers, dots, underscores or hyphens for usernames."
    )
    .transform((username) => username.toLowerCase()),
  employeeCode: cleanCode,
  password: z.string().min(12).max(128),
})

export const teacherAssignmentSchema = z.object({
  teacherId: positiveId,
  sectionId: positiveId,
  subjectId: positiveId,
})

export type AcademicActionState = {
  message: string
  success: boolean
}

export const emptyAcademicActionState: AcademicActionState = {
  message: "",
  success: false,
}
