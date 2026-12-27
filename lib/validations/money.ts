import { z } from "zod"

export const inrAmountToPaiseSchema = z
  .string()
  .trim()
  .regex(/^\d{1,8}(?:\.\d{1,2})?$/, "Enter an amount with up to two decimals.")
  .transform((amount) => Math.round(Number(amount) * 100))
