import { and, desc, eq } from "drizzle-orm"
import { getDb } from "@/lib/db"
import {
  academicYearClasses,
  admissionApplications,
  classes,
  enrollments,
  enrollmentSubjects,
  sections,
  streams,
  students,
  subjects,
} from "@/lib/db/schema"
import {
  getActiveAcademicYear,
  getStudentNotices,
} from "@/lib/notices/queries"
import { getStudentAttendanceData } from "@/lib/attendance/queries/student"
import { getTodayIsoDate } from "@/lib/attendance/queries/shared"
import { getPublishedResultsForStudent } from "@/lib/services/results"
import { getPendingProgressionForStudent } from "@/lib/services/year-end"

export async function getStudentDashboardData(userId: string) {
  const db = getDb()
  const activeYear = await getActiveAcademicYear()

  const [studentRow] = await db
    .select({
      studentNumber: students.studentNumber,
      studentStatus: students.status,
    })
    .from(students)
    .where(eq(students.userId, userId))
    .limit(1)

  if (!activeYear) {
    return {
      activeYear: null,
      studentNumber: studentRow?.studentNumber ?? null,
      studentStatus: studentRow?.studentStatus ?? null,
      enrollment: null,
      subjects: [],
      latestApplication: null,
      recentNotices: [],
      totalNotices: 0,
      attendance: {
        monthly: { presentDays: 0, absentDays: 0, totalDays: 0, percentage: 0 },
        overall: { presentDays: 0, absentDays: 0, totalDays: 0, percentage: 0 },
        hasEnrollment: false,
      },
      latestPublishedResult: null,
      publishedResultsCount: 0,
      pendingProgression: null,
    }
  }

  const [enrollmentRows, applicationRows, allNotices] = await Promise.all([
    db
      .select({
        applicationId: enrollments.applicationId,
        rollNumber: enrollments.rollNumber,
        className: classes.name,
        sectionName: sections.name,
        streamName: streams.name,
      })
      .from(enrollments)
      .innerJoin(students, eq(enrollments.userId, students.userId))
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
          eq(academicYearClasses.academicYearId, activeYear.id),
          eq(students.status, "active")
        )
      )
      .limit(1),
    db
      .select({
        id: admissionApplications.id,
        status: admissionApplications.status,
        adminMessage: admissionApplications.adminMessage,
        className: classes.name,
        updatedAt: admissionApplications.updatedAt,
      })
      .from(admissionApplications)
      .innerJoin(
        academicYearClasses,
        eq(admissionApplications.academicYearClassId, academicYearClasses.id)
      )
      .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
      .where(
        and(
          eq(admissionApplications.userId, userId),
          eq(academicYearClasses.academicYearId, activeYear.id),
          eq(admissionApplications.source, "admission")
        )
      )
      .orderBy(desc(admissionApplications.updatedAt))
      .limit(1),
    getStudentNotices(userId, activeYear.id),
  ])

  const enrollment = enrollmentRows[0] ?? null

  const currentMonth = getTodayIsoDate().slice(0, 7)
  const [enrolledSubjects, attendanceData, publishedResults] =
    await Promise.all([
      enrollment
        ? db
            .select({
              id: subjects.id,
              code: subjects.code,
              name: subjects.name,
              category: subjects.category,
            })
            .from(enrollmentSubjects)
            .innerJoin(subjects, eq(enrollmentSubjects.subjectId, subjects.id))
            .where(
              eq(enrollmentSubjects.applicationId, enrollment.applicationId)
            )
        : Promise.resolve([]),
      getStudentAttendanceData(userId, currentMonth),
      getPublishedResultsForStudent(userId),
    ])

  const pendingProgression = await getPendingProgressionForStudent(userId)

  return {
    activeYear,
    studentNumber: studentRow?.studentNumber ?? null,
    studentStatus: studentRow?.studentStatus ?? null,
    enrollment,
    subjects: enrolledSubjects,
    latestApplication: applicationRows[0] ?? null,
    recentNotices: allNotices.slice(0, 4),
    totalNotices: allNotices.length,
    attendance: {
      monthly: attendanceData.monthly,
      overall: attendanceData.overall,
      hasEnrollment: Boolean(attendanceData.enrollment),
    },
    latestPublishedResult: publishedResults[0] ?? null,
    publishedResultsCount: publishedResults.length,
    pendingProgression,
  }
}