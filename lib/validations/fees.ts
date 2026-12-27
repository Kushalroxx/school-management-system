import { z } from "zod"

const positiveId = z.coerce.number().int().positive()

export const createDuesSchema = z.object({
  applicationId: z.preprocess(
    (value) => (value === "" || value === null ? undefined : value),
    positiveId.optional()
  ),
  semester: z.coerce.number().int().min(1).max(12),
})

export const recordPaymentSchema = z.object({
  feeDueId: positiveId,
  amount: z
    .string()
    .trim()
    .regex(
      /^\d{1,8}(?:\.\d{1,2})?$/,
      "Enter an amount with up to two decimals."
    )
    .transform((amount) => Math.round(Number(amount) * 100))
    .refine(
      (amountPaise) => amountPaise > 0,
      "Payment must be greater than zero."
    ),
})

export type FeeActionState = {
  message: string
  success: boolean
}

export const emptyFeeActionState: FeeActionState = {
  message: "",
  success: false,
}
