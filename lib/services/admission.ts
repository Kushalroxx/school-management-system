import "server-only"

import { and, asc, count, desc, eq, inArray } from "drizzle-orm"

import { getDb } from "@/lib/db"
import {
  academicYearClasses,
  academicYears,
  admissionApplications,
  admissionApplicationSubjects,
  boardRules,
  classes,
  enrollments,
  sections,
  streams,
  subjects,
  students,
  users,
} from "@/lib/db/schema"

const listLimit = 200

export async function getActiveAdmissionOptions() {
  const db = getDb()
  const [offerings, streamRows, subjectRows, ruleRows] = await Promise.all([
    db
      .select({
        id: academicYearClasses.id,
        className: classes.name,
        yearLabel: academicYears.label,
        streamsEnabled: academicYearClasses.streamsEnabled,
      })
      .from(academicYearClasses)
      .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
      .innerJoin(
        academicYears,
        eq(academicYearClasses.academicYearId, academicYears.id)
      )
      .where(eq(academicYears.isActive, true))
      .orderBy(asc(classes.sortOrder))
      .limit(listLimit),
    db
      .select({
        id: streams.id,
        academicYearClassId: streams.academicYearClassId,
        name: streams.name,
      })
      .from(streams)
      .innerJoin(
        academicYearClasses,
        eq(streams.academicYearClassId, academicYearClasses.id)
      )
      .innerJoin(
        academicYears,
        eq(academicYearClasses.academicYearId, academicYears.id)
      )
      .where(eq(academicYears.isActive, true))
      .orderBy(asc(streams.name))
      .limit(listLimit),
    db
      .select({
        id: subjects.id,
        academicYearClassId: subjects.academicYearClassId,
        streamId: subjects.streamId,
        code: subjects.code,
        name: subjects.name,
        category: subjects.category,
      })
      .from(subjects)
      .innerJoin(
        academicYearClasses,
        eq(subjects.academicYearClassId, academicYearClasses.id)
      )
      .innerJoin(
        academicYears,
        eq(academicYearClasses.academicYearId, academicYears.id)
      )
      .where(eq(academicYears.isActive, true))
      .orderBy(asc(subjects.name))
      .limit(listLimit),
    db
      .select({
        academicYearClassId: boardRules.academicYearClassId,
        boardName: boardRules.boardName,
        minimumLanguages: boardRules.minimumLanguages,
        minimumCompulsory: boardRules.minimumCompulsory,
        minimumElectives: boardRules.minimumElectives,
        combinationNotes: boardRules.combinationNotes,
      })
      .from(boardRules)
      .innerJoin(
        academicYearClasses,
        eq(boardRules.academicYearClassId, academicYearClasses.id)
      )
      .innerJoin(
        academicYears,
        eq(academicYearClasses.academicYearId, academicYears.id)
      )
      .where(eq(academicYears.isActive, true))
      .limit(listLimit),
  ])

  return offerings.map((offering) => ({
    ...offering,
    streams: streamRows.filter(
      (stream) => stream.academicYearClassId === offering.id
    ),
    subjects: subjectRows.filter(
      (subject) => subject.academicYearClassId === offering.id
    ),
    boardRules:
      ruleRows.find((rule) => rule.academicYearClassId === offering.id) ?? null,
  }))
}

export type AdmissionOption = Awaited<
  ReturnType<typeof getActiveAdmissionOptions>
>[number]

