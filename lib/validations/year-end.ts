import { z } from "zod"

const positiveId = z.coerce.number().int().positive()
const optionalId = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  positiveId.optional()
)

export const yearEndDecisionSchema = z.object({
  sourceYearId: positiveId,
  targetYearId: optionalId,
  applicationIds: z.array(positiveId).min(1, "Select at least one student."),
  decision: z.enum(["promote", "repeat", "graduate"]),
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
  subjectIds: z.array(positiveId),
})

export type YearEndActionState = {
  message: string
  success: boolean
}

export const emptyYearEndActionState: YearEndActionState = {
  message: "",
  success: false,
}
