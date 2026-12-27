import "server-only"

import { asc, desc, eq } from "drizzle-orm"

import { getDb } from "@/lib/db"
import { parseGradeScale } from "@/lib/grading"
import {
  academicYearClasses,
  academicYears,
  boardRules,
  classes,
  feeStructures,
  sections,
  streams,
  subjects,
  teacherAssignments,
  teachers,
  users,
} from "@/lib/db/schema"

const listLimit = 200

export function isDatabaseConstraintError(error: unknown): boolean {
  const seen = new Set<unknown>()
  let current: unknown = error

  while (current && typeof current === "object" && !seen.has(current)) {
    seen.add(current)
    const err = current as {
      code?: unknown
      message?: unknown
      cause?: unknown
    }
    if (
      typeof err.code === "string" &&
      err.code.startsWith("SQLITE_CONSTRAINT")
    ) {
      return true
    }
    if (
      typeof err.message === "string" &&
      /(UNIQUE|CHECK|FOREIGN KEY|NOT NULL) constraint failed/i.test(err.message)
    ) {
      return true
    }
    current = err.cause
  }

  return false
}

export async function getAcademicYears() {
  const db = getDb()
  return db
    .select()
    .from(academicYears)
    .orderBy(desc(academicYears.startDate), desc(academicYears.id))
    .limit(listLimit)
}

export async function getClasses() {
  const db = getDb()
  return db
    .select({
      id: classes.id,
      name: classes.name,
      sortOrder: classes.sortOrder,
    })
    .from(classes)
    .orderBy(asc(classes.sortOrder), asc(classes.name))
    .limit(listLimit)
}

export async function getClassOfferings() {
  const db = getDb()
  return db
    .select({
      id: academicYearClasses.id,
      classId: classes.id,
      name: classes.name,
      sortOrder: classes.sortOrder,
      streamsEnabled: academicYearClasses.streamsEnabled,
      academicYearId: academicYears.id,
      yearLabel: academicYears.label,
    })
    .from(academicYearClasses)
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(
      academicYears,
      eq(academicYearClasses.academicYearId, academicYears.id)
    )
    .orderBy(desc(academicYears.startDate), asc(classes.sortOrder))
    .limit(listLimit)
}

