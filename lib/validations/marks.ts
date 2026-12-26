import { z } from "zod"

export const markingScopeSchema = z.object({
  paperId: z.coerce.number().int().positive(),
  sectionId: z.coerce.number().int().positive(),
})

export type MarksActionState = {
  message: string
  success: boolean
}

export const emptyMarksActionState: MarksActionState = {
  message: "",
  success: false,
}

export type ParsedMarkInput =
  | { kind: "clear" }
  | { kind: "absent" }
  | { kind: "score"; score: number }
  | { kind: "invalid"; message: string }

export function parseMarkInput(
  value: string,
  maxMarks: number
): ParsedMarkInput {
  const normalized = value.trim().toLowerCase()

  if (normalized === "") {
    return { kind: "clear" }
  }
  if (normalized === "ab") {
    return { kind: "absent" }
  }
  if (!/^\d+$/.test(normalized)) {
    return {
      kind: "invalid",
      message: `Enter a whole-number mark from 0 to ${maxMarks}, or AB.`,
    }
  }

  const score = Number(normalized)
  if (!Number.isSafeInteger(score) || score < 0 || score > maxMarks) {
    return {
      kind: "invalid",
      message: `Enter a mark from 0 to ${maxMarks}, or AB.`,
    }
  }

  return { kind: "score", score }
}
