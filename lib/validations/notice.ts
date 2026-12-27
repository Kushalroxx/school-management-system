import { z } from "zod"

const positiveId = z.coerce.number().int().positive()
const optionalId = z.preprocess(
  (value) =>
    value === "" || value === null || value === undefined ? undefined : value,
  positiveId.optional()
)

export const noticeAudienceSchema = z
  .object({
    academicYearId: positiveId,
    targetType: z.enum(["school", "class", "section", "stream", "subject"]),
    academicYearClassId: optionalId,
    sectionId: optionalId,
    streamId: optionalId,
    subjectId: optionalId,
    title: z.string().trim().min(1, "Title is required.").max(160),
    body: z.string().trim().min(1, "Message is required.").max(4000),
  })
  .superRefine((notice, ctx) => {
    if (notice.targetType === "school") return
    if (!notice.academicYearClassId) {
      ctx.addIssue({
        code: "custom",
        path: ["academicYearClassId"],
        message: "Please select a class.",
      })
    }
    if (notice.targetType === "section" && !notice.sectionId) {
      ctx.addIssue({
        code: "custom",
        path: ["sectionId"],
        message: "Please select a section.",
      })
    }
    if (notice.targetType === "stream" && !notice.streamId) {
      ctx.addIssue({
        code: "custom",
        path: ["streamId"],
        message: "Please select a stream.",
      })
    }
    if (notice.targetType === "subject" && !notice.subjectId) {
      ctx.addIssue({
        code: "custom",
        path: ["subjectId"],
        message: "Please select a subject.",
      })
    }
  })

export type NoticeAudienceInput = z.input<typeof noticeAudienceSchema>
