import { z } from "zod"

import { inrAmountToPaiseSchema } from "@/lib/validations/money"

const positiveId = z.coerce.number().int().positive()
const positiveInrAmountToPaiseSchema = inrAmountToPaiseSchema.refine(
  (amountPaise) => amountPaise > 0,
  "Amount must be greater than zero."
)

export const createDuesSchema = z.object({
  applicationId: z.preprocess(
    (value) => (value === "" || value === null ? undefined : value),
    positiveId.optional()
  ),
  semester: z.coerce.number().int().min(1).max(12),
  amountPerStudent: z.preprocess(
    (value) => (value === "" || value === null ? undefined : value),
    positiveInrAmountToPaiseSchema.optional()
  ),
})

export const recordPaymentSchema = z.object({
  feeDueId: positiveId,
  amount: positiveInrAmountToPaiseSchema,
})

export type FeeActionState = {
  message: string
  success: boolean
}

export const emptyFeeActionState: FeeActionState = {
  message: "",
  success: false,
}
