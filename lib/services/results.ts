import "server-only"

import type { BatchItem } from "drizzle-orm/batch"
import { and, asc, desc, eq, inArray } from "drizzle-orm"

import { getDb } from "@/lib/db"
import {
  computeGrade,
  parseGradeScale,
  type GradeBand,
} from "@/lib/grading"
import {
  academicYearClasses,
  academicYears,
  boardRules,
  classes,
  enrollmentSubjects,
  enrollments,
  exams,
  marks,
  papers,
  resultPublications,
  sections,
  studentResultSubjects,
  studentResults,
  streams,
  students,
  subjects,
  users,
} from "@/lib/db/schema"

const listLimit = 200
const insertChunkSize = 8

export type ResultExamSummary = {
  id: number
  academicYearClassId: number
  semester: number
  className: string
  yearLabel: string
  boardName: string
  passPercentage: number
  ruleUpdatedAt: string
  publishedAt: string | null
  publicationVersion: number | null
}

export type ResultPaperRow = {
  id: number
  subjectId: number
  subjectCode: string
  subjectName: string
  maxMarks: number
  examDate: string
  startTime: string
  endTime: string
}

export type ResultSubjectRow = {
  paperId: number
  subjectId: number
  subjectCode: string
  subjectName: string
  maxMarks: number
  score: number | null
  isAbsent: boolean
  percentage: number
  grade: string
  passed: boolean
}

export type StudentResultPreview = {
  applicationId: number
  rollNumber: string
  studentNumber: string
  studentName: string
  sectionName: string
  totalScore: number
  totalMaxMarks: number
  percentage: number
  grade: string
  passed: boolean
  subjectCount: number
  subjects: ResultSubjectRow[]
}

export type MissingMarkRow = {
  paperId: number
  subjectCode: string
  subjectName: string
  sectionId: number
  sectionName: string
  applicationId: number
  rollNumber: string
  studentName: string
}

export type ResultPublicationInfo = {
  publishedAt: string
  publishedBy: string
  publishedByName: string
  version: number
  updatedAt: string
}

export type ExamResultWorkspace = {
  exam: ResultExamSummary
  gradeScale: GradeBand[]
  papers: ResultPaperRow[]
  previews: StudentResultPreview[]
  missingMarks: MissingMarkRow[]
  publication: ResultPublicationInfo | null
  changedSincePublication: boolean
}

