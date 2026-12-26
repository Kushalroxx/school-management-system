import "server-only"

import { and, asc, desc, eq } from "drizzle-orm"

import { getDb } from "@/lib/db"
import {
  academicYearClasses,
  academicYears,
  boardRules,
  classes,
  enrollmentSubjects,
  enrollments,
  exams,
  papers,
  sections,
  streams,
  subjects,
} from "@/lib/db/schema"

const listLimit = 200

export async function getExams() {
  const db = getDb()
  return db
    .select({
      id: exams.id,
      academicYearClassId: exams.academicYearClassId,
      semester: exams.semester,
      boardName: boardRules.boardName,
      className: classes.name,
      yearLabel: academicYears.label,
      yearStartDate: academicYears.startDate,
      yearEndDate: academicYears.endDate,
    })
    .from(exams)
    .innerJoin(
      academicYearClasses,
      eq(exams.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(
      academicYears,
      eq(academicYearClasses.academicYearId, academicYears.id)
    )
    .innerJoin(
      boardRules,
      eq(exams.academicYearClassId, boardRules.academicYearClassId)
    )
    .orderBy(
      desc(academicYears.startDate),
      asc(classes.sortOrder),
      asc(exams.semester)
    )
    .limit(listLimit)
}

export async function getPapers() {
  const db = getDb()
  return db
    .select({
      id: papers.id,
      examId: papers.examId,
      subjectId: papers.subjectId,
      subjectCode: subjects.code,
      subjectName: subjects.name,
      subjectCategory: subjects.category,
      streamName: streams.name,
      examDate: papers.examDate,
      startTime: papers.startTime,
      endTime: papers.endTime,
      maxMarks: papers.maxMarks,
    })
    .from(papers)
    .innerJoin(exams, eq(papers.examId, exams.id))
    .innerJoin(
      academicYearClasses,
      eq(exams.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(
      academicYears,
      eq(academicYearClasses.academicYearId, academicYears.id)
    )
    .innerJoin(subjects, eq(papers.subjectId, subjects.id))
    .leftJoin(streams, eq(subjects.streamId, streams.id))
    .orderBy(
      desc(academicYears.startDate),
      asc(classes.sortOrder),
      asc(exams.semester),
      asc(papers.examDate),
      asc(papers.startTime),
      asc(subjects.name)
    )
    .limit(listLimit)
}

export async function getStudentExamSchedule(userId: string) {
  const db = getDb()
  const [activeYear] = await db
    .select({ id: academicYears.id, label: academicYears.label })
    .from(academicYears)
    .where(eq(academicYears.isActive, true))
    .limit(1)

  if (!activeYear) {
    return { activeYear: null, enrollment: null, exams: [] }
  }

  const [enrollment] = await db
    .select({
      applicationId: enrollments.applicationId,
      academicYearClassId: enrollments.academicYearClassId,
      rollNumber: enrollments.rollNumber,
      className: classes.name,
      sectionName: sections.name,
      streamName: streams.name,
    })
    .from(enrollments)
    .innerJoin(
      academicYearClasses,
      eq(enrollments.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(sections, eq(enrollments.sectionId, sections.id))
    .leftJoin(streams, eq(enrollments.streamId, streams.id))
    .where(
      and(
        eq(enrollments.userId, userId),
        eq(academicYearClasses.academicYearId, activeYear.id)
      )
    )
    .orderBy(desc(enrollments.createdAt))
    .limit(1)

  if (!enrollment) {
    return { activeYear, enrollment: null, exams: [] }
  }

  const paperRows = await db
    .select({
      examId: exams.id,
      semester: exams.semester,
      id: papers.id,
      subjectCode: subjects.code,
      subjectName: subjects.name,
      examDate: papers.examDate,
      startTime: papers.startTime,
      endTime: papers.endTime,
      maxMarks: papers.maxMarks,
    })
    .from(papers)
    .innerJoin(exams, eq(papers.examId, exams.id))
    .innerJoin(subjects, eq(papers.subjectId, subjects.id))
    .innerJoin(
      enrollmentSubjects,
      and(
        eq(enrollmentSubjects.applicationId, enrollment.applicationId),
        eq(enrollmentSubjects.academicYearClassId, papers.academicYearClassId),
        eq(enrollmentSubjects.subjectId, papers.subjectId)
      )
    )
    .where(eq(papers.academicYearClassId, enrollment.academicYearClassId))
    .orderBy(
      asc(exams.semester),
      asc(papers.examDate),
      asc(papers.startTime),
      asc(subjects.name)
    )
    .limit(listLimit)

  const examsById = new Map<
    number,
    {
      id: number
      semester: number
      papers: Array<{
        id: number
        subjectCode: string
        subjectName: string
        examDate: string
        startTime: string
        endTime: string
        maxMarks: number
      }>
    }
  >()
  for (const row of paperRows) {
    let exam = examsById.get(row.examId)
    if (!exam) {
      exam = { id: row.examId, semester: row.semester, papers: [] }
      examsById.set(row.examId, exam)
    }
    exam.papers.push({
      id: row.id,
      subjectCode: row.subjectCode,
      subjectName: row.subjectName,
      examDate: row.examDate,
      startTime: row.startTime,
      endTime: row.endTime,
      maxMarks: row.maxMarks,
    })
  }

  return {
    activeYear,
    enrollment,
    exams: [...examsById.values()],
  }
}
