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
  resultPublications,
  sections,
  students,
  streams,
  subjects,
  users,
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
      publishedAt: resultPublications.publishedAt,
      publicationVersion: resultPublications.version,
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
    .leftJoin(resultPublications, eq(resultPublications.examId, exams.id))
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
  const [[student], [activeYear]] = await Promise.all([
    db
      .select({ status: students.status })
      .from(students)
      .where(eq(students.userId, userId))
      .limit(1),
    db
    .select({ id: academicYears.id, label: academicYears.label })
    .from(academicYears)
    .where(eq(academicYears.isActive, true))
    .limit(1),
  ])

  if (!activeYear) {
    return {
      activeYear: null,
      studentStatus: student?.status ?? null,
      enrollment: null,
      exams: [],
    }
  }

  if (student && student.status !== "active") {
    return {
      activeYear,
      studentStatus: student.status,
      enrollment: null,
      exams: [],
    }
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
    return {
      activeYear,
      studentStatus: student?.status ?? null,
      enrollment: null,
      exams: [],
    }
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
    studentStatus: student?.status ?? null,
    enrollment,
    exams: [...examsById.values()],
  }
}

export type PaperClashStudent = {
  applicationId: number
  studentName: string
  rollNumber: string
  sectionName: string
}

export type ExamPaperClash = {
  academicYearClassId: number
  className: string
  yearLabel: string
  paper: {
    id: number
    examId: number
    semester: number
    subjectId: number
    subjectCode: string
    subjectName: string
    examDate: string
    startTime: string
    endTime: string
  }
  conflictingPaper: {
    id: number
    examId: number
    semester: number
    subjectId: number
    subjectCode: string
    subjectName: string
    examDate: string
    startTime: string
    endTime: string
  }
  students: PaperClashStudent[]
}

export async function getPaperClashesForOffering(
  academicYearClassId: number
): Promise<ExamPaperClash[]> {
  const db = getDb()
  const [paperRows, enrolledRows, choiceRows] = await Promise.all([
    db
      .select({
        id: papers.id,
        examId: papers.examId,
        semester: exams.semester,
        academicYearClassId: papers.academicYearClassId,
        className: classes.name,
        yearLabel: academicYears.label,
        subjectId: papers.subjectId,
        subjectCode: subjects.code,
        subjectName: subjects.name,
        examDate: papers.examDate,
        startTime: papers.startTime,
        endTime: papers.endTime,
      })
      .from(papers)
      .innerJoin(exams, eq(papers.examId, exams.id))
      .innerJoin(
        academicYearClasses,
        eq(papers.academicYearClassId, academicYearClasses.id)
      )
      .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
      .innerJoin(
        academicYears,
        eq(academicYearClasses.academicYearId, academicYears.id)
      )
      .innerJoin(subjects, eq(papers.subjectId, subjects.id))
      .where(eq(papers.academicYearClassId, academicYearClassId))
      .orderBy(asc(papers.examDate), asc(papers.startTime), asc(subjects.name)),
    db
      .select({
        applicationId: enrollments.applicationId,
        rollNumber: enrollments.rollNumber,
        studentName: users.name,
        sectionName: sections.name,
      })
      .from(enrollments)
      .innerJoin(students, eq(enrollments.userId, students.userId))
      .innerJoin(users, eq(enrollments.userId, users.id))
      .innerJoin(sections, eq(enrollments.sectionId, sections.id))
      .where(
        and(
          eq(enrollments.academicYearClassId, academicYearClassId),
          eq(students.status, "active")
        )
      ),
    db
      .select({
        applicationId: enrollmentSubjects.applicationId,
        subjectId: enrollmentSubjects.subjectId,
      })
      .from(enrollmentSubjects)
      .where(
        eq(enrollmentSubjects.academicYearClassId, academicYearClassId)
      ),
  ])

  const subjectsByApplication = new Map<number, Set<number>>()
  for (const choice of choiceRows) {
    const set = subjectsByApplication.get(choice.applicationId) ?? new Set<number>()
    set.add(choice.subjectId)
    subjectsByApplication.set(choice.applicationId, set)
  }

  const clashes: ExamPaperClash[] = []
  for (let i = 0; i < paperRows.length; i += 1) {
    for (let j = i + 1; j < paperRows.length; j += 1) {
      const first = paperRows[i]
      const second = paperRows[j]
      if (
        first.examId !== second.examId ||
        first.semester !== second.semester ||
        first.examDate !== second.examDate ||
        first.startTime >= second.endTime ||
        second.startTime >= first.endTime
      ) {
        continue
      }

      const affectedStudents = enrolledRows
        .filter((student) => {
          const chosen = subjectsByApplication.get(student.applicationId)
          return (
            chosen?.has(first.subjectId) && chosen?.has(second.subjectId)
          )
        })
        .sort(
          (a, b) =>
            a.sectionName.localeCompare(b.sectionName) ||
            a.rollNumber.localeCompare(b.rollNumber)
        )

      if (affectedStudents.length === 0) {
        continue
      }

      clashes.push({
        academicYearClassId,
        className: first.className,
        yearLabel: first.yearLabel,
        paper: {
          id: first.id,
          examId: first.examId,
          semester: first.semester,
          subjectId: first.subjectId,
          subjectCode: first.subjectCode,
          subjectName: first.subjectName,
          examDate: first.examDate,
          startTime: first.startTime,
          endTime: first.endTime,
        },
        conflictingPaper: {
          id: second.id,
          examId: second.examId,
          semester: second.semester,
          subjectId: second.subjectId,
          subjectCode: second.subjectCode,
          subjectName: second.subjectName,
          examDate: second.examDate,
          startTime: second.startTime,
          endTime: second.endTime,
        },
        students: affectedStudents,
      })
    }
  }

  return clashes
}

export async function getAllPaperClashes(): Promise<ExamPaperClash[]> {
  const db = getDb()
  const offeringRows = await db
    .select({ academicYearClassId: exams.academicYearClassId })
    .from(exams)
    .groupBy(exams.academicYearClassId)
    .limit(listLimit)

  const clashesByOffering = await Promise.all(
    offeringRows.map((row) => getPaperClashesForOffering(row.academicYearClassId))
  )

  return clashesByOffering.flat()
}