export async function getStreams() {
  const db = getDb()
  return db
    .select({
      id: streams.id,
      academicYearClassId: streams.academicYearClassId,
      name: streams.name,
      className: classes.name,
      yearLabel: academicYears.label,
      academicYearId: academicYears.id,
    })
    .from(streams)
    .innerJoin(
      academicYearClasses,
      eq(streams.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(
      academicYears,
      eq(academicYearClasses.academicYearId, academicYears.id)
    )
    .orderBy(
      desc(academicYears.startDate),
      asc(classes.sortOrder),
      asc(streams.name)
    )
    .limit(listLimit)
}

export async function getSections() {
  const db = getDb()
  return db
    .select({
      id: sections.id,
      academicYearClassId: sections.academicYearClassId,
      name: sections.name,
      seatLimit: sections.seatLimit,
      className: classes.name,
      yearLabel: academicYears.label,
      academicYearId: academicYears.id,
    })
    .from(sections)
    .innerJoin(
      academicYearClasses,
      eq(sections.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(
      academicYears,
      eq(academicYearClasses.academicYearId, academicYears.id)
    )
    .orderBy(
      desc(academicYears.startDate),
      asc(classes.sortOrder),
      asc(sections.name)
    )
    .limit(listLimit)
}

export async function getSubjects() {
  const db = getDb()
  return db
    .select({
      id: subjects.id,
      academicYearClassId: subjects.academicYearClassId,
      streamId: subjects.streamId,
      code: subjects.code,
      name: subjects.name,
      category: subjects.category,
      className: classes.name,
      streamName: streams.name,
      yearLabel: academicYears.label,
    })
    .from(subjects)
    .innerJoin(
      academicYearClasses,
      eq(subjects.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(
      academicYears,
      eq(academicYearClasses.academicYearId, academicYears.id)
    )
    .leftJoin(streams, eq(subjects.streamId, streams.id))
    .orderBy(
      desc(academicYears.startDate),
      asc(classes.sortOrder),
      asc(subjects.name)
    )
    .limit(listLimit)
}

export async function getBoardRules() {
  const db = getDb()
  const rows = await db
    .select({
      id: boardRules.id,
      academicYearClassId: boardRules.academicYearClassId,
      boardName: boardRules.boardName,
      semesterCount: boardRules.semesterCount,
      minimumLanguages: boardRules.minimumLanguages,
      minimumCompulsory: boardRules.minimumCompulsory,
      minimumElectives: boardRules.minimumElectives,
      passPercentage: boardRules.passPercentage,
      gradeScale: boardRules.gradeScale,
      combinationNotes: boardRules.combinationNotes,
      className: classes.name,
      yearLabel: academicYears.label,
    })
    .from(boardRules)
    .innerJoin(
      academicYearClasses,
      eq(boardRules.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(
      academicYears,
      eq(academicYearClasses.academicYearId, academicYears.id)
    )
    .orderBy(desc(academicYears.startDate), asc(classes.sortOrder))
    .limit(listLimit)

  return rows.map((row) => ({
    ...row,
    gradeScale: parseGradeScale(row.gradeScale),
  }))
}

export async function getFeeStructures() {
  const db = getDb()
  return db
    .select({
      id: feeStructures.id,
      academicYearClassId: feeStructures.academicYearClassId,
      semester: feeStructures.semester,
      streamId: feeStructures.streamId,
      subjectId: feeStructures.subjectId,
      amountPaise: feeStructures.amountPaise,
      className: classes.name,
      yearLabel: academicYears.label,
      streamName: streams.name,
      subjectName: subjects.name,
    })
    .from(feeStructures)
    .innerJoin(
      academicYearClasses,
      eq(feeStructures.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(
      academicYears,
      eq(academicYearClasses.academicYearId, academicYears.id)
    )
    .leftJoin(streams, eq(feeStructures.streamId, streams.id))
    .leftJoin(subjects, eq(feeStructures.subjectId, subjects.id))
    .orderBy(
      desc(academicYears.startDate),
      asc(classes.sortOrder),
      asc(feeStructures.semester)
    )
    .limit(listLimit)
}

export async function getTeachers() {
  const db = getDb()
  return db
    .select({
      id: teachers.id,
      userId: users.id,
      name: users.name,
      email: users.email,
      username: users.username,
      employeeCode: teachers.employeeCode,
      banned: users.banned,
    })
    .from(teachers)
    .innerJoin(users, eq(teachers.userId, users.id))
    .orderBy(asc(users.name))
    .limit(listLimit)
    .then((rows) =>
      rows.map(({ banned, ...teacher }) => ({
        ...teacher,
        isActive: !banned,
      }))
    )
}

export async function getTeacherAssignments() {
  const db = getDb()
  return db
    .select({
      id: teacherAssignments.id,
      teacherName: users.name,
      employeeCode: teachers.employeeCode,
      sectionName: sections.name,
      className: classes.name,
      yearLabel: academicYears.label,
      subjectName: subjects.name,
    })
    .from(teacherAssignments)
    .innerJoin(teachers, eq(teacherAssignments.teacherId, teachers.id))
    .innerJoin(users, eq(teachers.userId, users.id))
    .innerJoin(sections, eq(teacherAssignments.sectionId, sections.id))
    .innerJoin(
      academicYearClasses,
      eq(sections.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(
      academicYears,
      eq(academicYearClasses.academicYearId, academicYears.id)
    )
    .innerJoin(subjects, eq(teacherAssignments.subjectId, subjects.id))
    .orderBy(
      desc(academicYears.startDate),
      asc(classes.sortOrder),
      asc(sections.name),
      asc(users.name)
    )
    .limit(listLimit)
}

export async function getSetupOptions() {
  const db = getDb()
  const [years, classRows, streamRows, sectionRows, subjectRows] =
    await Promise.all([
      db
        .select({
          id: academicYears.id,
          label: academicYears.label,
          isActive: academicYears.isActive,
        })
        .from(academicYears)
        .orderBy(desc(academicYears.startDate))
        .limit(listLimit),
      getClassOfferings(),
      getStreams(),
      getSections(),
      getSubjects(),
    ])

  return {
    years,
    classes: classRows,
    streams: streamRows,
    sections: sectionRows,
    subjects: subjectRows,
    activeYear: years.find((year) => year.isActive) ?? null,
  }
}
