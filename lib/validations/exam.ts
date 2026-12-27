import { z } from "zod"

const positiveId = z.coerce.number().int().positive()
const examTime = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a time in 24-hour HH:MM format.")

export const examSchema = z.object({
  academicYearClassId: positiveId,
  semester: z.coerce.number().int().min(1).max(12),
})

export const paperSchema = z
  .object({
    examId: positiveId,
    subjectId: positiveId,
    examDate: z.iso.date(),
    startTime: examTime,
    endTime: examTime,
    maxMarks: z.coerce.number().int().min(1).max(1000),
  })
  .refine((paper) => paper.endTime > paper.startTime, {
    message: "The end time must be after the start time.",
    path: ["endTime"],
  })

export type ExamActionState = {
  message: string
  success: boolean
  warning?: string
}

export const emptyExamActionState: ExamActionState = {
  message: "",
  success: false,
}