export async function getResultExams(): Promise<ResultExamSummary[]> {
  const db = getDb()
  const rows = await db
    .select({
      id: exams.id,
      academicYearClassId: exams.academicYearClassId,
      semester: exams.semester,
      className: classes.name,
      yearLabel: academicYears.label,
      boardName: boardRules.boardName,
      passPercentage: boardRules.passPercentage,
      ruleUpdatedAt: boardRules.updatedAt,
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
    .innerJoin(boardRules, eq(exams.academicYearClassId, boardRules.academicYearClassId))
    .leftJoin(resultPublications, eq(resultPublications.examId, exams.id))
    .orderBy(
      desc(academicYears.startDate),
      asc(classes.sortOrder),
      asc(exams.semester)
    )
    .limit(listLimit)

  return rows
}

export async function getExamResultWorkspace(
  examId: number
): Promise<ExamResultWorkspace | null> {
  const db = getDb()
  const [exam] = await db
    .select({
      id: exams.id,
      academicYearClassId: exams.academicYearClassId,
      semester: exams.semester,
      className: classes.name,
      yearLabel: academicYears.label,
      boardName: boardRules.boardName,
      passPercentage: boardRules.passPercentage,
      gradeScale: boardRules.gradeScale,
      ruleUpdatedAt: boardRules.updatedAt,
      publishedAt: resultPublications.publishedAt,
      publicationVersion: resultPublications.version,
      publishedBy: resultPublications.publishedBy,
      publicationUpdatedAt: resultPublications.updatedAt,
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
    .innerJoin(boardRules, eq(exams.academicYearClassId, boardRules.academicYearClassId))
    .leftJoin(resultPublications, eq(resultPublications.examId, exams.id))
    .where(eq(exams.id, examId))
    .limit(1)

  if (!exam) {
    return null
  }

  const gradeScale = parseGradeScale(exam.gradeScale)

  const [paperRows, enrolledRows, choiceRows] = await Promise.all([
    db
      .select({
        id: papers.id,
        subjectId: papers.subjectId,
        subjectCode: subjects.code,
        subjectName: subjects.name,
        maxMarks: papers.maxMarks,
        examDate: papers.examDate,
        startTime: papers.startTime,
        endTime: papers.endTime,
      })
      .from(papers)
      .innerJoin(subjects, eq(papers.subjectId, subjects.id))
      .where(eq(papers.examId, examId))
      .orderBy(asc(subjects.name)),
    db
      .select({
        applicationId: enrollments.applicationId,
        rollNumber: enrollments.rollNumber,
        studentNumber: students.studentNumber,
        studentName: users.name,
        sectionId: enrollments.sectionId,
        sectionName: sections.name,
      })
      .from(enrollments)
      .innerJoin(users, eq(enrollments.userId, users.id))
      .innerJoin(students, eq(enrollments.userId, students.userId))
      .innerJoin(sections, eq(enrollments.sectionId, sections.id))
      .where(
        eq(enrollments.academicYearClassId, exam.academicYearClassId)
      )
      .orderBy(asc(sections.name), asc(enrollments.rollNumber)),
    db
      .select({
        applicationId: enrollmentSubjects.applicationId,
        subjectId: enrollmentSubjects.subjectId,
      })
      .from(enrollmentSubjects)
      .where(
        eq(enrollmentSubjects.academicYearClassId, exam.academicYearClassId)
      ),
  ])

  const paperIds = paperRows.map((paper) => paper.id)
  const markRows =
    paperIds.length > 0
      ? await db
          .select({
            paperId: marks.paperId,
            applicationId: marks.applicationId,
            score: marks.score,
            isAbsent: marks.isAbsent,
            updatedAt: marks.updatedAt,
          })
          .from(marks)
          .where(inArray(marks.paperId, paperIds))
      : []

  const [publicationPublisher] = exam.publishedBy
    ? await db
        .select({ name: users.name })
        .from(users)
        .where(eq(users.id, exam.publishedBy))
        .limit(1)
    : [undefined]

  const paperBySubjectId = new Map(paperRows.map((paper) => [paper.subjectId, paper]))
  const choicesByApplication = new Map<number, Set<number>>()
  for (const choice of choiceRows) {
    const set = choicesByApplication.get(choice.applicationId) ?? new Set<number>()
    set.add(choice.subjectId)
    choicesByApplication.set(choice.applicationId, set)
  }

  const marksByKey = new Map<string, (typeof markRows)[number]>()
  let latestMarkUpdatedAt: string | null = null
  for (const mark of markRows) {
    marksByKey.set(`${mark.paperId}:${mark.applicationId}`, mark)
    if (!latestMarkUpdatedAt || mark.updatedAt > latestMarkUpdatedAt) {
      latestMarkUpdatedAt = mark.updatedAt
    }
  }

  const previews: StudentResultPreview[] = []
  const missingMarks: MissingMarkRow[] = []

  for (const student of enrolledRows) {
    const chosenSubjectIds = choicesByApplication.get(student.applicationId)
    if (!chosenSubjectIds || chosenSubjectIds.size === 0) {
      continue
    }

    const applicablePapers = [...chosenSubjectIds]
      .map((subjectId) => paperBySubjectId.get(subjectId))
      .filter((paper): paper is ResultPaperRow => Boolean(paper))
      .sort((a, b) => a.subjectName.localeCompare(b.subjectName))

    if (applicablePapers.length === 0) {
      continue
    }

    const subjectRows: ResultSubjectRow[] = []
    let allPresent = true

    for (const paper of applicablePapers) {
      const mark = marksByKey.get(`${paper.id}:${student.applicationId}`)
      if (!mark) {
        allPresent = false
        missingMarks.push({
          paperId: paper.id,
          subjectCode: paper.subjectCode,
          subjectName: paper.subjectName,
          sectionId: student.sectionId,
          sectionName: student.sectionName,
          applicationId: student.applicationId,
          rollNumber: student.rollNumber,
          studentName: student.studentName,
        })
        continue
      }

      const rawPercentage = mark.isAbsent
        ? 0
        : ((mark.score ?? 0) / paper.maxMarks) * 100
      const passed = !mark.isAbsent && rawPercentage >= exam.passPercentage
      const percentage = Math.round(rawPercentage)

      subjectRows.push({
        paperId: paper.id,
        subjectId: paper.subjectId,
        subjectCode: paper.subjectCode,
        subjectName: paper.subjectName,
        maxMarks: paper.maxMarks,
        score: mark.isAbsent ? null : mark.score,
        isAbsent: mark.isAbsent,
        percentage,
        grade: computeGrade(percentage, passed, gradeScale),
        passed,
      })
    }

    if (!allPresent) {
      continue
    }

    const totalScore = subjectRows.reduce(
      (sum, subject) => sum + (subject.isAbsent ? 0 : (subject.score ?? 0)),
      0
    )
    const totalMaxMarks = subjectRows.reduce(
      (sum, subject) => sum + subject.maxMarks,
      0
    )
    const aggregatePercentage =
      totalMaxMarks > 0 ? (totalScore / totalMaxMarks) * 100 : 0
    const percentage = Math.round(aggregatePercentage)
    const passed =
      subjectRows.every((subject) => subject.passed) &&
      aggregatePercentage >= exam.passPercentage

    previews.push({
      applicationId: student.applicationId,
      rollNumber: student.rollNumber,
      studentNumber: student.studentNumber,
      studentName: student.studentName,
      sectionName: student.sectionName,
      totalScore,
      totalMaxMarks,
      percentage,
      grade: computeGrade(percentage, passed, gradeScale),
      passed,
      subjectCount: subjectRows.length,
      subjects: subjectRows,
    })
  }

  missingMarks.sort(
    (a, b) =>
      a.subjectName.localeCompare(b.subjectName) ||
      a.sectionName.localeCompare(b.sectionName) ||
      a.rollNumber.localeCompare(b.rollNumber)
  )

  const publication: ResultPublicationInfo | null =
    exam.publishedAt && exam.publicationUpdatedAt
      ? {
          publishedAt: exam.publishedAt,
          publishedBy: exam.publishedBy ?? "",
          publishedByName: publicationPublisher?.name ?? "Administrator",
          version: exam.publicationVersion ?? 1,
          updatedAt: exam.publicationUpdatedAt,
        }
      : null

  return {
    exam: {
      id: exam.id,
      academicYearClassId: exam.academicYearClassId,
      semester: exam.semester,
      className: exam.className,
      yearLabel: exam.yearLabel,
      boardName: exam.boardName,
      passPercentage: exam.passPercentage,
      ruleUpdatedAt: exam.ruleUpdatedAt,
      publishedAt: exam.publishedAt,
      publicationVersion: exam.publicationVersion,
    },
    gradeScale,
    papers: paperRows,
    previews,
    missingMarks,
    publication,
    changedSincePublication: Boolean(
      publication &&
        ((latestMarkUpdatedAt && latestMarkUpdatedAt > publication.updatedAt) ||
          exam.ruleUpdatedAt > publication.updatedAt)
    ),
  }
}

export type PublishResultsOutcome =
  | { ok: true; message: string; version: number }
  | { ok: false; error: string }

export async function publishExamResults(
  examId: number,
  publishedBy: string
): Promise<PublishResultsOutcome> {
  const workspace = await getExamResultWorkspace(examId)
  if (!workspace) {
    return { ok: false, error: "Choose a configured exam." }
  }

  if (workspace.missingMarks.length > 0) {
    const sample = workspace.missingMarks
      .slice(0, 3)
      .map(
        (row) =>
          `${row.studentName} (${row.rollNumber}) — ${row.subjectCode} ${row.subjectName}`
      )
      .join("; ")
    return {
      ok: false,
      error: `Cannot publish: ${workspace.missingMarks.length} mark ${
        workspace.missingMarks.length === 1 ? "entry is" : "entries are"
      } missing (${sample}${
        workspace.missingMarks.length > 3 ? "; …" : ""
      }). Enter or clear missing marks before publishing.`,
    }
  }

  if (workspace.previews.length === 0) {
    return {
      ok: false,
      error:
        "No students have complete subject marks for this exam yet. Enter marks and try again.",
    }
  }

  const db = getDb()
  const now = new Date().toISOString()
  const nextVersion = (workspace.publication?.version ?? 0) + 1

  const operations: BatchItem<"sqlite">[] = [
    db
      .delete(studentResultSubjects)
      .where(eq(studentResultSubjects.examId, examId)),
    db.delete(studentResults).where(eq(studentResults.examId, examId)),
    db
      .insert(resultPublications)
      .values({
        examId,
        publishedBy,
        publishedAt: now,
        version: nextVersion,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: resultPublications.examId,
        set: {
          publishedBy,
          publishedAt: now,
          version: nextVersion,
          updatedAt: now,
        },
      }),
  ]

  const resultValues = workspace.previews.map((preview) => ({
    examId,
    applicationId: preview.applicationId,
    academicYearClassId: workspace.exam.academicYearClassId,
    totalScore: preview.totalScore,
    totalMaxMarks: preview.totalMaxMarks,
    percentage: preview.percentage,
    grade: preview.grade,
    passed: preview.passed,
    subjectCount: preview.subjectCount,
    createdAt: now,
  }))

  for (let i = 0; i < resultValues.length; i += insertChunkSize) {
    operations.push(
      db.insert(studentResults).values(resultValues.slice(i, i + insertChunkSize))
    )
  }

  const subjectValues = workspace.previews.flatMap((preview) =>
    preview.subjects.map((subject) => ({
      examId,
      applicationId: preview.applicationId,
      paperId: subject.paperId,
      subjectId: subject.subjectId,
      maxMarks: subject.maxMarks,
      score: subject.score,
      isAbsent: subject.isAbsent,
      percentage: subject.percentage,
      grade: subject.grade,
      passed: subject.passed,
    }))
  )

  for (let i = 0; i < subjectValues.length; i += insertChunkSize) {
    operations.push(
      db
        .insert(studentResultSubjects)
        .values(subjectValues.slice(i, i + insertChunkSize))
    )
  }

  const [firstOperation, ...remaining] = operations
  await db.batch([firstOperation, ...remaining])

  return {
    ok: true,
    version: nextVersion,
    message: `Published results for ${workspace.exam.className} — ${workspace.exam.yearLabel}, Semester ${workspace.exam.semester} (version ${nextVersion}).`,
  }
}

export type PublishedStudentResultSummary = {
  examId: number
  semester: number
  className: string
  yearLabel: string
  boardName: string
  rollNumber: string
  sectionName: string
  totalScore: number
  totalMaxMarks: number
  percentage: number
  grade: string
  passed: boolean
  subjectCount: number
  publishedAt: string
  version: number
}

export async function getPublishedResultsForStudent(
  userId: string
): Promise<PublishedStudentResultSummary[]> {
  const db = getDb()
  return db
    .select({
      examId: studentResults.examId,
      semester: exams.semester,
      className: classes.name,
      yearLabel: academicYears.label,
      boardName: boardRules.boardName,
      rollNumber: enrollments.rollNumber,
      sectionName: sections.name,
      totalScore: studentResults.totalScore,
      totalMaxMarks: studentResults.totalMaxMarks,
      percentage: studentResults.percentage,
      grade: studentResults.grade,
      passed: studentResults.passed,
      subjectCount: studentResults.subjectCount,
      publishedAt: resultPublications.publishedAt,
      version: resultPublications.version,
    })
    .from(studentResults)
    .innerJoin(
      resultPublications,
      eq(resultPublications.examId, studentResults.examId)
    )
    .innerJoin(exams, eq(studentResults.examId, exams.id))
    .innerJoin(
      academicYearClasses,
      eq(studentResults.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(academicYears, eq(academicYearClasses.academicYearId, academicYears.id))
    .innerJoin(boardRules, eq(boardRules.academicYearClassId, academicYearClasses.id))
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(
      enrollments,
      and(
        eq(enrollments.applicationId, studentResults.applicationId),
        eq(enrollments.academicYearClassId, studentResults.academicYearClassId)
      )
    )
    .innerJoin(sections, eq(enrollments.sectionId, sections.id))
    .where(eq(enrollments.userId, userId))
    .orderBy(desc(academicYears.startDate), asc(exams.semester))
    .limit(listLimit)
}

export type StudentReportCard = {
  result: PublishedStudentResultSummary & {
    studentName: string
    studentNumber: string
    streamName: string | null
    publishedByName: string
  }
  subjects: Array<{
    paperId: number
    subjectCode: string
    subjectName: string
    maxMarks: number
    score: number | null
    isAbsent: boolean
    percentage: number
    grade: string
    passed: boolean
  }>
}

export async function getStudentReportCard(
  userId: string,
  examId: number
): Promise<StudentReportCard | null> {
  const db = getDb()
  const [row] = await db
    .select({
      examId: studentResults.examId,
      applicationId: studentResults.applicationId,
      semester: exams.semester,
      className: classes.name,
      yearLabel: academicYears.label,
      boardName: boardRules.boardName,
      rollNumber: enrollments.rollNumber,
      sectionName: sections.name,
      streamName: streams.name,
      totalScore: studentResults.totalScore,
      totalMaxMarks: studentResults.totalMaxMarks,
      percentage: studentResults.percentage,
      grade: studentResults.grade,
      passed: studentResults.passed,
      subjectCount: studentResults.subjectCount,
      publishedAt: resultPublications.publishedAt,
      version: resultPublications.version,
      publishedBy: resultPublications.publishedBy,
      studentName: users.name,
      studentNumber: students.studentNumber,
    })
    .from(studentResults)
    .innerJoin(
      resultPublications,
      eq(resultPublications.examId, studentResults.examId)
    )
    .innerJoin(exams, eq(studentResults.examId, exams.id))
    .innerJoin(
      academicYearClasses,
      eq(studentResults.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(academicYears, eq(academicYearClasses.academicYearId, academicYears.id))
    .innerJoin(boardRules, eq(boardRules.academicYearClassId, academicYearClasses.id))
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(
      enrollments,
      and(
        eq(enrollments.applicationId, studentResults.applicationId),
        eq(enrollments.academicYearClassId, studentResults.academicYearClassId)
      )
    )
    .innerJoin(sections, eq(enrollments.sectionId, sections.id))
    .leftJoin(streams, eq(enrollments.streamId, streams.id))
    .innerJoin(users, eq(enrollments.userId, users.id))
    .innerJoin(students, eq(enrollments.userId, students.userId))
    .where(
      and(
        eq(studentResults.examId, examId),
        eq(enrollments.userId, userId)
      )
    )
    .limit(1)

  if (!row) {
    return null
  }

  const [publisher, subjectRows] = await Promise.all([
    db
      .select({ name: users.name })
      .from(users)
      .where(eq(users.id, row.publishedBy))
      .limit(1),
    db
      .select({
        paperId: studentResultSubjects.paperId,
        subjectCode: subjects.code,
        subjectName: subjects.name,
        maxMarks: studentResultSubjects.maxMarks,
        score: studentResultSubjects.score,
        isAbsent: studentResultSubjects.isAbsent,
        percentage: studentResultSubjects.percentage,
        grade: studentResultSubjects.grade,
        passed: studentResultSubjects.passed,
      })
      .from(studentResultSubjects)
      .innerJoin(subjects, eq(studentResultSubjects.subjectId, subjects.id))
      .where(
        and(
          eq(studentResultSubjects.examId, examId),
          eq(studentResultSubjects.applicationId, row.applicationId)
        )
      )
      .orderBy(asc(subjects.name)),
  ])

  return {
    result: {
      examId: row.examId,
      semester: row.semester,
      className: row.className,
      yearLabel: row.yearLabel,
      boardName: row.boardName,
      rollNumber: row.rollNumber,
      sectionName: row.sectionName,
      totalScore: row.totalScore,
      totalMaxMarks: row.totalMaxMarks,
      percentage: row.percentage,
      grade: row.grade,
      passed: row.passed,
      subjectCount: row.subjectCount,
      publishedAt: row.publishedAt,
      version: row.version,
      studentName: row.studentName,
      studentNumber: row.studentNumber,
      streamName: row.streamName,
      publishedByName: publisher[0]?.name ?? "Administrator",
    },
    subjects: subjectRows,
  }
}

export type ExamResultPendingSummary = {
  examId: number
  className: string
  yearLabel: string
  semester: number
  missingMarks: number
  published: boolean
  changedSincePublication: boolean
}

export async function getExamResultPendingSummaries(): Promise<
  ExamResultPendingSummary[]
> {
  const db = getDb()
  const examRows = await getResultExams()
  if (examRows.length === 0) return []

  const [paperRows, choiceRows, markRows, enrollmentRows, publicationRows] =
    await Promise.all([
      db
        .select({
          id: papers.id,
          examId: papers.examId,
          academicYearClassId: papers.academicYearClassId,
          subjectId: papers.subjectId,
        })
        .from(papers),
      db
        .select({
          applicationId: enrollmentSubjects.applicationId,
          academicYearClassId: enrollmentSubjects.academicYearClassId,
          subjectId: enrollmentSubjects.subjectId,
        })
        .from(enrollmentSubjects),
      db
        .select({
          paperId: marks.paperId,
          applicationId: marks.applicationId,
          updatedAt: marks.updatedAt,
        })
        .from(marks),
      db
        .select({
          applicationId: enrollments.applicationId,
          academicYearClassId: enrollments.academicYearClassId,
        })
        .from(enrollments),
      db
        .select({
          examId: resultPublications.examId,
          updatedAt: resultPublications.updatedAt,
        })
        .from(resultPublications),
    ])

  const publicationUpdatedByExam = new Map(
    publicationRows.map((row) => [row.examId, row.updatedAt])
  )
  const enrolledByOffering = new Map<number, Set<number>>()
  for (const enrollment of enrollmentRows) {
    const set =
      enrolledByOffering.get(enrollment.academicYearClassId) ?? new Set<number>()
    set.add(enrollment.applicationId)
    enrolledByOffering.set(enrollment.academicYearClassId, set)
  }

  const markedKeys = new Set(
    markRows.map((mark) => `${mark.paperId}:${mark.applicationId}`)
  )
  const latestMarkUpdatedByExam = new Map<number, string>()
  const paperExamById = new Map(paperRows.map((paper) => [paper.id, paper.examId]))
  for (const mark of markRows) {
    const examId = paperExamById.get(mark.paperId)
    if (!examId) continue
    const current = latestMarkUpdatedByExam.get(examId)
    if (!current || mark.updatedAt > current) {
      latestMarkUpdatedByExam.set(examId, mark.updatedAt)
    }
  }

  const summaries: ExamResultPendingSummary[] = []
  for (const exam of examRows) {
    const offeringPapers = paperRows.filter((paper) => paper.examId === exam.id)
    if (offeringPapers.length === 0) continue

    const enrolledApplications = enrolledByOffering.get(exam.academicYearClassId)
    if (!enrolledApplications || enrolledApplications.size === 0) continue

    const offeringChoices = choiceRows.filter(
      (choice) =>
        choice.academicYearClassId === exam.academicYearClassId &&
        enrolledApplications.has(choice.applicationId)
    )

    let missingMarks = 0
    let expectedMarks = 0
    for (const paper of offeringPapers) {
      for (const choice of offeringChoices) {
        if (choice.subjectId !== paper.subjectId) continue
        expectedMarks += 1
        if (!markedKeys.has(`${paper.id}:${choice.applicationId}`)) {
          missingMarks += 1
        }
      }
    }

    if (expectedMarks === 0) continue

    const publicationUpdatedAt = publicationUpdatedByExam.get(exam.id)
    const latestMarkUpdatedAt = latestMarkUpdatedByExam.get(exam.id)
    summaries.push({
      examId: exam.id,
      className: exam.className,
      yearLabel: exam.yearLabel,
      semester: exam.semester,
      missingMarks,
      published: Boolean(exam.publishedAt),
      changedSincePublication: Boolean(
        publicationUpdatedAt &&
          ((latestMarkUpdatedAt &&
            latestMarkUpdatedAt > publicationUpdatedAt) ||
            exam.ruleUpdatedAt > publicationUpdatedAt)
      ),
    })
  }

  return summaries
}
