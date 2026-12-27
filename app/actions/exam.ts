"use server"

import { revalidatePath } from "next/cache"
import { and, eq } from "drizzle-orm"

import { assertAdmin } from "@/lib/auth/session"
import { getDb } from "@/lib/db"
import {
  academicYearClasses,
  academicYears,
  boardRules,
  exams,
  papers,
  subjects,
} from "@/lib/db/schema"
import { isDatabaseConstraintError } from "@/lib/services/academic"
import { getPaperClashesForOffering } from "@/lib/services/exams"
import {
  examSchema,
  paperSchema,
  type ExamActionState,
} from "@/lib/validations/exam"

export async function createExamAction(
  _previousState: ExamActionState,
  formData: FormData
): Promise<ExamActionState> {
  await assertAdmin()

  const parsed = examSchema.safeParse({
    academicYearClassId: formData.get("academicYearClassId"),
    semester: formData.get("semester"),
  })
  if (!parsed.success) {
    return {
      message: parsed.error.issues[0]?.message ?? "Check the exam fields.",
      success: false,
    }
  }

  const db = getDb()
  const [rule] = await db
    .select({
      semesterCount: boardRules.semesterCount,
      boardName: boardRules.boardName,
    })
    .from(boardRules)
    .where(eq(boardRules.academicYearClassId, parsed.data.academicYearClassId))
    .limit(1)
  if (!rule) {
    return {
      message:
        "Configure board rules for this class and academic year before creating an exam.",
      success: false,
    }
  }

  if (parsed.data.semester > rule.semesterCount) {
    return {
      message: `${rule.boardName} allows semesters 1 to ${rule.semesterCount} for this class.`,
      success: false,
    }
  }

  const now = new Date().toISOString()
  try {
    await db.insert(exams).values({
      ...parsed.data,
      createdAt: now,
      updatedAt: now,
    })
  } catch (error) {
    if (isDatabaseConstraintError(error)) {
      return {
        message: "An exam already exists for this class and semester.",
        success: false,
      }
    }
    throw error
  }

  revalidatePath("/admin/academic-setup")
  revalidatePath("/admin/academic-setup/exams")
  return { message: "Semester exam created.", success: true }
}

export async function createPaperAction(
  _previousState: ExamActionState,
  formData: FormData
): Promise<ExamActionState> {
  await assertAdmin()

  const parsed = paperSchema.safeParse({
    examId: formData.get("examId"),
    subjectId: formData.get("subjectId"),
    examDate: formData.get("examDate"),
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime"),
    maxMarks: formData.get("maxMarks"),
  })
  if (!parsed.success) {
    return {
      message: parsed.error.issues[0]?.message ?? "Check the paper fields.",
      success: false,
    }
  }

  const db = getDb()
  const [exam] = await db
    .select({
      id: exams.id,
      academicYearClassId: exams.academicYearClassId,
      yearStartDate: academicYears.startDate,
      yearEndDate: academicYears.endDate,
    })
    .from(exams)
    .innerJoin(
      academicYearClasses,
      eq(exams.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(
      academicYears,
      eq(academicYearClasses.academicYearId, academicYears.id)
    )
    .where(eq(exams.id, parsed.data.examId))
    .limit(1)
  if (!exam) {
    return { message: "Choose a configured exam.", success: false }
  }

  const [subject] = await db
    .select({
      id: subjects.id,
      academicYearClassId: subjects.academicYearClassId,
    })
    .from(subjects)
    .where(eq(subjects.id, parsed.data.subjectId))
    .limit(1)
  if (!subject || subject.academicYearClassId !== exam.academicYearClassId) {
    return {
      message:
        "The selected subject does not belong to this exam's class and year.",
      success: false,
    }
  }

  if (
    parsed.data.examDate < exam.yearStartDate ||
    parsed.data.examDate > exam.yearEndDate
  ) {
    return {
      message: "The exam date must fall within the academic year.",
      success: false,
    }
  }

  const [existingPaper] = await db
    .select({ id: papers.id })
    .from(papers)
    .where(
      and(
        eq(papers.examId, parsed.data.examId),
        eq(papers.subjectId, parsed.data.subjectId)
      )
    )
    .limit(1)
  if (existingPaper) {
    return {
      message: "This subject already has a paper in the selected exam.",
      success: false,
    }
  }

  let insertedPaperId: number
  try {
    const [inserted] = await db
      .insert(papers)
      .values({
        ...parsed.data,
        academicYearClassId: exam.academicYearClassId,
        createdAt: new Date().toISOString(),
      })
      .returning({ id: papers.id })
    if (!inserted) {
      throw new Error("The paper could not be saved.")
    }
    insertedPaperId = inserted.id
  } catch (error) {
    if (isDatabaseConstraintError(error)) {
      return {
        message:
          "This paper could not be saved. Check that the subject and times are valid.",
        success: false,
      }
    }
    throw error
  }

  const clashes = await getPaperClashesForOffering(exam.academicYearClassId)
  const insertedClashes = clashes.filter(
    (clash) =>
      clash.paper.id === insertedPaperId ||
      clash.conflictingPaper.id === insertedPaperId
  )
  const warning =
    insertedClashes.length > 0
      ? `${insertedClashes.length} student timetable ${
          insertedClashes.length === 1 ? "clash was" : "clashes were"
        } detected. ${insertedClashes
          .slice(0, 3)
          .map(
            (clash) =>
              `${clash.paper.subjectCode} overlaps ${clash.conflictingPaper.subjectCode} for ${clash.students.length} student${clash.students.length === 1 ? "" : "s"}`
          )
          .join("; ")}${insertedClashes.length > 3 ? "; …" : ""}. Review the clash warnings below.`
      : undefined

  revalidatePath("/admin/academic-setup")
  revalidatePath("/admin/academic-setup/exams")
  return {
    message: "Paper added to the exam schedule.",
    success: true,
    warning,
  }
}
