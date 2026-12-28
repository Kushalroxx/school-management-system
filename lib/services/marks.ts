import "server-only"

import { and, asc, desc, eq, inArray } from "drizzle-orm"

import { getDb } from "@/lib/db"
import {
  academicYearClasses,
  academicYears,
  classes,
  enrollmentSubjects,
  enrollments,
  exams,
  marks,
  papers,
  sections,
  studentResults,
  students,
  subjects,
  teacherAssignments,
  teachers,
  users,
} from "@/lib/db/schema"
import { normalizeStatusDateToIst } from "@/lib/studentLifecycle/format"

const listLimit = 200

export type MarkingSection = {
  id: number
  name: string
}

export type MarkingPaper = {
  id: number
  examId: number
  academicYearClassId: number
  subjectId: number
  subjectCode: string
  subjectName: string
  semester: number
  className: string
  yearLabel: string
  examDate: string
  startTime: string
  endTime: string
  maxMarks: number
  sections: MarkingSection[]
}

export type MarkingPaperScope = Omit<MarkingPaper, "sections">

export type MarkingRosterEntry = {
  applicationId: number
  rollNumber: string
  studentName: string
  studentNumber: string
  studentStatus: "active" | "graduated" | "left"
  statusChangedAt: string | null
  mark: {
    score: number | null
    isAbsent: boolean
    updatedAt: string
  } | null
}

export type MarkingWorkspace = {
  paper: MarkingPaperScope
  section: MarkingSection
  roster: MarkingRosterEntry[]
}

type MarkingUser = {
  id: string
  role: "admin" | "teacher"
}

const paperColumns = {
  id: papers.id,
  examId: papers.examId,
  academicYearClassId: papers.academicYearClassId,
  subjectId: papers.subjectId,
  subjectCode: subjects.code,
  subjectName: subjects.name,
  semester: exams.semester,
  className: classes.name,
  yearLabel: academicYears.label,
  examDate: papers.examDate,
  startTime: papers.startTime,
  endTime: papers.endTime,
  maxMarks: papers.maxMarks,
}

async function getAdminMarkingOptions(): Promise<MarkingPaper[]> {
  const db = getDb()
  const paperRows = await db
    .select(paperColumns)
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
    .orderBy(
      desc(academicYears.startDate),
      asc(classes.sortOrder),
      asc(exams.semester),
      asc(papers.examDate),
      asc(papers.startTime),
      asc(subjects.name)
    )
    .limit(listLimit)

  if (paperRows.length === 0) {
    return []
  }

  const offeringIds = [
    ...new Set(paperRows.map((paper) => paper.academicYearClassId)),
  ]
  const sectionRows = await db
    .select({
      id: sections.id,
      name: sections.name,
      academicYearClassId: sections.academicYearClassId,
    })
    .from(sections)
    .where(inArray(sections.academicYearClassId, offeringIds))
    .orderBy(asc(sections.name))

  const sectionsByOffering = new Map<number, MarkingSection[]>()
  for (const section of sectionRows) {
    const offeringSections =
      sectionsByOffering.get(section.academicYearClassId) ?? []
    offeringSections.push({ id: section.id, name: section.name })
    sectionsByOffering.set(section.academicYearClassId, offeringSections)
  }

  return paperRows.map((paper) => ({
    ...paper,
    sections: sectionsByOffering.get(paper.academicYearClassId) ?? [],
  }))
}

