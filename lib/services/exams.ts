import "server-only"

import { asc, desc, eq } from "drizzle-orm"

import { getDb } from "@/lib/db"
import {
  academicYearClasses,
  academicYears,
  boardRules,
  classes,
  exams,
  papers,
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