export async function getAdmissionCatalog(academicYearClassId: number) {
  const db = getDb()
  const [offering] = await db
    .select({
      id: academicYearClasses.id,
      className: classes.name,
      yearLabel: academicYears.label,
      isActive: academicYears.isActive,
      streamsEnabled: academicYearClasses.streamsEnabled,
    })
    .from(academicYearClasses)
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(
      academicYears,
      eq(academicYearClasses.academicYearId, academicYears.id)
    )
    .where(eq(academicYearClasses.id, academicYearClassId))
    .limit(1)

  if (!offering) {
    return null
  }

  const [streamRows, subjectRows, rules] = await Promise.all([
    db
      .select({ id: streams.id, name: streams.name })
      .from(streams)
      .where(eq(streams.academicYearClassId, academicYearClassId))
      .orderBy(asc(streams.name))
      .limit(listLimit),
    db
      .select({
        id: subjects.id,
        streamId: subjects.streamId,
        code: subjects.code,
        name: subjects.name,
        category: subjects.category,
      })
      .from(subjects)
      .where(eq(subjects.academicYearClassId, academicYearClassId))
      .orderBy(asc(subjects.name))
      .limit(listLimit),
    db
      .select({
        academicYearClassId: boardRules.academicYearClassId,
        boardName: boardRules.boardName,
        minimumLanguages: boardRules.minimumLanguages,
        minimumCompulsory: boardRules.minimumCompulsory,
        minimumElectives: boardRules.minimumElectives,
        combinationNotes: boardRules.combinationNotes,
      })
      .from(boardRules)
      .where(eq(boardRules.academicYearClassId, academicYearClassId))
      .limit(1),
  ])

  return {
    ...offering,
    streams: streamRows,
    subjects: subjectRows,
    boardRules: rules[0] ?? null,
  }
}

export function validateAdmissionSelection(
  catalog: NonNullable<Awaited<ReturnType<typeof getAdmissionCatalog>>>,
  streamId: number | undefined,
  subjectIds: number[]
) {
  const issues: string[] = []
  const uniqueIds = new Set(subjectIds)
  const selectedSubjects = catalog.subjects.filter((subject) =>
    uniqueIds.has(subject.id)
  )

  if (uniqueIds.size !== subjectIds.length) {
    issues.push("A subject was selected more than once.")
  }
  if (selectedSubjects.length !== uniqueIds.size) {
    issues.push("One or more selected subjects are not offered for this class.")
  }

  const selectedStream = streamId
    ? catalog.streams.find((stream) => stream.id === streamId)
    : undefined
  if (catalog.streamsEnabled && !selectedStream) {
    issues.push("Choose an available stream for this class.")
  } else if (!catalog.streamsEnabled && streamId) {
    issues.push("This class does not offer streams.")
  }

  const invalidSubject = selectedSubjects.some(
    (subject) =>
      subject.streamId !== null &&
      (!selectedStream || subject.streamId !== selectedStream.id)
  )
  if (invalidSubject) {
    issues.push("Selected subjects do not match the chosen stream.")
  }

  if (!catalog.boardRules) {
    issues.push("Board rules are not configured for this class and year.")
  } else {
    const categoryCounts = selectedSubjects.reduce(
      (counts, subject) => {
        counts[subject.category] += 1
        return counts
      },
      { language: 0, compulsory: 0, elective: 0, additional: 0 }
    )
    if (categoryCounts.language < catalog.boardRules.minimumLanguages) {
      issues.push(
        `Choose at least ${catalog.boardRules.minimumLanguages} language subject(s).`
      )
    }
    if (categoryCounts.compulsory < catalog.boardRules.minimumCompulsory) {
      issues.push(
        `Choose at least ${catalog.boardRules.minimumCompulsory} compulsory subject(s).`
      )
    }
    if (categoryCounts.elective < catalog.boardRules.minimumElectives) {
      issues.push(
        `Choose at least ${catalog.boardRules.minimumElectives} elective subject(s).`
      )
    }
  }

  return {
    issues,
    selectedSubjects,
    hasInvalidOffering:
      uniqueIds.size !== subjectIds.length ||
      selectedSubjects.length !== uniqueIds.size ||
      invalidSubject ||
      (catalog.streamsEnabled && !selectedStream) ||
      (!catalog.streamsEnabled && Boolean(streamId)),
  }
}