async function getTeacherMarkingOptions(
  userId: string
): Promise<MarkingPaper[]> {
  const db = getDb()
  const [teacher] = await db
    .select({ id: teachers.id })
    .from(teachers)
    .where(eq(teachers.userId, userId))
    .limit(1)

  if (!teacher) {
    return []
  }

  const rows = await db
    .select({
      ...paperColumns,
      sectionId: sections.id,
      sectionName: sections.name,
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
    .innerJoin(
      teacherAssignments,
      and(
        eq(teacherAssignments.teacherId, teacher.id),
        eq(teacherAssignments.academicYearClassId, papers.academicYearClassId),
        eq(teacherAssignments.subjectId, papers.subjectId)
      )
    )
    .innerJoin(
      sections,
      and(
        eq(sections.id, teacherAssignments.sectionId),
        eq(sections.academicYearClassId, papers.academicYearClassId)
      )
    )
    .orderBy(
      desc(academicYears.startDate),
      asc(classes.sortOrder),
      asc(exams.semester),
      asc(papers.examDate),
      asc(papers.startTime),
      asc(subjects.name),
      asc(sections.name)
    )
    .limit(listLimit)

  const papersById = new Map<number, MarkingPaper>()
  for (const row of rows) {
    const { sectionId, sectionName, ...paper } = row
    let entry = papersById.get(paper.id)
    if (!entry) {
      const newEntry: MarkingPaper = { ...paper, sections: [] }
      papersById.set(paper.id, newEntry)
      entry = newEntry
    }
    if (!entry.sections.some((section) => section.id === sectionId)) {
      entry.sections.push({ id: sectionId, name: sectionName })
    }
  }

  return [...papersById.values()]
}

export async function getMarkingOptions(
  user: MarkingUser
): Promise<MarkingPaper[]> {
  if (user.role === "admin") {
    return getAdminMarkingOptions()
  }
  return getTeacherMarkingOptions(user.id)
}

function firstQueryValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

function parsePositiveId(value: string | undefined) {
  if (!value || !/^\d+$/.test(value)) {
    return null
  }
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
}

export function resolveMarkingSelection(
  options: MarkingPaper[],
  paperParam: string | string[] | undefined,
  sectionParam: string | string[] | undefined
): {
  paperId: number | null
  sectionId: number | null
  invalidSelection: boolean
} {
  const rawPaper = firstQueryValue(paperParam)
  const rawSection = firstQueryValue(sectionParam)

  if (rawPaper !== undefined || rawSection !== undefined) {
    const paperId = parsePositiveId(rawPaper)
    const sectionId = parsePositiveId(rawSection)
    if (paperId === null || sectionId === null) {
      return { paperId: null, sectionId: null, invalidSelection: true }
    }
    const paper = options.find((candidate) => candidate.id === paperId)
    const section = paper?.sections.find(
      (candidate) => candidate.id === sectionId
    )
    if (!paper || !section) {
      return { paperId: null, sectionId: null, invalidSelection: true }
    }
    return { paperId, sectionId, invalidSelection: false }
  }

  const defaultPaper = options.find((paper) => paper.sections.length > 0)
  return {
    paperId: defaultPaper?.id ?? null,
    sectionId: defaultPaper?.sections[0]?.id ?? null,
    invalidSelection: false,
  }
}

async function loadMarkingWorkspace(
  paperId: number,
  sectionId: number
): Promise<MarkingWorkspace | null> {
  const db = getDb()
  const [scope] = await db
    .select({
      ...paperColumns,
      sectionName: sections.name,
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
    .innerJoin(
      sections,
      and(
        eq(sections.id, sectionId),
        eq(sections.academicYearClassId, papers.academicYearClassId)
      )
    )
    .where(eq(papers.id, paperId))
    .limit(1)

  if (!scope) {
    return null
  }

  const [firstExamPaper] = await db
    .select({ examDate: papers.examDate })
    .from(papers)
    .where(eq(papers.examId, scope.examId))
    .orderBy(asc(papers.examDate))
    .limit(1)

  const [rosterRows, examMarkRows, publishedRows] = await Promise.all([
    db
    .select({
      applicationId: enrollments.applicationId,
      rollNumber: enrollments.rollNumber,
      studentNumber: students.studentNumber,
      studentName: users.name,
      studentStatus: students.status,
      statusChangedAt: students.statusChangedAt,
      markScore: marks.score,
      markIsAbsent: marks.isAbsent,
      markUpdatedAt: marks.updatedAt,
    })
    .from(enrollments)
    .innerJoin(
      enrollmentSubjects,
      and(
        eq(enrollmentSubjects.applicationId, enrollments.applicationId),
        eq(
          enrollmentSubjects.academicYearClassId,
          enrollments.academicYearClassId
        ),
        eq(enrollmentSubjects.subjectId, scope.subjectId)
      )
    )
    .innerJoin(users, eq(enrollments.userId, users.id))
    .innerJoin(students, eq(enrollments.userId, students.userId))
    .leftJoin(
      marks,
      and(
        eq(marks.paperId, paperId),
        eq(marks.applicationId, enrollments.applicationId)
      )
    )
    .where(
      and(
        eq(enrollments.sectionId, sectionId),
        eq(enrollments.academicYearClassId, scope.academicYearClassId)
      )
    )
    .orderBy(asc(enrollments.rollNumber), asc(users.name)),
    db
      .select({ applicationId: marks.applicationId })
      .from(marks)
      .innerJoin(papers, eq(marks.paperId, papers.id))
      .where(eq(papers.examId, scope.examId)),
    db
      .select({ applicationId: studentResults.applicationId })
      .from(studentResults)
      .where(eq(studentResults.examId, scope.examId)),
  ])

  const markedApplicationIds = new Set(
    examMarkRows.map((row) => row.applicationId)
  )
  const publishedApplicationIds = new Set(
    publishedRows.map((row) => row.applicationId)
  )
  const firstExamDate = normalizeStatusDateToIst(
    firstExamPaper?.examDate ?? null
  )
  const eligibleRosterRows = rosterRows.filter((row) => {
    if (row.studentStatus === "active") return true
    if (
      markedApplicationIds.has(row.applicationId) ||
      publishedApplicationIds.has(row.applicationId)
    ) {
      return true
    }
    const statusDate = normalizeStatusDateToIst(row.statusChangedAt)
    return (
      statusDate !== null &&
      firstExamDate !== null &&
      statusDate >= firstExamDate
    )
  })

  const { sectionName, ...paper } = scope

  return {
    paper,
    section: { id: sectionId, name: sectionName },
    roster: eligibleRosterRows.map((row) => ({
      applicationId: row.applicationId,
      rollNumber: row.rollNumber,
      studentName: row.studentName,
      studentNumber: row.studentNumber,
      studentStatus: row.studentStatus,
      statusChangedAt: row.statusChangedAt,
      mark:
        row.markUpdatedAt === null
          ? null
          : {
              score: row.markScore,
              isAbsent: row.markIsAbsent ?? false,
              updatedAt: row.markUpdatedAt,
            },
    })),
  }
}

export async function getMarkingWorkspace(
  user: MarkingUser,
  paperId: number,
  sectionId: number
): Promise<MarkingWorkspace | null> {
  const workspace = await loadMarkingWorkspace(paperId, sectionId)
  if (!workspace || user.role === "admin") {
    return workspace
  }

  const db = getDb()
  const [assignment] = await db
    .select({ id: teacherAssignments.id })
    .from(teacherAssignments)
    .innerJoin(teachers, eq(teacherAssignments.teacherId, teachers.id))
    .where(
      and(
        eq(teachers.userId, user.id),
        eq(teacherAssignments.sectionId, sectionId),
        eq(teacherAssignments.subjectId, workspace.paper.subjectId),
        eq(
          teacherAssignments.academicYearClassId,
          workspace.paper.academicYearClassId
        )
      )
    )
    .limit(1)

  return assignment ? workspace : null
}
