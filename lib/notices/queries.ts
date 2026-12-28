import { and, desc, eq, inArray, or } from "drizzle-orm"
import { getDb } from "@/lib/db"
import {
  academicYearClasses,
  academicYears,
  classes,
  enrollments,
  enrollmentSubjects,
  notices,
  sections,
  streams,
  students,
  subjects,
  users,
} from "@/lib/db/schema"
import { formatClassLabel } from "@/lib/studentLifecycle/format"

export type NoticeItem = {
  id: number
  title: string
  body: string
  targetType: "school" | "class" | "section" | "stream" | "subject"
  targetLabel: string
  authorName: string
  createdAt: string
}

export async function getActiveAcademicYear() {
  const db = getDb()
  const [year] = await db
    .select()
    .from(academicYears)
    .where(eq(academicYears.isActive, true))
    .limit(1)
  return year ?? null
}

export async function getNoticeTargetingOptions(academicYearId: number) {
  const db = getDb()
  const classOfferings = await db
    .select({
      id: academicYearClasses.id,
      className: classes.name,
      streamsEnabled: academicYearClasses.streamsEnabled,
    })
    .from(academicYearClasses)
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .where(eq(academicYearClasses.academicYearId, academicYearId))
    .orderBy(classes.sortOrder)

  const offeringIds = classOfferings.map((c) => c.id)
  if (offeringIds.length === 0) {
    return { classOfferings: [], sections: [], streams: [], subjects: [] }
  }

  const [sectionRows, streamRows, subjectRows] = await Promise.all([
    db
      .select({
        id: sections.id,
        academicYearClassId: sections.academicYearClassId,
        name: sections.name,
      })
      .from(sections)
      .where(inArray(sections.academicYearClassId, offeringIds)),
    db
      .select({
        id: streams.id,
        academicYearClassId: streams.academicYearClassId,
        name: streams.name,
      })
      .from(streams)
      .where(inArray(streams.academicYearClassId, offeringIds)),
    db
      .select({
        id: subjects.id,
        academicYearClassId: subjects.academicYearClassId,
        code: subjects.code,
        name: subjects.name,
      })
      .from(subjects)
      .where(inArray(subjects.academicYearClassId, offeringIds)),
  ])

  return {
    classOfferings,
    sections: sectionRows,
    streams: streamRows,
    subjects: subjectRows,
  }
}

function buildTargetLabel(row: {
  targetType: NoticeItem["targetType"]
  className: string | null
  sectionName: string | null
  streamName: string | null
  subjectName: string | null
}) {
  switch (row.targetType) {
    case "school":
      return "Whole School"
    case "class":
      return formatClassLabel(row.className ?? "")
    case "section":
      return `${formatClassLabel(row.className ?? "")} • Sec ${row.sectionName}`
    case "stream":
      return `${formatClassLabel(row.className ?? "")} • ${row.streamName}`
    case "subject":
      return `${formatClassLabel(row.className ?? "")} • ${row.subjectName}`
  }
}

export async function getAdminNotices(
  academicYearId: number
): Promise<NoticeItem[]> {
  const db = getDb()
  const rows = await db
    .select({
      id: notices.id,
      title: notices.title,
      body: notices.body,
      targetType: notices.targetType,
      createdAt: notices.createdAt,
      authorName: users.name,
      className: classes.name,
      sectionName: sections.name,
      streamName: streams.name,
      subjectName: subjects.name,
    })
    .from(notices)
    .innerJoin(users, eq(notices.createdBy, users.id))
    .leftJoin(
      academicYearClasses,
      eq(notices.academicYearClassId, academicYearClasses.id)
    )
    .leftJoin(classes, eq(academicYearClasses.classId, classes.id))
    .leftJoin(sections, eq(notices.sectionId, sections.id))
    .leftJoin(streams, eq(notices.streamId, streams.id))
    .leftJoin(subjects, eq(notices.subjectId, subjects.id))
    .where(eq(notices.academicYearId, academicYearId))
    .orderBy(desc(notices.createdAt))

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    body: r.body,
    targetType: r.targetType,
    targetLabel: buildTargetLabel(r),
    authorName: r.authorName,
    createdAt: r.createdAt,
  }))
}

export async function getStudentNotices(
  userId: string,
  academicYearId: number
): Promise<NoticeItem[]> {
  const db = getDb()
  const [[student], [enrollment]] = await Promise.all([
    db
      .select({ status: students.status })
      .from(students)
      .where(eq(students.userId, userId))
      .limit(1),
    // Find student's active enrollment for this academic year
    db
      .select({
        applicationId: enrollments.applicationId,
        academicYearClassId: enrollments.academicYearClassId,
        sectionId: enrollments.sectionId,
        streamId: enrollments.streamId,
      })
      .from(enrollments)
      .innerJoin(
        academicYearClasses,
        eq(enrollments.academicYearClassId, academicYearClasses.id)
      )
      .where(
        and(
          eq(enrollments.userId, userId),
          eq(academicYearClasses.academicYearId, academicYearId)
        )
      )
      .limit(1),
  ])

  // Graduated or left students do not receive current school broadcasts.
  if (student && student.status !== "active") {
    return []
  }

  const conditions = [eq(notices.targetType, "school")]

  if (enrollment) {
    conditions.push(
      and(
        eq(notices.targetType, "class"),
        eq(notices.academicYearClassId, enrollment.academicYearClassId)
      )!,
      and(
        eq(notices.targetType, "section"),
        eq(notices.academicYearClassId, enrollment.academicYearClassId),
        eq(notices.sectionId, enrollment.sectionId)
      )!
    )

    if (enrollment.streamId) {
      conditions.push(
        and(
          eq(notices.targetType, "stream"),
          eq(notices.academicYearClassId, enrollment.academicYearClassId),
          eq(notices.streamId, enrollment.streamId)
        )!
      )
    }

    const studentSubjects = await db
      .select({ subjectId: enrollmentSubjects.subjectId })
      .from(enrollmentSubjects)
      .where(eq(enrollmentSubjects.applicationId, enrollment.applicationId))

    const subjectIds = studentSubjects.map((s) => s.subjectId)
    if (subjectIds.length > 0) {
      conditions.push(
        and(
          eq(notices.targetType, "subject"),
          eq(notices.academicYearClassId, enrollment.academicYearClassId),
          inArray(notices.subjectId, subjectIds)
        )!
      )
    }
  }

  const rows = await db
    .select({
      id: notices.id,
      title: notices.title,
      body: notices.body,
      targetType: notices.targetType,
      createdAt: notices.createdAt,
      authorName: users.name,
      className: classes.name,
      sectionName: sections.name,
      streamName: streams.name,
      subjectName: subjects.name,
    })
    .from(notices)
    .innerJoin(users, eq(notices.createdBy, users.id))
    .leftJoin(
      academicYearClasses,
      eq(notices.academicYearClassId, academicYearClasses.id)
    )
    .leftJoin(classes, eq(academicYearClasses.classId, classes.id))
    .leftJoin(sections, eq(notices.sectionId, sections.id))
    .leftJoin(streams, eq(notices.streamId, streams.id))
    .leftJoin(subjects, eq(notices.subjectId, subjects.id))
    .where(and(eq(notices.academicYearId, academicYearId), or(...conditions)))
    .orderBy(desc(notices.createdAt))

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    body: r.body,
    targetType: r.targetType,
    targetLabel: buildTargetLabel(r),
    authorName: r.authorName,
    createdAt: r.createdAt,
  }))
}