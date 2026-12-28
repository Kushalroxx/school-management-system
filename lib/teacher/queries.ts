import "server-only"

import { and, asc, eq, inArray } from "drizzle-orm"

import { getDb } from "@/lib/db"
import {
  academicYearClasses,
  academicYears,
  attendanceRecords,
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
} from "@/lib/db/schema"
import { getTodayIsoDate } from "@/lib/attendance/queries/shared"
import { normalizeStatusDateToIst } from "@/lib/studentLifecycle/format"

function chunkIds(values: number[], size = 80): number[][] {
  const chunks: number[][] = []
  for (let index = 0; index < values.length; index += size) {
    chunks.push(values.slice(index, index + size))
  }
  return chunks
}

export type TeacherSectionSummary = {
  sectionId: number
  className: string
  sectionName: string
  enrolledCount: number
  markedToday: boolean
  absentToday: number
}

export type TeacherMarkingTask = {
  paperId: number
  sectionId: number
  sectionName: string
  className: string
  yearLabel: string
  semester: number
  subjectCode: string
  subjectName: string
  examDate: string
  pending: number
  total: number
}

export async function getTeacherDashboardData(userId: string) {
  const db = getDb()
  const today = getTodayIsoDate()

  const [activeYear] = await db
    .select({
      id: academicYears.id,
      label: academicYears.label,
    })
    .from(academicYears)
    .where(eq(academicYears.isActive, true))
    .limit(1)

  const [teacher] = await db
    .select({ id: teachers.id })
    .from(teachers)
    .where(eq(teachers.userId, userId))
    .limit(1)

  if (!teacher || !activeYear) {
    return {
      activeYear: activeYear ?? null,
      today,
      sections: [] as TeacherSectionSummary[],
      markingTasks: [] as TeacherMarkingTask[],
      totalPendingMarks: 0,
    }
  }

  const assignmentRows = await db
    .select({
      sectionId: teacherAssignments.sectionId,
      subjectId: teacherAssignments.subjectId,
      academicYearClassId: teacherAssignments.academicYearClassId,
    })
    .from(teacherAssignments)
    .where(eq(teacherAssignments.teacherId, teacher.id))

  if (assignmentRows.length === 0) {
    return {
      activeYear,
      today,
      sections: [] as TeacherSectionSummary[],
      markingTasks: [] as TeacherMarkingTask[],
      totalPendingMarks: 0,
    }
  }

  const sectionIds = [...new Set(assignmentRows.map((row) => row.sectionId))]
  const offeringIds = [
    ...new Set(assignmentRows.map((row) => row.academicYearClassId)),
  ]

  const [sectionRows, enrollmentRows, attendanceRows, paperRows] =
    await Promise.all([
      db
        .select({
          sectionId: sections.id,
          sectionName: sections.name,
          academicYearClassId: sections.academicYearClassId,
          className: classes.name,
        })
        .from(sections)
        .innerJoin(
          academicYearClasses,
          eq(sections.academicYearClassId, academicYearClasses.id)
        )
        .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
        .where(
          and(
            inArray(sections.id, sectionIds),
            eq(academicYearClasses.academicYearId, activeYear.id)
          )
        )
        .orderBy(asc(classes.sortOrder), asc(sections.name)),
      db
        .select({
          applicationId: enrollments.applicationId,
          sectionId: enrollments.sectionId,
          academicYearClassId: enrollments.academicYearClassId,
          studentStatus: students.status,
          statusChangedAt: students.statusChangedAt,
        })
        .from(enrollments)
        .innerJoin(students, eq(enrollments.userId, students.userId))
        .where(inArray(enrollments.sectionId, sectionIds)),
      db
        .select({
          applicationId: attendanceRecords.applicationId,
          sectionId: attendanceRecords.sectionId,
          status: attendanceRecords.status,
        })
        .from(attendanceRecords)
        .where(
          and(
            inArray(attendanceRecords.sectionId, sectionIds),
            eq(attendanceRecords.attendanceDate, today)
          )
        ),
      db
        .select({
          paperId: papers.id,
          examId: papers.examId,
          semester: exams.semester,
          subjectId: papers.subjectId,
          subjectCode: subjects.code,
          subjectName: subjects.name,
          examDate: papers.examDate,
          academicYearClassId: papers.academicYearClassId,
          className: classes.name,
          yearLabel: academicYears.label,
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
        .where(
          and(
            inArray(papers.academicYearClassId, offeringIds),
            eq(academicYearClasses.academicYearId, activeYear.id)
          )
        ),
    ])

  const examIds = [...new Set(paperRows.map((paper) => paper.examId))]
  const examPaperRows = (
    await Promise.all(
      chunkIds(examIds).map((ids) =>
        db
          .select({
            paperId: papers.id,
            examId: papers.examId,
            examDate: papers.examDate,
          })
          .from(papers)
          .where(inArray(papers.examId, ids))
      )
    )
  ).flat()
  const examPaperIds = [...new Set(examPaperRows.map((paper) => paper.paperId))]
  const [choiceRows, markRows, publishedRows] = await Promise.all([
    db
      .select({
        applicationId: enrollmentSubjects.applicationId,
        subjectId: enrollmentSubjects.subjectId,
        academicYearClassId: enrollmentSubjects.academicYearClassId,
      })
      .from(enrollmentSubjects)
      .where(inArray(enrollmentSubjects.academicYearClassId, offeringIds)),
    Promise.all(
      chunkIds(examPaperIds).map((ids) =>
        db
          .select({
            paperId: marks.paperId,
            applicationId: marks.applicationId,
          })
          .from(marks)
          .where(inArray(marks.paperId, ids))
      )
    ).then((rows) => rows.flat()),
    Promise.all(
      chunkIds(examIds).map((ids) =>
        db
          .select({
            examId: studentResults.examId,
            applicationId: studentResults.applicationId,
          })
          .from(studentResults)
          .where(inArray(studentResults.examId, ids))
      )
    ).then((rows) => rows.flat()),
  ])

  const activeEnrollmentRows = enrollmentRows.filter(
    (row) => row.studentStatus === "active"
  )
  const activeApplicationIds = new Set(
    activeEnrollmentRows.map((row) => row.applicationId)
  )
  const sectionsWithSummary: TeacherSectionSummary[] = sectionRows.map(
    (section) => {
      const enrolledCount = activeEnrollmentRows.filter(
        (row) => row.sectionId === section.sectionId
      ).length
      const sectionAttendance = attendanceRows.filter(
        (row) =>
          row.sectionId === section.sectionId &&
          activeApplicationIds.has(row.applicationId)
      )
      return {
        sectionId: section.sectionId,
        className: section.className,
        sectionName: section.sectionName,
        enrolledCount,
        markedToday: sectionAttendance.length > 0,
        absentToday: sectionAttendance.filter((row) => row.status === "absent")
          .length,
      }
    }
  )

  const sectionById = new Map(sectionRows.map((row) => [row.sectionId, row]))
  const choicesByApplication = new Map<number, Set<number>>()
  for (const choice of choiceRows) {
    const set =
      choicesByApplication.get(choice.applicationId) ?? new Set<number>()
    set.add(choice.subjectId)
    choicesByApplication.set(choice.applicationId, set)
  }
  const markedKeys = new Set(
    markRows.map((mark) => `${mark.paperId}:${mark.applicationId}`)
  )
  const paperExamById = new Map(
    examPaperRows.map((paper) => [paper.paperId, paper.examId] as const)
  )
  const earliestExamDateById = new Map<number, string>()
  for (const paper of examPaperRows) {
    const current = earliestExamDateById.get(paper.examId)
    if (!current || paper.examDate < current) {
      earliestExamDateById.set(paper.examId, paper.examDate)
    }
  }
  const markedApplicationsByExam = new Map<number, Set<number>>()
  for (const mark of markRows) {
    const examId = paperExamById.get(mark.paperId)
    if (examId === undefined) continue
    const applications = markedApplicationsByExam.get(examId) ?? new Set<number>()
    applications.add(mark.applicationId)
    markedApplicationsByExam.set(examId, applications)
  }
  const publishedApplicationsByExam = new Map<number, Set<number>>()
  for (const result of publishedRows) {
    const applications =
      publishedApplicationsByExam.get(result.examId) ?? new Set<number>()
    applications.add(result.applicationId)
    publishedApplicationsByExam.set(result.examId, applications)
  }

  function isEligibleForExam(
    enrollment: (typeof enrollmentRows)[number],
    examId: number
  ) {
    if (enrollment.studentStatus === "active") return true
    if (markedApplicationsByExam.get(examId)?.has(enrollment.applicationId)) {
      return true
    }
    if (
      publishedApplicationsByExam
        .get(examId)
        ?.has(enrollment.applicationId)
    ) {
      return true
    }
    const statusDate = normalizeStatusDateToIst(enrollment.statusChangedAt)
    const firstPaperDate = normalizeStatusDateToIst(
      earliestExamDateById.get(examId) ?? null
    )
    return (
      statusDate !== null &&
      firstPaperDate !== null &&
      statusDate >= firstPaperDate
    )
  }

  const markingTasks: TeacherMarkingTask[] = []
  for (const assignment of assignmentRows) {
    const section = sectionById.get(assignment.sectionId)
    if (!section) continue
    const sectionEnrollments = enrollmentRows.filter(
      (row) => row.sectionId === assignment.sectionId
    )
    const papersForAssignment = paperRows.filter(
      (paper) =>
        paper.academicYearClassId === assignment.academicYearClassId &&
        paper.subjectId === assignment.subjectId
    )
    for (const paper of papersForAssignment) {
      const expected = sectionEnrollments.filter((enrollment) =>
        isEligibleForExam(enrollment, paper.examId) &&
        choicesByApplication.get(enrollment.applicationId)?.has(paper.subjectId)
      )
      if (expected.length === 0) continue
      const pending = expected.filter(
        (enrollment) =>
          !markedKeys.has(`${paper.paperId}:${enrollment.applicationId}`)
      ).length
      markingTasks.push({
        paperId: paper.paperId,
        sectionId: assignment.sectionId,
        sectionName: section.sectionName,
        className: paper.className,
        yearLabel: paper.yearLabel,
        semester: paper.semester,
        subjectCode: paper.subjectCode,
        subjectName: paper.subjectName,
        examDate: paper.examDate,
        pending,
        total: expected.length,
      })
    }
  }

  markingTasks.sort(
    (a, b) =>
      Number(b.pending > 0) - Number(a.pending > 0) ||
      a.className.localeCompare(b.className) ||
      a.sectionName.localeCompare(b.sectionName) ||
      a.subjectName.localeCompare(b.subjectName)
  )

  return {
    activeYear,
    today,
    sections: sectionsWithSummary,
    markingTasks,
    totalPendingMarks: markingTasks.reduce(
      (sum, task) => sum + task.pending,
      0
    ),
  }
}
