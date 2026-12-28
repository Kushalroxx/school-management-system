import { z } from "zod"

const positiveId = z.coerce.number().int().positive()
const optionalId = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  positiveId.optional()
)

export const yearEndDecisionSchema = z.object({
  sourceYearId: positiveId,
  targetYearId: optionalId,
  applicationIds: z
    .array(positiveId)
    .min(1, "Select at least one student.")
    .max(500, "Select no more than 500 students at a time."),
  decision: z.enum(["promote", "repeat", "graduate"]),
  acknowledgeUnpaidBalance: z.boolean().optional(),
})

export const promotionIdSchema = z.object({
  promotionId: positiveId,
})

export const placePromotionSchema = z.object({
  promotionId: positiveId,
  sectionId: positiveId,
})

export const progressionChoiceSchema = z.object({
  promotionId: positiveId,
  streamId: optionalId,
  subjectIds: z
    .array(positiveId)
    .max(500, "Submit no more than 500 subject choices at a time."),
})

export type YearEndActionState = {
  message: string
  success: boolean
}

export const emptyYearEndActionState: YearEndActionState = {
  message: "",
  success: false,
}