export async function getApplicantApplications(userId: string) {
  const db = getDb()
  const rows = await db
    .select({
      id: admissionApplications.id,
      className: classes.name,
      yearLabel: academicYears.label,
      streamName: streams.name,
      status: admissionApplications.status,
      adminMessage: admissionApplications.adminMessage,
      createdAt: admissionApplications.createdAt,
      studentNumber: students.studentNumber,
      rollNumber: enrollments.rollNumber,
      sectionName: sections.name,
    })
    .from(admissionApplications)
    .innerJoin(
      academicYearClasses,
      eq(admissionApplications.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(
      academicYears,
      eq(academicYearClasses.academicYearId, academicYears.id)
    )
    .leftJoin(streams, eq(admissionApplications.streamId, streams.id))
    .leftJoin(
      enrollments,
      eq(admissionApplications.id, enrollments.applicationId)
    )
    .leftJoin(students, eq(admissionApplications.userId, students.userId))
    .leftJoin(sections, eq(enrollments.sectionId, sections.id))
    .where(
      and(
        eq(admissionApplications.userId, userId),
        eq(admissionApplications.source, "admission")
      )
    )
    .orderBy(desc(admissionApplications.createdAt))
    .limit(30)

  if (rows.length === 0) {
    return []
  }

  const choices = await db
    .select({
      applicationId: admissionApplicationSubjects.applicationId,
      id: subjects.id,
      code: subjects.code,
      name: subjects.name,
      category: subjects.category,
    })
    .from(admissionApplicationSubjects)
    .innerJoin(
      subjects,
      eq(admissionApplicationSubjects.subjectId, subjects.id)
    )
    .where(
      inArray(
        admissionApplicationSubjects.applicationId,
        rows.map((application) => application.id)
      )
    )
    .orderBy(asc(subjects.name))
  const subjectsByApplication = new Map<number, typeof choices>()
  for (const choice of choices) {
    const applicationChoices =
      subjectsByApplication.get(choice.applicationId) ?? []
    applicationChoices.push(choice)
    subjectsByApplication.set(choice.applicationId, applicationChoices)
  }

  return rows.map((application) => ({
    ...application,
    subjects: subjectsByApplication.get(application.id) ?? [],
  }))
}

export async function getAdminAdmissionApplications() {
  const db = getDb()
  return db
    .select({
      id: admissionApplications.id,
      applicantName: users.name,
      email: users.email,
      className: classes.name,
      yearLabel: academicYears.label,
      status: admissionApplications.status,
      createdAt: admissionApplications.createdAt,
    })
    .from(admissionApplications)
    .innerJoin(users, eq(admissionApplications.userId, users.id))
    .innerJoin(
      academicYearClasses,
      eq(admissionApplications.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(
      academicYears,
      eq(academicYearClasses.academicYearId, academicYears.id)
    )
    .where(eq(admissionApplications.source, "admission"))
    .orderBy(desc(admissionApplications.createdAt))
    .limit(listLimit)
}

export async function getAdminAdmissionReview(applicationId: number) {
  const db = getDb()
  const [application] = await db
    .select({
      id: admissionApplications.id,
      userId: admissionApplications.userId,
      applicantName: users.name,
      email: users.email,
      academicYearClassId: admissionApplications.academicYearClassId,
      streamId: admissionApplications.streamId,
      dateOfBirth: admissionApplications.dateOfBirth,
      gender: admissionApplications.gender,
      guardianName: admissionApplications.guardianName,
      guardianPhone: admissionApplications.guardianPhone,
      address: admissionApplications.address,
      previousSchool: admissionApplications.previousSchool,
      photoKey: admissionApplications.photoKey,
      status: admissionApplications.status,
      adminMessage: admissionApplications.adminMessage,
      createdAt: admissionApplications.createdAt,
      className: classes.name,
      yearLabel: academicYears.label,
      streamName: streams.name,
      studentNumber: students.studentNumber,
      rollNumber: enrollments.rollNumber,
      sectionId: enrollments.sectionId,
      sectionName: sections.name,
    })
    .from(admissionApplications)
    .innerJoin(users, eq(admissionApplications.userId, users.id))
    .innerJoin(
      academicYearClasses,
      eq(admissionApplications.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(
      academicYears,
      eq(academicYearClasses.academicYearId, academicYears.id)
    )
    .leftJoin(streams, eq(admissionApplications.streamId, streams.id))
    .leftJoin(
      enrollments,
      eq(admissionApplications.id, enrollments.applicationId)
    )
    .leftJoin(students, eq(admissionApplications.userId, students.userId))
    .leftJoin(sections, eq(enrollments.sectionId, sections.id))
    .where(
      and(
        eq(admissionApplications.id, applicationId),
        eq(admissionApplications.source, "admission")
      )
    )
    .limit(1)

  if (!application) {
    return null
  }

  const [catalog, chosenSubjects, sectionRows] = await Promise.all([
    getAdmissionCatalog(application.academicYearClassId),
    db
      .select({
        id: subjects.id,
        code: subjects.code,
        name: subjects.name,
        category: subjects.category,
        streamId: subjects.streamId,
      })
      .from(admissionApplicationSubjects)
      .innerJoin(
        subjects,
        eq(admissionApplicationSubjects.subjectId, subjects.id)
      )
      .where(eq(admissionApplicationSubjects.applicationId, application.id))
      .orderBy(asc(subjects.name)),
    db
      .select({
        id: sections.id,
        name: sections.name,
        seatLimit: sections.seatLimit,
        occupiedSeats: count(students.userId),
      })
      .from(sections)
      .leftJoin(enrollments, eq(sections.id, enrollments.sectionId))
      .leftJoin(
        students,
        and(
          eq(enrollments.userId, students.userId),
          eq(students.status, "active")
        )
      )
      .where(eq(sections.academicYearClassId, application.academicYearClassId))
      .groupBy(sections.id)
      .orderBy(asc(sections.name)),
  ])

  const validation = catalog
    ? validateAdmissionSelection(
        catalog,
        application.streamId ?? undefined,
        chosenSubjects.map((subject) => subject.id)
      )
    : { issues: ["The selected class offering no longer exists."] }

  return {
    ...application,
    subjects: chosenSubjects,
    sections: sectionRows,
    boardRules: catalog?.boardRules ?? null,
    validationIssues: validation.issues,
  }
}

export async function getApplicationForApplicant(
  applicationId: number,
  userId: string
) {
  const db = getDb()
  const [application] = await db
    .select({
      id: admissionApplications.id,
      userId: admissionApplications.userId,
      academicYearClassId: admissionApplications.academicYearClassId,
      streamId: admissionApplications.streamId,
      dateOfBirth: admissionApplications.dateOfBirth,
      gender: admissionApplications.gender,
      guardianName: admissionApplications.guardianName,
      guardianPhone: admissionApplications.guardianPhone,
      address: admissionApplications.address,
      previousSchool: admissionApplications.previousSchool,
      photoKey: admissionApplications.photoKey,
      status: admissionApplications.status,
      adminMessage: admissionApplications.adminMessage,
      revision: admissionApplications.revision,
    })
    .from(admissionApplications)
    .where(
      and(
        eq(admissionApplications.id, applicationId),
        eq(admissionApplications.userId, userId),
        eq(admissionApplications.source, "admission")
      )
    )
    .limit(1)

  if (!application) {
    return null
  }

  const choices = await db
    .select({ subjectId: admissionApplicationSubjects.subjectId })
    .from(admissionApplicationSubjects)
    .where(eq(admissionApplicationSubjects.applicationId, applicationId))

  return {
    ...application,
    subjectIds: choices.map((choice) => choice.subjectId),
  }
}